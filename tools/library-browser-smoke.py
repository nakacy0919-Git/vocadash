"""Isolated browser smoke test using production worker/store source and tiny synthetic assets.
Run: python tools/library-browser-smoke.py [--browser chromium|webkit] [--executable /path/to/browser]
Requires Python playwright and installed browser. No network access, R2 or real learner data.
"""
import argparse
import subprocess
import tempfile
from collections import Counter
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
COUNTS = Counter()
WORKER = None
HTML = b'<!doctype html><title>Fixture</title><h1 id="source">network</h1>'
OFFLINE_HTML = '<!doctype html><title>Fixture</title><h1 id="source">offline</h1>'

class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        path = urlsplit(self.path).path
        COUNTS[path] += 1
        sources = {f'/{n}': ROOT / 'public' / n for n in ('complete-library-sw.js', 'complete-library-media.js', 'complete-library-shell.js')}
        sources['/complete-library-sw.js'] = WORKER
        sources['/libraryStore.js'] = ROOT / 'src/lib/libraryStore.js'
        if path in sources:
            body, kind = sources[path].read_bytes(), 'text/javascript'
        elif path == '/':
            body, kind = HTML, 'text/html'
        elif path == '/api/classroom':
            body, kind = b'private-network-only', 'text/plain'
        else:
            body, kind = b'network-fallback', 'text/plain'
        self.send_response(200)
        self.send_header('Content-Type', kind)
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(body)
    def log_message(self, *_):
        pass

SEED = """async html => {
 const {openLibraryStore}=await import('/libraryStore.js');
 const reg=await navigator.serviceWorker.register('/complete-library-sw.js',{scope:'/',type:'classic'});
 await navigator.serviceWorker.ready;
 if(!navigator.serviceWorker.controller)await new Promise(resolve=>navigator.serviceWorker.addEventListener('controllerchange',resolve,{once:true}));
 const store=await openLibraryStore();
 const bytes=new TextEncoder().encode('HELLO');
 const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
 const key='packs/'+sha+'.bin',version='a'.repeat(64);
 const entry={pack:key,offset:0,bytes:5,sha256:sha,type:'audio/mpeg'};
 const m={schema:1,version,files:{'/audio/a.mp3':entry},packs:{[key]:{bytes:5,sha256:sha}}};
 await store.putPack(key,bytes);await store.activate(m);
 const cache=await caches.open('vocadash-public-shell-v1-'+version);
 await cache.put(location.origin+'/index.html',new Response(html,{headers:{'Content-Type':'text/html'}}));
 await cache.put(location.origin+'/assets/app-test.js',new Response('export const value=1',{headers:{'Content-Type':'text/javascript'}}));
 await store.setShellState({version,previous:null});
 window.fixture={store,m,key,bytes};
 return !!navigator.serviceWorker.controller;
}"""

def run(browser, origin):
    context = browser.new_context()
    page = context.new_page()
    page.goto(origin)
    assert page.evaluate(SEED, OFFLINE_HTML)
    print('PASS service worker registration and real IndexedDB activation')
    for _ in range(3):
        assert page.evaluate("async()=>{const r=await fetch('/audio/a.mp3');return [r.status,await r.text(),r.headers.get('X-VocaDash-Library')]}") == [200, 'HELLO', 'local']
    assert page.evaluate("async()=>{const r=await fetch('/audio/a.mp3',{headers:{Range:'bytes=1-3'}});return [r.status,await r.text(),r.headers.get('Content-Range')]}") == [206, 'ELL', 'bytes 1-3/5']
    assert COUNTS['/audio/a.mp3'] == 0
    print('PASS repeated local media and audio range: zero origin requests')
    assert page.evaluate("async()=>{const {store,m,key}=fixture;await store.putPack(key,new TextEncoder().encode('WRONG'));return [(await store.validPackKeys(m)).size,(await store.validPackKeys(m,{verifyHash:true})).size]}") == [1, 0]
    assert page.evaluate("async()=>{const {store,m,key}=fixture;await store.putPack(key,new Uint8Array([1]));try{await store.activate({...m,version:'b'.repeat(64)});return false}catch{return (await store.active()).version===m.version}}")
    assert page.evaluate("async()=>{const r=await fetch('/audio/a.mp3');return [r.status,r.headers.get('X-VocaDash-Library')] }") == [503, 'repair-required']
    assert COUNTS['/audio/a.mp3'] == 0
    page.evaluate("async()=>{const {store,key,bytes}=fixture;await store.putPack(key,bytes)}")
    assert page.evaluate("async()=>await(await fetch('/audio/a.mp3')).text()") == 'HELLO'
    print('PASS same-length corruption check, incomplete activation rejection and repair without network fallback')
    assert page.evaluate("async()=>await(await fetch('/api/classroom')).text()") == 'private-network-only'
    assert COUNTS['/api/classroom'] == 1
    if page.evaluate('!!navigator.locks'):
        page.evaluate("()=>{window.held=navigator.locks.request('vocadash-library-install',()=>new Promise(r=>{window.release=r}));}")
        page.wait_for_function('!!window.release')
        other = context.new_page(); other.goto(origin)
        assert other.evaluate("()=>navigator.locks.request('vocadash-library-install',{ifAvailable:true},lock=>!lock)")
        page.evaluate('window.release()'); other.close()
        print('PASS Web Locks across tabs')
    else:
        raise AssertionError('Web Locks unavailable')
    context.set_offline(True)
    page.reload(wait_until='domcontentloaded')
    assert page.locator('#source').inner_text() == 'offline'
    assert page.evaluate("async()=>await(await fetch('/assets/app-test.js')).text()") == 'export const value=1'
    assert page.evaluate("async()=>await(await fetch('/audio/a.mp3')).text()") == 'HELLO'
    assert page.evaluate("async()=>{try{await fetch('/api/classroom');return false}catch{return true}}")
    assert COUNTS['/audio/a.mp3'] == 0
    print('PASS offline reload, app asset and media; API stays network-only')
    context.close()

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--browser', choices=['chromium', 'webkit'], default='chromium')
    parser.add_argument('--executable')
    args = parser.parse_args()
    temp = tempfile.TemporaryDirectory()
    WORKER = Path(temp.name) / 'complete-library-sw.js'
    subprocess.run(['node', str(ROOT / 'tools/library-worker-build.mjs'), str(WORKER)], cwd=ROOT, check=True)
    server = ThreadingHTTPServer(('127.0.0.1', 0), Handler)
    Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as p:
            opts = {'headless': True}
            if args.executable:
                opts['executable_path'] = args.executable
            browser = getattr(p, args.browser).launch(**opts)
            try:
                run(browser, 'http://127.0.0.1:'+str(server.server_port))
            finally:
                browser.close()
    finally:
        server.shutdown()
        temp.cleanup()
