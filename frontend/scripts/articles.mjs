export async function handle(request, env, ctx, snapshots, next) {
  const url = new URL(request.url);
  if (/^\/(cn\/)?edition\//.test(url.pathname)) return new Response(null, { status: 404 });
  if (request.method !== 'GET' && request.method !== 'HEAD') return next.fetch(request, env, ctx);
  if (snapshots.has(url.pathname)) {
    // All query variants of a public article share the same static document.
    url.search = '';
    const asset = await env.ASSETS.fetch(new Request(url, { method: request.method }));
    if (asset.ok) {
      const response = new Response(asset.body, asset);
      response.headers.set('X-News-Source', 'archive');
      return response;
    }
  }
  // Only the public, anonymous HTML response can be shared. Navigation
  // payloads, previews and the admin/API routes must not use this cache.
  if (request.method !== 'GET' || request.headers.has('RSC') || request.headers.has('Authorization')
      || !/^\/(cn\/)?articles\/[\w-]+$/.test(url.pathname) || url.search) {
    return next.fetch(request, env, ctx);
  }

  const key = new Request(url, { headers: { Accept: 'text/html' } });
  const cache = caches.default;
  const cached = await cache.match(key);
  if (cached) return cached;
  const response = await next.fetch(key, env, ctx);
  if (response.status !== 200 || response.headers.has('Set-Cookie') ||
      !response.headers.get('Content-Type')?.includes('text/html')) return response;

  // No cookies, query parameters or client-specific headers are sent above.
  const publicPage = new Response(response.body, response);
  publicPage.headers.set('Cache-Control', 'public, max-age=0, s-maxage=300');
  publicPage.headers.set('X-News-Source', 'live');
  ctx.waitUntil(cache.put(key, publicPage.clone()).catch(() => {}));
  return publicPage;
}
