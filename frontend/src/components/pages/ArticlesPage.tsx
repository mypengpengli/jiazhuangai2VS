'use client';

import { useSearchParams } from 'next/navigation';
import { useNewsQuery } from '@/lib/useNewsQuery';
import NewsStatus from '@/components/NewsStatus';
import Link from 'next/link';
import { FolderSearch, Search } from 'lucide-react';
import { redirect } from 'next/navigation';
import { Article } from '@/types/models';
import ArticleFeed from '@/components/ArticleFeed';
import SearchBox from '@/components/SearchBox';
import { localizedPath, type Locale } from '@/lib/locale';

const ARTICLE_PAGE_SIZE = 12;

const categoryMappings = {
  'test': { name: '大语言模型', description: '语言模型、Agent 与推理能力的最新动态' },
  's': { name: '生图模型', description: '图像生成、编辑与视觉模型进展' },
  'thyroid-basics': { name: '生图模型', description: '图像生成、编辑与视觉模型进展' },
  'video': { name: '视频模型', description: '视频生成、编辑与多模态创作工具' },
  'voice': { name: '音频模型', description: '语音、音乐与音频理解模型' },
  'music': { name: '音频模型', description: '语音、音乐与音频理解模型' },
  'hardware': { name: 'AI硬件', description: '芯片、算力与 AI 基础设施' },
  'soft': { name: 'AI工具', description: '适合实际使用的 AI 软件与工作流' },
  'locksoft': { name: 'AI工具', description: '适合实际使用的 AI 软件与工作流' },
} as const;

const englishGroups: Record<string, [string, string]> = {
  test: ['Language Models', 'Language models, agents, and advances in reasoning'],
  s: ['Image Models', 'Image generation, editing, and visual models'],
  video: ['Video Models', 'Video generation, editing, and multimodal tools'],
  voice: ['Audio Models', 'Speech, music, and audio understanding'],
  hardware: ['AI Hardware', 'Chips, compute, and AI infrastructure'],
  soft: ['AI Tools', 'AI software and practical workflows'],
};
const groupAliases: Record<string, string> = {
  'thyroid-basics': 's', music: 'voice', locksoft: 'soft', 'da-yu-yan-mo-xing': 'test',
};

export default function ArticlesPage({ locale }: { locale: Locale }) {
  const searchParams = useSearchParams();
  const params = {
    category: searchParams.get('category') || undefined,
    categories: searchParams.get('categories') || undefined,
    search: searchParams.get('search') || undefined,
  };


  const en = locale === 'en';
  const categorySlugs = params.categories?.split(',').map((item) => item.trim()).filter(Boolean) || (params.category ? [params.category] : []);
  const slug = categorySlugs[0];
  const categoryInfo = categoryMappings[slug as keyof typeof categoryMappings];
  const englishGroup = englishGroups[groupAliases[slug] || slug];
  const search = params.search?.trim();
  const title = search ? (en ? `Search: ${search}` : `搜索：${search}`) : en ? englishGroup?.[0] || 'All News' : categoryInfo?.name || '全部资讯';
  const description = search ? (en ? 'Articles matching your search' : '查看与关键词相关的文章结果') : en ? englishGroup?.[1] || 'Browse AI news by date' : categoryInfo?.description || '按时间浏览最新 AI 资讯';
  const query = { category: params.categories ? undefined : params.category, categories: params.categories, search };
  const filters = new URLSearchParams({
    limit: String(ARTICLE_PAGE_SIZE), page: '1', sortBy: 'display_date', orderDirection: 'desc', language: locale,
  });
  for (const [key, value] of Object.entries(query)) if (value) filters.set(key, value);
  const notes = categorySlugs.includes('site-experience');
  const { data, error, retry } = useNewsQuery<{
    items: Article[]; current_page: number; total_pages: number; total_items: number;
  }>(notes ? null : '?' + filters);
  if (notes) redirect(localizedPath('/experience', locale));
  if (!data) return <NewsStatus locale={locale} retry={error ? retry : undefined} />;

  const items = data.items || [];
  return (
    <div className="page-shell py-5 sm:py-7">
      <section className="surface-card flex flex-col gap-4 p-4 sm:p-5 md:flex-row md:items-center md:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-control bg-sky-50 text-brand">{params.search ? <Search className="size-5" /> : <FolderSearch className="size-5" />}</span>
          <div><h1 className="text-2xl font-bold text-slate-950">{title}</h1><p className="mt-1 text-sm text-slate-500">{description} · {data.total_items || 0}{en ? ' articles' : ' 篇'}</p></div>
        </div>
        <SearchBox key={search} locale={locale} initialValue={params.search || ''} compact className="w-full md:max-w-md" />
      </section>

      {items.length ? (
        <div className="mt-7"><ArticleFeed key={JSON.stringify(query)} locale={locale} initialArticles={items} initialPage={data.current_page || 1} totalPages={data.total_pages || 1} totalItems={data.total_items || items.length} query={query} /></div>
      ) : (
        <section className="surface-card mt-7 py-16 text-center"><p className="text-base font-medium text-slate-700">{en ? 'No matching articles' : '没有找到匹配的文章'}</p><p className="mt-2 text-sm text-slate-500">{en ? 'Try a different search or browse the latest news.' : '可以更换关键词，或回到最新资讯继续浏览。'}</p><Link href={localizedPath('/', locale)} className="mt-5 inline-flex min-h-11 items-center rounded-control bg-brand px-4 text-sm font-medium text-white hover:bg-brand-strong">{en ? 'Back to Home' : '返回首页'}</Link></section>
      )}
    </div>
  );
}
