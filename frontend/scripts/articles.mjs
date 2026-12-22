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
  return next.fetch(request, env, ctx);
}
