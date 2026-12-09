import { Suspense } from 'react'
import Nav from '@/components/Nav'
import Hero from '@/components/sections/Hero'
import About from '@/components/sections/About'
import Skills from '@/components/sections/Skills'
import Projects from '@/components/sections/Projects'
import Experience from '@/components/sections/Experience'
import Contact from '@/components/sections/Contact'
import { CONTENT, type Locale } from '@/lib/content'
import { LocaleProvider } from '@/lib/locale'
import { personJsonLd } from '@/lib/siteMetadata'
import { publishedDetails } from '@/data/projectDetails'

/** 한 페이지 포트폴리오. 한국어(/)와 영어(/en/)가 같은 구성 요소를 쓰고 문구·데이터만 바뀐다. */
export default function HomePage({ locale }: { locale: Locale }) {
  const { ui } = CONTENT[locale]
  return (
    <LocaleProvider locale={locale}>
      <script
        type="application/ld+json"
        // '<'를 이스케이프해 문자열 안의 </script>로 태그가 끊기지 않게 한다 (Next JSON-LD 가이드)
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd(locale)).replace(/</g, '\\u003c') }}
      />
      <Nav />
      <main>
        <Suspense fallback={null}>
          <Hero />
        </Suspense>
        <About />
        <Skills />
        {/* 상세 페이지(/projects/<id>/)는 한국어뿐이라 영어판에는 링크를 달지 않는다 */}
        <Projects detailIds={locale === 'ko' ? publishedDetails().map((d) => d.id) : []} />
        <Experience />
        <Contact />
      </main>
      <footer className="border-t border-line-2 bg-ink px-6 sm:px-10 lg:px-20 py-7 flex flex-col sm:flex-row gap-2 justify-between items-center font-mono text-[11px] text-muted">
        <span>© 2026 <span className="text-fg-dim">{ui.ownerName}</span> · all systems operational</span>
        <span className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 bg-signal/70 rounded-full" />
          built with Next.js · deployed on GitHub Pages
        </span>
      </footer>
    </LocaleProvider>
  )
}
