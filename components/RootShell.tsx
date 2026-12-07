import type { ReactNode } from 'react'
import { IBM_Plex_Mono, IBM_Plex_Sans_KR } from 'next/font/google'
import { Analytics } from '@vercel/analytics/react'
import MotionProvider from '@/components/MotionProvider'
import type { Locale } from '@/lib/content'
import '@/app/globals.css'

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

/**
 * <html>·<body> 공통 틀. 언어마다 root layout이 따로 있어(app/(ko), app/(en)) <html lang>이 페이지마다 맞게 나온다.
 * 정적 내보내기라 요청 시점에 lang을 바꿀 수 없으므로 route group 두 개로 나눴다.
 */
export default function RootShell({ lang, children }: { lang: Locale; children: ReactNode }) {
  return (
    <html lang={lang} className={`${plexMono.variable} ${plexKR.variable}`}>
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
