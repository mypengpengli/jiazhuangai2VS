import { useMemo } from 'react';
import MarkdownRenderer from './MarkdownRenderer';
import { normalizeMarkdownContent, prepareArticleHtml } from '@/lib/content';

export default function RichArticleBody({ content, contentType, title }: {
  content: string;
  contentType: string;
  title: string;
}) {
  const html = useMemo(
    () => contentType === 'html' ? prepareArticleHtml(content, title).html : null,
    [content, contentType, title],
  );

  if (html !== null) return <div className="content-prose mt-7" dangerouslySetInnerHTML={{ __html: html }} />;

  return <div className="content-prose mt-7"><MarkdownRenderer content={normalizeMarkdownContent(content, title)} /></div>;
}
