export const maxSnapshots = 4000;

export function shouldSnapshot(slug, position) {
  return position < maxSnapshots && /^[\w-]{1,200}$/.test(slug);
}

// Pages accepts 100 rules total, including those reserved by next-on-pages.
// Don't exclude the whole article namespace: brand new posts need live fallback.
export function directRoutes(routes, paths, staticPrefixes = []) {
  const excluded = new Set(routes.exclude);
  for (const path of staticPrefixes) {
    if (excluded.size + routes.include.length >= 100 && !excluded.has(path)) throw new Error('No room for required static route: ' + path);
    excluded.add(path);
  }
  for (const path of paths) {
    if (excluded.size + routes.include.length >= 100) break;
    if (path.length <= 100 && /^\/(cn\/)?articles\/[\w-]+$/.test(path)) excluded.add(path);
  }
  return { ...routes, exclude: [...excluded] };
}
