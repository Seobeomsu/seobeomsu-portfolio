import type { Metadata } from 'next'
import RootShell from '@/components/RootShell'
import { siteMetadata } from '@/lib/siteMetadata'

// 한국어 root layout (/). 영어는 app/(en)/layout.tsx — 언어마다 <html lang>이 다르다.
export const metadata: Metadata = siteMetadata('ko')

export default function KoRootLayout({ children }: { children: React.ReactNode }) {
  return <RootShell lang="ko">{children}</RootShell>
}
