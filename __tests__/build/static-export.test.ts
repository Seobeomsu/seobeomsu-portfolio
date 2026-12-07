/**
 * 배포용 정적 HTML(out/index.html, out/en/index.html) 점검.
 * 3D 회랑은 브라우저에서 기능 감지 뒤에만 켜지므로, 정적 HTML에는 언제나 2D 카드 그리드가 들어 있어야 한다.
 * → JS가 안 돌거나 HTML-in-Canvas를 지원하지 않는 브라우저에서도 모든 프로젝트를 읽을 수 있다.
 *
 * out/ 이 없으면(빌드 전) 건너뛴다. CI는 `npm run build` 뒤에 `npm run test:build`로 실행한다.
 * @jest-environment node
 */
import fs from 'node:fs'
import path from 'node:path'
import { allProjects, projects, type Project } from '@/data/projects'
import { allProjectsEn, projectsEn } from '@/data/en/projects'
import { detailRouteIds, projectDetails, publishedDetails } from '@/data/projectDetails'
import { experiences } from '@/data/experience'
import { experiencesEn } from '@/data/en/experience'

const indexHtml = path.join(process.cwd(), 'out', 'index.html')
const enIndexHtml = path.join(process.cwd(), 'out', 'en', 'index.html')
const hasBuild = fs.existsSync(indexHtml)
const d = hasBuild ? describe : describe.skip

const SITE = 'https://seobeomsu.github.io/seobeomsu-portfolio'

/**
 * 영어판 공개 여부 — 빌드와 같은 환경변수로 돌린다(draft와 같은 방식).
 * 기본 빌드는 `npm run test:build`, 영어판 공개 빌드는 `NEXT_PUBLIC_ENABLE_EN=1 npm run test:build`.
 */
const EN_PUBLIC = process.env.NEXT_PUBLIC_ENABLE_EN === '1'

/** HTML 엔티티를 대충 풀어 제목 비교용 텍스트로 만든다 */
function decode(html: string) {
  return html
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
}

const pages: { name: string; file: string; lang: string; h1: string; shown: Project[]; all: Project[]; other: Project[]; timeline: { title: string }[] }[] = [
  { name: 'out/index.html', file: indexHtml, lang: 'ko', h1: '문제를 정의하고', shown: projects, all: allProjects, other: projectsEn, timeline: experiences },
  { name: 'out/en/index.html', file: enIndexHtml, lang: 'en', h1: 'I define problems', shown: projectsEn, all: allProjectsEn, other: projects, timeline: experiencesEn },
]

