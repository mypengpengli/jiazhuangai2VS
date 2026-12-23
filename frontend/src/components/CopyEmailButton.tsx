'use client';

import { Check, Copy } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Locale } from '@/lib/locale';
import { contactEmail } from '@/lib/navigation';

export default function CopyEmailButton({ locale }: { locale: Locale }) {
  const [result, setResult] = useState<'copied' | 'failed'>();
  const en = locale === 'en';
  const label = en ? 'Copy email address' : '复制邮箱';

  useEffect(() => {
    if (!result) return;
    const timer = window.setTimeout(() => setResult(undefined), 3000);
    return () => window.clearTimeout(timer);
  }, [result]);

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(contactEmail);
      setResult('copied');
    } catch {
      setResult('failed');
    }
  }

  return (
    <div className="relative">
      <button type="button" onClick={copyEmail} title={label} aria-label={label}
        className="grid size-11 place-items-center rounded-control border border-slate-300 bg-white text-slate-700 hover:border-sky-400 hover:text-brand-strong">
        {result === 'copied' ? <Check className="size-4 text-emerald-700" /> : <Copy className="size-4" />}
      </button>
      <span role="status" className="absolute right-0 top-full mt-1 whitespace-nowrap text-xs text-slate-600">
        {result === 'copied' && (en ? 'Copied' : '已复制')}
        {result === 'failed' && (en ? 'Please copy the address manually' : '请手动复制邮箱地址')}
      </span>
    </div>
  );
}
