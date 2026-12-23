import { BookOpenText, Mail, PanelsTopLeft, ScanSearch } from 'lucide-react';
import type { Locale } from '@/lib/locale';
import { contactEmail } from '@/lib/navigation';
import CopyEmailButton from '@/components/CopyEmailButton';

export default function PartnershipsPage({ locale }: { locale: Locale }) {
  const en = locale === 'en';
  const options = [
    {
      icon: ScanSearch,
      title: en ? 'Product testing' : '产品体验',
      description: en
        ? 'Share a new AI model, tool or device and a real task we can try it on.'
        : '欢迎推荐 AI 模型、软件或硬件，并提供一个适合实际测试的使用场景。',
    },
    {
      icon: BookOpenText,
      title: en ? 'Sponsored content' : '内容赞助',
      description: en
        ? 'Propose a hands-on tutorial or case study that shows how your team solves a specific problem.'
        : '围绕一个具体问题，合作制作实操教程或案例，展示团队如何用 AI 解决它。',
    },
    {
      icon: PanelsTopLeft,
      title: en ? 'Advertising' : '广告投放',
      description: en
        ? 'Tell us which readers you want to reach, your preferred language and campaign dates.'
        : '可洽谈中文或英文页面的广告位，请注明目标读者、投放语言和预计档期。',
    },
  ];
  const subject = en ? 'Partnership inquiry | Jiazhuang AI' : '商务合作 | 加装AI助手';

  return (
    <div className="page-shell py-8 sm:py-12">
      <div className="mx-auto max-w-[var(--reading-max)]">
        <h1 className="text-3xl font-bold text-slate-950">{en ? 'Partnerships' : '商务合作'}</h1>
        <p className="mt-3 leading-7 text-slate-600">
          {en
            ? 'We work with AI teams and brands to introduce useful products to readers in Chinese and English.'
            : '加装AI助手面向中英文读者，欢迎 AI 开发团队和品牌方与我们洽谈合作。'}
        </p>
        <ul className="mt-6 divide-y divide-slate-200 border-y border-slate-200">
          {options.map(({ icon: Icon, title, description }) => (
            <li key={title} className="flex items-start gap-4 py-5">
              <span className="grid size-10 shrink-0 place-items-center rounded-control bg-sky-100 text-brand-strong">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-semibold text-slate-950">{title}</h2>
                <p className="mt-1 text-sm leading-6 text-slate-600">{description}</p>
              </div>
            </li>
          ))}
        </ul>
        <h2 className="mt-7 text-xl font-bold text-slate-950">{en ? 'Contact us' : '联系我们'}</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          {en
            ? 'Please include your company name, a product link and your proposal. We label paid content and retain editorial independence.'
            : '来信请附上品牌名称、产品链接和合作需求。付费合作会明确标注，产品评价保持独立。'}
        </p>
        <div className="mt-4 flex items-center gap-2">
          <a href={`mailto:${contactEmail}?subject=${encodeURIComponent(subject)}`} className="inline-flex min-h-11 items-center gap-2 rounded-control bg-brand-strong px-4 text-sm font-semibold text-white hover:bg-sky-800">
            <Mail className="size-4" aria-hidden="true" />{contactEmail}
          </a>
          <CopyEmailButton locale={locale} />
        </div>
      </div>
    </div>
  );
}
