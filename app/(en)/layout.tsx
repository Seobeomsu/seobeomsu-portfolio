import type { Metadata } from 'next'
import RootShell from '@/components/RootShell'
import { siteMetadata } from '@/lib/siteMetadata'

// English root layout (/en/). Separate from app/(ko)/layout.tsx so the static HTML gets <html lang="en">.
export const metadata: Metadata = siteMetadata('en')

export default function EnRootLayout({ children }: { children: React.ReactNode }) {
  return <RootShell lang="en">{children}</RootShell>
}
