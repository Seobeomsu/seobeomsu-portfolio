import type { Metadata } from 'next'
import { IBM_Plex_Mono, IBM_Plex_Sans_KR } from 'next/font/google'
import { Analytics } from '@vercel/analytics/react'
import MotionProvider from '@/components/MotionProvider'
import {
  BASE_PATH,
  GITHUB_URL,
  PERSON_NAME,
  SITE_DESCRIPTION,
  SITE_KEYWORDS,
  SITE_ORIGIN,
  SITE_TITLE,
} from '@/lib/site'
import './globals.css'

// 블루프린트/시스템 설계도 감성 — IBM Plex 패밀리로 통일 (기술적·정밀한 인상)
const plexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-plex-mono',
  display: 'swap',
})

const plexKR = IBM_Plex_Sans_KR({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-plex-kr',
  display: 'swap',
  preload: false, // 한글 서브셋이 커서 preload 경고 방지
})

export const metadata: Metadata = {
  // origin만 — 파일 규칙 이미지(opengraph-image.png 등)에는 Next가 basePath를 스스로 붙인다 (lib/site.ts 참고)
  metadataBase: new URL(SITE_ORIGIN),
  title: { default: SITE_TITLE, template: `%s | ${PERSON_NAME}` },
  description: SITE_DESCRIPTION,
  keywords: SITE_KEYWORDS,
  authors: [{ name: PERSON_NAME, url: GITHUB_URL }],
  creator: PERSON_NAME,
  alternates: { canonical: `${BASE_PATH}/` },
  openGraph: {
    type: 'website',
    locale: 'ko_KR',
    siteName: `${PERSON_NAME} 포트폴리오`,
    url: `${BASE_PATH}/`,
    title: SITE_TITLE,
    description: 'Java · Spring Boot 백엔드 개발자 — 문제를 정의하고 구조로 해결합니다.',
    // 이미지는 app/opengraph-image.png 파일 규칙으로 자동 추가
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_TITLE,
    description: 'Java · Spring Boot 백엔드 개발자 — 문제를 정의하고 구조로 해결합니다.',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className={`${plexMono.variable} ${plexKR.variable}`}>
      <body>
        {/* JS가 꺼져 있으면 framer-motion의 처음 상태(opacity:0)가 그대로 남아 글이 안 보인다 → 보이게 */}
        <noscript
          dangerouslySetInnerHTML={{
            __html: '<style>main [style*="opacity:0"]{opacity:1!important;transform:none!important}</style>',
          }}
        />
        <MotionProvider>{children}</MotionProvider>
        <Analytics />
      </body>
    </html>
  )
}
