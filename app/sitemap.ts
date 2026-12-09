import type { MetadataRoute } from 'next'
import { sitemapEntries } from '@/lib/sitemapEntries'

// 정적 내보내기(output: 'export')에서 빌드 때 out/sitemap.xml로 한 번 만들어진다.
// 영어판(/en/)은 NEXT_PUBLIC_ENABLE_EN=1 빌드에서만 들어간다 (lib/sitemapEntries.ts).
export const dynamic = 'force-static'

export default function sitemap(): MetadataRoute.Sitemap {
  return sitemapEntries()
}
