import type { Metadata } from 'next'
import Link from 'next/link'
import RootShell from '@/components/RootShell'
import { enEnabled, SITE_ORIGIN } from '@/lib/site'

// root layout이 언어별로 둘(app/(ko), app/(en))이라 404(out/404.html)는 여기서 따로 만든다.
// next.config.ts의 experimental.globalNotFound가 켜져 있어야 쓰인다.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: '404 | seobeomsu',
  robots: { index: false },
}

export default function GlobalNotFound() {
  return (
    <RootShell lang="ko">
      <main className="min-h-screen flex flex-col items-center justify-center gap-4 px-6 text-center font-mono">
        <p className="text-amber text-[12px] tracking-[0.25em]">{'// 404'}</p>
        <h1 className="font-kr text-2xl font-bold text-fg">페이지를 찾을 수 없습니다</h1>
        <p lang="en" className="text-fg-dim text-[13px]">Page not found</p>
        <div className="flex gap-3 text-[13px]">
          <Link href="/" hrefLang="ko" className="text-signal border border-signal/30 px-4 py-2 rounded-sm hover:bg-signal/10">
            처음으로
          </Link>
          {/* 영어판은 공개 빌드(NEXT_PUBLIC_ENABLE_EN=1)에서만 링크한다 */}
          {enEnabled() && (
            <Link href="/en/" hrefLang="en" lang="en" className="text-fg-dim border border-line-2 px-4 py-2 rounded-sm hover:text-signal">
              English
            </Link>
          )}
        </div>
      </main>
    </RootShell>
  )
}
