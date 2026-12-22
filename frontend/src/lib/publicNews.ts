// Public, anonymous reads only. Never cache authentication, comments or writes.
const backend = process.env.NEXT_PUBLIC_BACKEND_API_URL || 'http://localhost:8787';
const ttl = 45_000;
const cache = new Map<string, { expires: number; data: unknown }>();

export async function publicNews<T>(path: string, signal: AbortSignal, refresh = false): Promise<T> {
  const url = backend + '/api/articles' + path;
  const entry = cache.get(url);
  if (!refresh && entry && entry.expires > Date.now()) return entry.data as T;
  const result = await fetch(url, { signal, credentials: 'omit' });
  if (!result.ok) throw new Error('News API returned ' + result.status);
  const data = await result.json() as T;
  if (!signal.aborted && typeof window !== 'undefined') {
    if (cache.size >= 32) cache.delete(cache.keys().next().value!);
    cache.set(url, { data, expires: Date.now() + ttl });
  }
  return data;
}
