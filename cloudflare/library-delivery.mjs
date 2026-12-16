const allowedOrigins = new Set([
  'https://vocadash.pic-speak-story.com',
  'https://vocadash.vercel.app',
  'https://vocadash-36z62p9d8-kohei-nakashimas-projects.vercel.app',
  'https://vocadash-git-feat-complete-lib-05ccf8-kohei-nakashimas-projects.vercel.app',
  'https://vocadash-kvl2hp7ew-kohei-nakashimas-projects.vercel.app',
]);

const publicObject = /^(?:release\.json|manifests\/[a-f0-9]{64}\.json|packs\/[a-f0-9]{64}\.bin|shell-packs\/[a-f0-9]{64}\/(?:0|[1-9][0-9]{0,2})\.bin)$/;

export default {
  async fetch(request, env) {
    const { pathname, search } = new URL(request.url);
    const key = pathname.slice(1);
    const headers = new Headers({ 'Cache-Control': 'no-store', Vary: 'Origin' });

    if (search || !publicObject.test(key)) {
      return new Response(null, { status: 404, headers });
    }

    const origin = request.headers.get('Origin');
    if (origin && !allowedOrigins.has(origin)) {
      return new Response(null, { status: 403, headers });
    }
    if (origin) {
      headers.set('Access-Control-Allow-Origin', origin);
      headers.set('Access-Control-Expose-Headers', 'ETag, Content-Length');
    }

    if (request.method === 'OPTIONS' && origin) {
      headers.set('Access-Control-Allow-Methods', 'GET, HEAD');
      headers.set('Access-Control-Max-Age', '3600');
      return new Response(null, { status: 204, headers });
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      headers.set('Allow', 'GET, HEAD, OPTIONS');
      return new Response(null, { status: 405, headers });
    }
    if (!env.LIBRARY) {
      return new Response(null, { status: 503, headers });
    }

    const object = request.method === 'HEAD'
      ? await env.LIBRARY.head(key)
      : await env.LIBRARY.get(key);
    if (!object) return new Response(null, { status: 404, headers });

    headers.set('Content-Type', key.endsWith('.json') ? 'application/json' : 'application/octet-stream');
    headers.set('Content-Length', String(object.size));
    headers.set('ETag', object.httpEtag);
    headers.set('X-Content-Type-Options', 'nosniff');
    headers.set('Cache-Control', key === 'release.json'
      ? 'public, max-age=60, must-revalidate'
      : 'public, max-age=31536000, immutable');
    return new Response(request.method === 'HEAD' ? null : object.body, { headers });
  },
};
