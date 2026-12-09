import type { MetadataRoute } from 'next'
import { enEnabled, RESUME_URL, SITE_URL } from '@/lib/site'

/**
 * sitemap.xml 항목 (app/sitemap.ts). 영어판(/en/)은 공개 빌드(NEXT_PUBLIC_ENABLE_EN=1)에서만 넣는다.
 * 인자로 받아 단위 테스트에서 두 경우를 모두 본다.
 */
export function sitemapEntries(enableEn: boolean = enEnabled()): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL, changeFrequency: 'monthly', priority: 1 },
    ...(enableEn ? [{ url: `${SITE_URL}en/`, changeFrequency: 'monthly' as const, priority: 0.8 }] : []),
    { url: RESUME_URL, changeFrequency: 'monthly', priority: 0.6 },
  ]
}
