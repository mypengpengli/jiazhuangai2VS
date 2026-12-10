import { NextResponse, type NextRequest } from 'next/server';
import { LANGUAGE_COOKIE, preferredLocale } from '@/lib/locale';

const CRAWLER_UA =
  /googlebot|mediapartners-google|adsbot-google|google-display-ads-bot|google-inspectiontool|google-agent|bingbot|baiduspider|yandexbot|duckduckbot|slurp/i;

export function middleware(request: NextRequest) {
  const destination = request.nextUrl.clone();
  const path = destination.pathname;
  if (path === '/en' || path.startsWith('/en/')) {
    destination.pathname = path.slice(3) || '/';
    const response = NextResponse.redirect(destination, 308);
    if (destination.pathname === '/') {
      // The old English homepage is an explicit choice, including on Chinese browsers.
      response.cookies.set(LANGUAGE_COOKIE, 'en', { path: '/', sameSite: 'lax', secure: destination.protocol === 'https:' });
      response.headers.set('Cache-Control', 'private, no-store');
    }
    return response;
  }

  if (path !== '/') {
    // These legacy entry points only have a Chinese edition.
    destination.pathname = `/cn${path}`;
    return NextResponse.redirect(destination, 308);
  }

  const saved = request.cookies.get(LANGUAGE_COOKIE)?.value;
  const locale = saved === 'en' || saved === 'zh-CN'
    ? saved
    : preferredLocale(request.headers.get('accept-language'));

  destination.pathname = '/cn';
  const response = locale === 'zh-CN' && !CRAWLER_UA.test(request.headers.get('user-agent') || '')
    ? NextResponse.redirect(destination, 307)
    : NextResponse.next();
  response.headers.set('Cache-Control', 'private, no-store');
  response.headers.set('Vary', 'Accept-Language, Cookie, User-Agent');
  return response;
}

export const config = { matcher: ['/', '/en/:path*', '/tools', '/unsubscribe', '/categories', '/vip'] };
