import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/site'

// 빌드 때 out/robots.txt로 만들어진다.
// 주의: 이 사이트는 하위 경로(/seobeomsu-portfolio/)라, 검색엔진이 실제로 읽는 robots.txt는
// https://seobeomsu.github.io/robots.txt(사용자 사이트 저장소)다. 이 파일은 사이트맵 위치를 알리는 용도이고,
// 사이트맵은 Search Console에 직접 제출하는 것이 확실하다.
export const dynamic = 'force-static'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/' },
    sitemap: `${SITE_URL}sitemap.xml`,
  }
}
