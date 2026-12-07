import { GITHUB_URL } from '@/lib/site'

/**
 * 연락처 — 홈 Contact 섹션과 /resume/ 이 같이 쓴다.
 * 공개 저장소다. 여기 없는 새 개인 연락처(전화번호·주소 등)는 넣지 않는다.
 */
export const EMAIL = 'beom710@gmail.com'

export interface ContactLink {
  label: string
  cmd: string
  href: string
  /** 새 탭으로 여는 바깥 주소 */
  external?: boolean
  /** 사이트 안 주소 — next/link로 그려야 basePath가 붙는다 */
  internal?: boolean
}

export const contactLinks: ContactLink[] = [
  { label: EMAIL, cmd: 'mail', href: `mailto:${EMAIL}` },
  { label: 'github.com/Seobeomsu', cmd: 'git', href: GITHUB_URL, external: true },
  { label: '이력서 (인쇄 · PDF로 저장)', cmd: 'resume', href: '/resume/', internal: true },
]