d.each(pages)('정적 내보내기 ($name)', ({ file, lang, h1, shown, all, other, timeline }) => {
  const html = hasBuild && fs.existsSync(file) ? decode(fs.readFileSync(file, 'utf8')) : ''

  it('파일이 있다', () => {
    expect(fs.existsSync(file)).toBe(true)
  })

  it(`<html lang="${lang}">`, () => {
    expect(html).toMatch(new RegExp(`<html[^>]*\\slang="${lang}"`))
  })

  it('공개 프로젝트 제목이 모두 정적 HTML에 있다 (2D 대체 화면)', () => {
    for (const p of shown) expect(html).toContain(p.title)
  })

  it('다른 언어의 프로젝트 제목은 섞이지 않는다', () => {
    for (const p of other) expect(html).not.toContain(`>${p.title}<`)
  })

  it('정적 HTML에는 3D 캔버스가 없다 (3D는 기능 감지 뒤 브라우저에서만)', () => {
    expect(html).not.toMatch(/<canvas[^>]*content="drawable"/)
  })

  it('시안 B(?proto=space)와 상관없이 정적 HTML에는 2D 히어로·타임라인이 그대로 있다', () => {
    expect(html.slice(html.search(/<h1[\s>]/))).toContain(h1)
    for (const e of timeline) expect(html).toContain(e.title)
  })

  it('draft 프로젝트는 배포 빌드에 들어가지 않는다', () => {
    for (const p of all.filter((x) => x.draft)) expect(html).not.toContain(p.title)
  })

  it('첫 화면 제목(h1)이 정적 HTML에 있다 (JS 없이도·검색엔진에도 보임)', () => {
    expect(html).toMatch(/<h1[\s>]/)
    expect(html).toContain(h1)
  })

  it('GitHub Pages 하위 경로(basePath)로 자산을 불러온다', () => {
    expect(html).toContain('/seobeomsu-portfolio/_next/')
  })

  if (EN_PUBLIC) {
    it('[영어판 공개] hreflang 대체 주소(ko·en·x-default)가 있다', () => {
      expect(html).toMatch(new RegExp(`<link[^>]*rel="alternate"[^>]*hrefLang="ko"[^>]*href="${SITE}/"`, 'i'))
      expect(html).toMatch(new RegExp(`<link[^>]*rel="alternate"[^>]*hrefLang="en"[^>]*href="${SITE}/en/"`, 'i'))
      expect(html).toMatch(new RegExp(`<link[^>]*rel="alternate"[^>]*hrefLang="x-default"[^>]*href="${SITE}/"`, 'i'))
    })

    it('[영어판 공개] 언어 전환 링크가 basePath를 포함한다', () => {
      expect(html).toMatch(/<a[^>]*href="\/seobeomsu-portfolio\/"[^>]*>KO<\/a>/)
      expect(html).toMatch(/<a[^>]*href="\/seobeomsu-portfolio\/en\/"[^>]*>EN<\/a>/)
    })

    it('[영어판 공개] 색인을 막지 않는다', () => {
      expect(html).not.toMatch(/<meta name="robots" content="noindex/)
    })
  } else {
    it('[영어판 비공개] hreflang 대체 주소를 내지 않는다', () => {
      expect(html).not.toMatch(/<link[^>]*rel="alternate"[^>]*hrefLang=/i)
    })

    if (lang === 'ko') {
      it('[영어판 비공개] 한국어 홈에는 언어 전환도 /en/ 링크도 없다', () => {
        expect(html).not.toContain('href="/seobeomsu-portfolio/en/"')
        expect(html).not.toMatch(/>EN<\/a>/)
      })
    } else {
      it('[영어판 비공개] 영어 홈은 noindex이고, 한국어로 돌아가는 링크는 basePath를 포함한다', () => {
        expect(html).toMatch(/<meta name="robots" content="noindex/)
        expect(html).toMatch(/<a[^>]*href="\/seobeomsu-portfolio\/"[^>]*>KO<\/a>/)
      })
    }
  }

  it('화면에 DRAFT 표시가 없다', () => {
    const body = html.slice(html.search(/<body[\s>]/))
    const visible = body.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ')
    expect(visible).not.toMatch(/\bDRAFT\b/)
  })
})

;(EN_PUBLIC ? describe.skip : d)('[영어판 비공개] 한국어 쪽 정적 HTML 어디에도 /en/ 링크가 없다', () => {
  const out = path.join(process.cwd(), 'out')
  /** out/ 아래 .html 중 en/ 밖의 것 */
  function koHtmlFiles(dir = out): string[] {
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
      const p = path.join(dir, e.name)
      if (e.isDirectory()) return p === path.join(out, 'en') || e.name === '_next' ? [] : koHtmlFiles(p)
      return e.name.endsWith('.html') ? [p] : []
    })
  }

  it('홈·이력서·상세·404', () => {
    const files = koHtmlFiles()
    expect(files.length).toBeGreaterThan(2)
    for (const f of files) {
      const file = path.relative(out, f)
      const linked = fs.readFileSync(f, 'utf8').includes('href="/seobeomsu-portfolio/en/"')
      expect({ file, linked }).toEqual({ file, linked: false })
    }
  })
})

d('404 (out/404.html, app/global-not-found.tsx)', () => {
  it('언어별 root layout과 별개로 스타일·lang이 있는 404가 나온다', () => {
    const html = decode(fs.readFileSync(path.join(process.cwd(), 'out', '404.html'), 'utf8'))
    expect(html).toMatch(/<html[^>]*\slang="ko"/)
    expect(html).toContain('/seobeomsu-portfolio/_next/')
    // English 링크는 영어판 공개 빌드에서만
    if (EN_PUBLIC) expect(html).toMatch(/<a[^>]*href="\/seobeomsu-portfolio\/en\/"/)
    else expect(html).not.toContain('/seobeomsu-portfolio/en/')
  })
})

