import type { Locale } from '@/lib/locale';

export default function NewsStatus({ locale, retry }: { locale: Locale; retry?: () => void }) {
  const en = locale === 'en';
  return <div role="status" className="page-shell py-16 text-center text-sm text-slate-600">
    {retry ? <>
      {en ? 'Temporarily unavailable.' : '内容暂时无法加载。'}
      <button className="ml-2 p-2 font-medium text-brand" type="button" onClick={retry}>{en ? 'Retry' : '重试'}</button>
    </> : (en ? 'Loading…' : '正在加载…')}
  </div>;
}
