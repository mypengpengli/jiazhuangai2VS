import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { cache } from 'react';
import type { Article } from '@/types/models';
import type { Locale } from './locale';
import { prepareArticleHtml } from './content';
import { NewsArticle, newsMetadata } from '@/components/pages/ArticleDetailPage';

const directory = join(process.cwd(), '.news');
export type EditionProps = { params: Promise<{ id: string }> };

export async function newsIndex(): Promise<(Pick<Article, 'id' | 'language'> & { snapshot: boolean })[]> {
  const [news, experience] = await Promise.all(['index.json', 'experience-index.json']
    .map(async file => JSON.parse(await readFile(join(directory, file), 'utf8'))));
  return [...news, ...experience];
}

export async function editionParams(locale: Locale) {
  if (!process.env.NEWS_SNAPSHOT) return [];
  return (await newsIndex()).filter(a => a.language === locale && a.snapshot)
    .map(a => ({ id: String(a.id) }));
}

const load = cache(async (id: string): Promise<Article> => {
  if (!/^\d+$/.test(id)) throw new Error('Invalid snapshot ID');
  return JSON.parse(await readFile(join(directory, id + '.json'), 'utf8'));
});

export async function editionMetadata({ params }: EditionProps) {
  return newsMetadata(await load((await params).id));
}

export async function Edition({ params }: EditionProps) {
  const article = await load((await params).id);
  const prepared = article.content_type === 'html' && prepareArticleHtml(article.content, article.title);
  return <NewsArticle article={article} locale={article.language ?? 'zh-CN'}>
    {prepared ? <div className="content-prose mt-7" dangerouslySetInnerHTML={{ __html: prepared.html }} /> : undefined}
  </NewsArticle>;
}