d('SEO · 공유 미리보기 (out/)', () => {
  const out = path.join(process.cwd(), 'out')
  const html = hasBuild ? decode(fs.readFileSync(indexHtml, 'utf8')) : ''
  const resumeHtmlPath = path.join(out, 'resume', 'index.html')
  const SITE = 'https://seobeomsu.github.io/seobeomsu-portfolio/'

  /** <meta property|name="key" content="..."> 의 content */
  function meta(src: string, key: string) {
    const m = src.match(new RegExp(`<meta[^>]*(?:property|name)="${key}"[^>]*content="([^"]*)"`))
    return m?.[1]
  }

  it('canonical은 basePath를 포함한 절대 주소다', () => {
    expect(html).toContain(`<link rel="canonical" href="${SITE}"/>`)
  })

  it('og:image는 basePath가 한 번만 붙은 절대 주소이고 파일이 out/에 있다', () => {
    const og = meta(html, 'og:image')
    expect(og).toMatch(/^https:\/\/seobeomsu\.github\.io\/seobeomsu-portfolio\/opengraph-image\.png/)
    expect(og).not.toContain('seobeomsu-portfolio/seobeomsu-portfolio')
    expect(meta(html, 'og:image:width')).toBe('1200')
    expect(meta(html, 'og:image:height')).toBe('630')
    expect(fs.existsSync(path.join(out, 'opengraph-image.png'))).toBe(true)
  })

  it('twitter 카드는 큰 이미지형이다', () => {
    expect(meta(html, 'twitter:card')).toBe('summary_large_image')
    expect(meta(html, 'twitter:image')).toMatch(/^https:\/\/seobeomsu\.github\.io\/seobeomsu-portfolio\//)
  })

  it('JSON-LD Person이 있다 (sameAs는 GitHub 프로필만)', () => {
    const m = html.match(/<script type="application\/ld\+json">([^<]*)<\/script>/)
    expect(m).not.toBeNull()
    const ld = JSON.parse(m![1])
    expect(ld).toMatchObject({
      '@type': 'Person',
      name: '서범수',
      jobTitle: '백엔드 개발자',
      url: SITE,
      sameAs: ['https://github.com/Seobeomsu'],
    })
  })

  it('영어판(/en/)도 자기 canonical·og·twitter·JSON-LD를 갖는다', () => {
    const en = decode(fs.readFileSync(enIndexHtml, 'utf8'))
    expect(en).toContain(`<link rel="canonical" href="${SITE}en/"/>`)
    expect(meta(en, 'og:url')).toBe(`${SITE}en/`)
    expect(meta(en, 'og:locale')).toBe('en_US')
    expect(meta(en, 'og:image')).toMatch(/^https:\/\/seobeomsu\.github\.io\/seobeomsu-portfolio\/opengraph-image\.png/)
    expect(meta(en, 'twitter:card')).toBe('summary_large_image')
    const m = en.match(/<script type="application\/ld\+json">([^<]*)<\/script>/)
    expect(JSON.parse(m![1])).toMatchObject({ '@type': 'Person', name: 'Beomsu Seo', url: `${SITE}en/` })
    // 이력서는 한국어 한 벌 — 영어판에서도 /resume/ 로 연결
    expect(en).toContain('href="/seobeomsu-portfolio/resume/"')
    expect(en).toContain('Résumé (Korean, print/PDF)')
  })

  it('h1은 하나뿐이다', () => {
    expect(html.match(/<h1[\s>]/g)).toHaveLength(1)
  })

  it('sitemap.xml과 robots.txt가 배포 주소를 가리킨다', () => {
    const sitemap = fs.readFileSync(path.join(out, 'sitemap.xml'), 'utf8')
    expect(sitemap).toContain(`<loc>${SITE}</loc>`)
    // 영어판은 공개 빌드(NEXT_PUBLIC_ENABLE_EN=1)에서만 사이트맵에 들어간다
    if (EN_PUBLIC) expect(sitemap).toContain(`<loc>${SITE}en/</loc>`)
    else expect(sitemap).not.toContain(`${SITE}en/`)
    expect(sitemap).toContain(`<loc>${SITE}resume/</loc>`)
    const robots = fs.readFileSync(path.join(out, 'robots.txt'), 'utf8')
    expect(robots).toContain(`Sitemap: ${SITE}sitemap.xml`)
  })

  it('아이콘이 basePath 아래에 있다', () => {
    expect(html).toMatch(/<link rel="icon" href="\/seobeomsu-portfolio\/favicon\.ico/)
    expect(html).toMatch(/<link rel="apple-touch-icon" href="\/seobeomsu-portfolio\/apple-icon\.png/)
  })

  it('인쇄용 이력서 /resume/ 가 정적 HTML로 있고, 홈에서 basePath 붙은 주소로 연결된다', () => {
    expect(fs.existsSync(resumeHtmlPath)).toBe(true)
    const resume = decode(fs.readFileSync(resumeHtmlPath, 'utf8'))
    expect(resume).toContain(`<link rel="canonical" href="${SITE}resume/"/>`)
    expect(meta(resume, 'og:image')).toBe(`${SITE}opengraph-image.png`)
    expect(meta(resume, 'twitter:card')).toBe('summary_large_image')
    expect(meta(resume, 'twitter:title')).toBe(meta(resume, 'og:title'))
    expect(meta(resume, 'twitter:image')).toBe(`${SITE}opengraph-image.png`)
    expect(resume).toMatch(/<nav[^>]*aria-label="이력서 도구"/)
    expect(resume.match(/<h1[\s>]/g)).toHaveLength(1)
    expect(resume).toContain('PDF로 저장(인쇄)')
    expect(resume).not.toMatch(/<canvas/)
    expect(html).toContain('href="/seobeomsu-portfolio/resume/"')
    expect(html).not.toContain('/resume.pdf')
  })
})

/**
 * 프로젝트 상세 페이지 (out/projects/<id>/index.html).
 * 빌드와 같은 환경변수로 돌린다: 배포 빌드는 `npm run test:build`,
 * 미리보기(draft 포함) 빌드는 `NEXT_PUBLIC_SHOW_DRAFTS=1 npm run test:build`.
 */
d('정적 내보내기 — 프로젝트 상세 (out/projects/<id>/index.html)', () => {
  const pageOf = (id: string) => path.join(process.cwd(), 'out', 'projects', id, 'index.html')
  const read = (id: string) => decode(fs.readFileSync(pageOf(id), 'utf8'))
  const published = new Set(publishedDetails().map((x) => x.id))

  it.each(detailRouteIds())('%s: index.html이 있고 프로젝트 제목이 들어 있다', (id) => {
    expect(fs.existsSync(pageOf(id))).toBe(true)
    const title = allProjects.find((p) => p.id === id)!.title
    expect(read(id)).toContain(title)
  })

  it.each(projectDetails.map((x) => [x.id, x] as const))('%s: 공개된 상세만 내용·그림이 나가고, 아니면 noindex 준비 중 페이지다', (id, detail) => {
    const page = read(id)
    if (published.has(id)) {
      expect(page).toContain(detail.summary)
      const figs = detail.design.filter((s) => s.diagram).length
      expect((page.match(/<svg[^>]*role="img"/g) ?? []).length).toBe(figs)
      // SVG마다 <title>이 있다
      expect((page.match(/<svg[^>]*role="img"[^>]*>\s*<title[^>]*>[^<]+<\/title>/g) ?? []).length).toBe(figs)
      // 맨 위 '한눈에' 세 줄
      expect(page).toContain('한눈에')
      expect(page).toContain(detail.glance.what)
      // 확인 필요 표시는 초안에서만
      if (!detail.draft) expect(page).not.toContain('TODO(확인 필요)')
    } else {
      expect(page).not.toContain(detail.summary)
      expect(page).not.toContain(detail.glance.what)
      expect(page).not.toContain('TODO(확인 필요)')
      expect(page).toContain('준비하고 있습니다')
      expect(page).toMatch(/<meta name="robots" content="noindex/)
    }
  })

  it('홈의 "자세히 보기" 링크는 공개된 상세에만 붙는다', () => {
    for (const id of detailRouteIds()) {
      const href = `/seobeomsu-portfolio/projects/${id}/`
      if (published.has(id)) expect(html).toContain(`href="${href}"`)
      else expect(html).not.toContain(`href="${href}"`)
    }
  })

  const html = hasBuild ? decode(fs.readFileSync(indexHtml, 'utf8')) : ''
})
