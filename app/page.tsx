import { Suspense } from 'react'
import Nav from '@/components/Nav'
import Hero from '@/components/sections/Hero'
import About from '@/components/sections/About'
import Skills from '@/components/sections/Skills'
import Projects from '@/components/sections/Projects'
import Experience from '@/components/sections/Experience'
import Contact from '@/components/sections/Contact'
import { GITHUB_URL, JOB_TITLE, PERSON_NAME, SITE_URL } from '@/lib/site'

/** 검색엔진용 구조화 데이터 (schema.org Person). 사이트에 이미 공개된 정보만 넣는다. */
const personJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: PERSON_NAME,
  jobTitle: JOB_TITLE,
  url: SITE_URL,
  sameAs: [GITHUB_URL],
}

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        // '<'를 이스케이프해 문자열 안의 </script>로 태그가 끊기지 않게 한다 (Next JSON-LD 가이드)
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd).replace(/</g, '\\u003c') }}
      />
      <Nav />
      <main>
        <Suspense fallback={null}>
          <Hero />
        </Suspense>
        <About />
        <Skills />
        <Projects />
        <Experience />
        <Contact />
      </main>
      <footer className="border-t border-line-2 bg-ink px-6 sm:px-10 lg:px-20 py-7 flex flex-col sm:flex-row gap-2 justify-between items-center font-mono text-[11px] text-muted">
        <span>© 2026 <span className="text-fg-dim">서범수</span> · all systems operational</span>
        <span className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 bg-signal/70 rounded-full" />
          built with Next.js · deployed on GitHub Pages
        </span>
      </footer>
    </>
  )
}
