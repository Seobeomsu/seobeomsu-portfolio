'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { LOCALES, LOCALE_HOME } from '@/lib/content'
import { useContent } from '@/lib/locale'
import { enEnabled } from '@/lib/site'
import ThemeToggle from '@/components/ThemeToggle'

export default function Nav() {
  const [scrolled, setScrolled] = useState(false)
  const { locale, ui } = useContent()
  // 영어판 비공개 빌드(기본)에서는 한국어 페이지에 언어 전환을 두지 않는다 — /en/ 으로 가는 링크가 없게
  const showLanguageSwitch = locale !== 'ko' || enEnabled()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 px-6 sm:px-10 lg:px-20 py-3.5 flex items-center justify-between transition-all duration-300 ${
        scrolled ? 'bg-ink/85 backdrop-blur-md border-b border-line-2' : 'border-b border-transparent'
      }`}
    >
      <a href="#hero" className="font-mono text-[15px] font-semibold text-fg tracking-tight">
        seobeomsu<span className="text-signal">_</span>
      </a>

      <ul className="hidden md:flex items-center gap-6 font-mono text-[12.5px]">
        {ui.nav.links.map(({ label, href }, i) => (
          <li key={href}>
            <a href={href} className="group inline-flex items-center gap-1.5 text-fg-dim hover:text-signal transition-colors">
              <span className="text-muted text-[10px] group-hover:text-signal/60">0{i + 1}</span>
              {label}
            </a>
          </li>
        ))}
      </ul>

      <div className="flex items-center gap-3 font-mono text-[12.5px]">
        {/* 테마 고르기: NEXT_PUBLIC_ENABLE_THEME=1 빌드에서만 보인다 */}
        <ThemeToggle />
        {/* 언어 전환: /(한국어) ↔ /en/(영어). root layout이 달라 이동하면 페이지를 새로 불러온다 */}
        {showLanguageSwitch && (
          <div role="group" aria-label={ui.nav.languageLabel} className="flex border border-line-2 rounded-sm overflow-hidden text-[11px]">
            {LOCALES.map((l) => (
              <Link
                key={l}
                href={LOCALE_HOME[l]}
                hrefLang={l}
                lang={l}
                aria-current={l === locale ? 'page' : undefined}
                className={`px-2 py-1 transition-colors ${
                  l === locale ? 'bg-signal/15 text-signal' : 'text-fg-dim hover:text-signal'
                }`}
              >
                {l.toUpperCase()}
              </Link>
            ))}
          </div>
        )}
        <a
          href="https://github.com/Seobeomsu"
          target="_blank"
          rel="noopener noreferrer"
          className="hidden sm:inline text-fg-dim hover:text-signal transition-colors"
        >
          github ↗
        </a>
        {/* 인쇄용 이력서 페이지 (브라우저 인쇄 → PDF로 저장, 한국어 한 벌). Link라야 basePath가 붙는다 */}
        <Link
          href="/resume/"
          hrefLang={locale !== 'ko' ? 'ko' : undefined}
          className="inline-flex items-center gap-1.5 font-medium bg-signal/10 text-signal border border-signal/30 px-3.5 py-2 rounded-sm hover:bg-signal hover:text-ink transition-colors"
        >
          {ui.nav.resume}
          {ui.nav.resumeNote && <span className="sr-only">{ui.nav.resumeNote}</span>}
          <span className="text-[10px]" aria-hidden="true">→</span>
        </Link>
      </div>
    </nav>
  )
}
