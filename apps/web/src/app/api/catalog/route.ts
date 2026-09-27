import { NextResponse } from 'next/server';
import { Locale } from '@plumbing/db';
import { isLanguage } from '@/lib/i18n';
import { getCachedCatalog } from '@/lib/cachedCatalog';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const localeParam = url.searchParams.get('locale');
  const locale = isLanguage(localeParam) ? (localeParam as Locale) : Locale.en;
  const catalog = await getCachedCatalog(locale);
  return NextResponse.json(
    catalog,
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
