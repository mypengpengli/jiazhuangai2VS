'use client';

import { useEffect, useState } from 'react';
import { publicNews } from './publicNews';

export function useNewsQuery<T>(path: string | null) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{ path: string; data?: T; error?: boolean }>();
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 12_000);
    let current = true;
    publicNews<T>(path, controller.signal).then(
      data => { if (current) setState({ path, data }); },
      () => { if (current) setState({ path, error: true }); },
    ).finally(() => window.clearTimeout(timeout));
    return () => {
      current = false;
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [path, attempt]);

  const retry = () => { setState(undefined); setAttempt(n => n + 1); };
  return { ...(state?.path === path ? state : {}), retry };
}
