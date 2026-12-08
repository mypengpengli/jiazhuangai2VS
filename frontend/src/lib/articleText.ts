export const removeUnsafeBlocks = (value: string) => value.replace(/<\s*(script|style|noscript)\b[^>]*>[\s\S]*?<\/\s*\1\s*>/gi, '');

export const extractPlainText = (value?: string | null) => removeUnsafeBlocks(value || '')
  .replace(/<[^>]+>/g, ' ')
  .replace(/[#*`>\-\[\]()!|]/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();

export const htmlBodyText = (html: string) => removeUnsafeBlocks(html)
  .replace(/<br\b[^>]*>|<\/(?:p|li|h[1-6]|blockquote|tr|pre|div|section)\s*>/gi, '\n\n')
  .replace(/<[^>]+>/g, '')
  .replace(/(?:[ \t]*\r?\n){3,}/g, '\n\n')
  .trim();
