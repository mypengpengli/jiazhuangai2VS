'use client';

import { useEffect, useState } from 'react';
import { publicNews } from './publicNews';

export function useNewsQuery<T>(path: string | null, assetPath?: string, expectedSlug?: string | null) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{ path: string; data?: T; error?: boolean }>();
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 12_000);
    let current = true;
    const load = async (): Promise<T> => {
      if (assetPath) {
        try {
          const response = await fetch(assetPath, { signal: controller.signal, credentials: 'omit' });
          if (response.ok) {
            const data = await response.json();
            // An old snapshot must not hide a newly published explicit link.
            if (expectedSlug == null || (Array.isArray(data.items) &&
                data.items.some((item: { slug: string }) => item.slug === expectedSlug))) return data as T;
          }
        } catch {
          if (controller.signal.aborted) throw new Error('Cancelled');
        }
      }
      return publicNews<T>(path, controller.signal);
    };
    load().then(
      data => { if (current) setState({ path, data }); },
      () => { if (current) setState({ path, error: true }); },
    ).finally(() => window.clearTimeout(timeout));
    return () => {
      current = false;
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [path, attempt, assetPath, expectedSlug]);

  const retry = () => { setState(undefined); setAttempt(n => n + 1); };
  return { ...(state?.path === path ? state : {}), retry };
}
