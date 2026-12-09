import { NextResponse, type NextRequest } from 'next/server';
import { LANGUAGE_COOKIE, preferredLocale } from '@/lib/locale';

const CRAWLER_UA =
  /googlebot|mediapartners-google|adsbot-google|google-display-ads-bot|google-inspectiontool|google-agent|bingbot|baiduspider|yandexbot|duckduckbot|slurp/i;

export function middleware(request: NextRequest) {
  const userAgent = request.headers.get('user-agent') || '';
  const acceptLanguage = request.headers.get('accept-language');
  const saved = request.cookies.get(LANGUAGE_COOKIE)?.value;

  // Serve root "/" directly to search/AdSense crawlers and requests without
  // explicit language preference so domain verification never hits a 307 redirect.
  if (CRAWLER_UA.test(userAgent) || (!saved && !acceptLanguage)) {
    const response = NextResponse.next();
    response.headers.set('Vary', 'Accept-Language, Cookie');
    return response;
  }

  const locale = saved === 'en' || saved === 'zh-CN'
    ? saved
    : preferredLocale(acceptLanguage);

  if (locale === 'en') {
    const destination = request.nextUrl.clone();
    destination.pathname = '/en';
    const response = NextResponse.redirect(destination);
    response.headers.set('Cache-Control', 'private, no-store');
    response.headers.set('Vary', 'Accept-Language, Cookie');
    return response;
  }

  const response = NextResponse.next();
  response.headers.set('Vary', 'Accept-Language, Cookie');
  return response;
}

export const config = { matcher: ['/'] };
