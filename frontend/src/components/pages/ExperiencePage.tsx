'use client';

import { useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { useNewsQuery } from '@/lib/useNewsQuery';
import NewsStatus from '@/components/NewsStatus';
import Link from 'next/link';
import { localizedPath, type Locale } from '@/lib/locale';
import LanguageLink from '@/components/LanguageLink';
import { BookOpen, ChevronRight, ListTree, Wrench } from 'lucide-react';
import { Article } from '@/types/models';
import ExperienceDocTree from '@/components/ExperienceDocTree';
import ExperienceMobileNavigator from '@/components/ExperienceMobileNavigator';
import MarkdownRenderer from '@/components/MarkdownRenderer';
import { extractPlainText } from '@/lib/articleText';
import { prepareArticleHtml } from '@/lib/content';
import { buildExperienceDocTree, flattenExperienceDocTree } from '@/lib/experienceDocs';

const EXPERIENCE_CATEGORY = 'site-experience';
const excerpt = (article: Article) => article.summary || extractPlainText(article.content).slice(0, 125);

export default function ExperiencePage({ locale }: { locale: Locale }) {
  const slug = useSearchParams().get('slug');
  const en = locale === 'en';
  const home = localizedPath('/experience', locale);
  const staticRoot = '/experience-data/' + locale;
  const index = useNewsQuery<{ items: Article[] }>(
    `?category=${EXPERIENCE_CATEGORY}&limit=200&sortBy=display_date&orderDirection=desc&language=${locale}`,
    staticRoot + '/index.json', slug
  );
  const tree = useMemo(() => buildExperienceDocTree(index.data?.items ?? []), [index.data]);
  const flattened = useMemo(() => flattenExperienceDocTree(tree), [tree]);
  const activeEntry = flattened.find(entry => entry.article.slug === slug) || flattened[0];
  const activePath = activeEntry?.path || [];
  const current = useNewsQuery<Article>(activeEntry ? '/' + encodeURIComponent(activeEntry.article.slug) : null,
    activeEntry ? staticRoot + '/' + activeEntry.article.id + '.json' : undefined);
  const article = current.data;
  const prepared = useMemo(() => article?.content_type === 'html'
    ? prepareArticleHtml(article.content, article.title) : null, [article]);

  if (!index.data) return <NewsStatus locale={locale} retry={index.error ? index.retry : undefined} />;
  return <div className="page-shell py-5 sm:py-7"><div className="mb-4"><ExperienceMobileNavigator nodes={tree} activeId={activeEntry?.article.id} locale={locale} activePathIds={activePath.map((node) => node.id)} /></div><div className="grid gap-6 lg:grid-cols-[250px_minmax(0,1fr)_220px]">
    <aside className="hidden lg:block lg:sticky lg:top-20 lg:self-start"><div className="surface-card p-4"><p className="text-sm font-semibold text-brand">{en ? "Documentation" : "文档中心"}</p><h1 className="mt-1 text-xl font-bold text-slate-950">{en ? "Field Notes" : "本站经验分享"}</h1><p className="mt-2 text-sm leading-6 text-slate-500">{en ? "Practical notes on tools, site development, and repeatable workflows." : "记录网站建设、工具使用和可以复用的内容工作流。"}</p><div className="mt-5"><ExperienceDocTree nodes={tree} activeId={activeEntry?.article.id} locale={locale} activePathIds={activePath.map((node) => node.id)} /></div></div></aside>
    <main className="min-w-0"><article className="surface-card p-5 sm:p-8">{article ? <><nav className="flex flex-wrap items-center gap-1.5 text-sm text-slate-400" aria-label={en ? 'Document trail' : '文档路径'}><a href={home} className="font-medium text-brand hover:text-brand-strong">{en ? "Field Notes" : "本站经验分享"}</a>{activePath.map((node, index) => <span key={node.id} className="inline-flex min-w-0 items-center gap-1.5"><ChevronRight className="size-3.5 shrink-0" />{index === activePath.length - 1 ? <span className="truncate">{node.title}</span> : <a href={`${home}?slug=${encodeURIComponent(node.slug)}`} className="hover:text-brand">{node.title}</a>}</span>)}</nav><h2 className="mt-5 text-3xl font-bold leading-tight text-slate-950">{article.title}</h2><p className="mt-3 text-sm leading-6 text-slate-500">{excerpt(article)}</p><div className="mt-7 border-t border-slate-100 pt-1">{prepared?.html ? <div className="content-prose" dangerouslySetInnerHTML={{ __html: prepared.html }} /> : <div className="content-prose"><MarkdownRenderer content={article.content || ''} /></div>}</div></> : activeEntry ? <NewsStatus locale={locale} retry={current.error ? current.retry : undefined} /> : <div className="py-16 text-center"><BookOpen className="mx-auto size-10 text-sky-300" /><h2 className="mt-4 text-2xl font-bold text-slate-900">{en ? "No English field notes yet" : "准备沉淀经验"}</h2>{en ? <LanguageLink href="/experience" locale="zh-CN" className="mt-5 inline-flex font-medium text-brand hover:underline">Browse the Chinese Field Notes</LanguageLink> : <><p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-500">在后台新建文章时选择“本站经验分享”，即可把它维护成多级文档目录。</p><Link href="/admin/articles/new?category=site-experience" className="mt-6 inline-flex min-h-11 items-center rounded-control bg-brand px-4 text-sm font-medium text-white hover:bg-brand-strong">新建经验文档</Link></>}</div>}</article></main>
    <aside className="hidden lg:block lg:sticky lg:top-20 lg:self-start"><div className="surface-card p-4"><div className="flex items-center gap-2"><ListTree className="size-4 text-brand" /><h2 className="text-sm font-semibold text-slate-900">{en ? "On this page" : "本文目录"}</h2></div>{prepared?.headings.length ? <nav className="mt-3 grid gap-1">{prepared.headings.map((heading) => <a key={heading.id} href={`#${heading.id}`} className={`rounded-control px-2 py-1.5 text-sm text-slate-500 transition hover:bg-slate-50 hover:text-brand-strong ${heading.level === 3 ? 'pl-5' : ''}`}>{heading.text}</a>)}</nav> : <p className="mt-3 text-sm leading-6 text-slate-400">{en ? "Headings will appear here." : "正文中的二级、三级标题会自动显示在这里。"}</p>}</div>{!en && <div className="surface-card mt-4 p-4"><div className="flex items-center gap-2"><Wrench className="size-4 text-brand" /><h2 className="text-sm font-semibold text-slate-900">维护入口</h2></div><div className="mt-3 grid gap-2 text-sm"><Link href="/admin/articles?category=site-experience" className="rounded-control bg-sky-50 px-3 py-2 font-medium text-brand-strong hover:bg-sky-100">管理经验文档</Link><Link href="/admin/articles/new?category=site-experience" className="rounded-control bg-slate-50 px-3 py-2 font-medium text-slate-700 hover:bg-slate-100">新建经验文档</Link></div></div>}</aside>
  </div></div>;
}
