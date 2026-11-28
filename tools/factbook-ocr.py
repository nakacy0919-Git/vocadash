#!/usr/bin/env python3
"""Render every source page; retain OCR evidence, positions, confidence and PDF text.
Machine output is a review candidate, never a verified transcription.
Run: python tools/factbook-ocr.py 'Factbook PDF.pdf' output_dir --workers 8
"""
import argparse, csv, hashlib, io, json, os, re, subprocess
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import fitz
from PIL import Image, ImageOps

os.environ['OMP_THREAD_LIMIT'] = '1'
DOC = None

def init(path):
    global DOC
    DOC = fitz.open(path)

def page_record(i):
    p = DOC[i]
    rec = {'page': i+1, 'status': 'review_required', 'rendered': False}
    try:
        pix = p.get_pixmap(matrix=fitz.Matrix(1.7,1.7), colorspace=fitz.csRGB, alpha=False)
        rec['rendered'] = True
        rec['image_sha256'] = hashlib.sha256(pix.samples).hexdigest()
        rec['text_layer'] = p.get_text(sort=True)
        im = Image.frombytes('RGB',(pix.width,pix.height),pix.samples)
        # Crop margins/title; retain the source text layer independently.
        crop = im.crop((0,int(im.height*.17),im.width,int(im.height*.91)))
        g = ImageOps.grayscale(crop)
        # Condensed outline type is hard to read; expand horizontally.
        g = g.resize((int(g.width*1.55),g.height))
        b = io.BytesIO(); g.save(b,format='PNG')
        result = subprocess.run(['tesseract','stdin','stdout','-l','eng','--psm','11','tsv'],input=b.getvalue(),capture_output=True,timeout=45,check=True)
        rows = list(csv.DictReader(io.StringIO(result.stdout.decode()),delimiter='\t',quoting=csv.QUOTE_NONE))
        lines = {}
        for r in rows:
            if r.get('level')!='5' or not r.get('text','').strip(): continue
            key = tuple(r[k] for k in ('block_num','par_num','line_num'))
            lines.setdefault(key,[]).append({'text':r['text'],'confidence':float(r['conf']), 'box':[int(r[k]) for k in ('left','top','width','height')]})
        rec['ocr_lines'] = [{'text':' '.join(w['text'] for w in words),'words':words,'confidence':round(sum(w['confidence'] for w in words)/len(words),2)} for words in lines.values()]
        rec['ocr_status'] = 'completed' if rec['ocr_lines'] else 'no_text_detected'
        rec['ocr_dimensions'] = list(g.size)
    except Exception as ex:
        rec['ocr_status']='error'; rec['error']=str(ex)
    return rec

def main():
    ap=argparse.ArgumentParser(); ap.add_argument('pdf'); ap.add_argument('output'); ap.add_argument('--workers',type=int,default=8); args=ap.parse_args()
    out=Path(args.output); out.mkdir(parents=True,exist_ok=True)
    count=len(fitz.open(args.pdf))
    def needs_ocr(i):
        path = out/f'{i+1:04}.json'
        if not path.exists(): return True
        r = json.loads(path.read_text())
        return r.get('ocr_status') == 'error' or any('\n' in l['text'] or '\t' in l['text'] for l in r.get('ocr_lines', []))
    todo=[i for i in range(count) if needs_ocr(i)]
    with ProcessPoolExecutor(max_workers=args.workers,initializer=init,initargs=(args.pdf,)) as pool:
        for rec in pool.map(page_record,todo,chunksize=1):
            target=out/f'{rec["page"]:04}.json'; temp=target.with_suffix('.tmp')
            temp.write_text(json.dumps(rec,ensure_ascii=False),encoding='utf8'); temp.replace(target)
            if rec['page']%50==0: print(f'{rec["page"]}/{count}',flush=True)

if __name__=='__main__': main()
