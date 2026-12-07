import type { MetadataRoute } from 'next'
import { RESUME_URL, SITE_URL } from '@/lib/site'

// 정적 내보내기(output: 'export')에서 빌드 때 out/sitemap.xml로 한 번 만들어진다.
export const dynamic = 'force-static'

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL, changeFrequency: 'monthly', priority: 1 },
    { url: `${SITE_URL}en/`, changeFrequency: 'monthly', priority: 0.8 },
    { url: RESUME_URL, changeFrequency: 'monthly', priority: 0.6 },
  ]
}
