/**
 * 배포용 정적 HTML(out/index.html) 점검.
 * 3D 회랑은 브라우저에서 기능 감지 뒤에만 켜지므로, 정적 HTML에는 언제나 2D 카드 그리드가 들어 있어야 한다.
 * → JS가 안 돌거나 HTML-in-Canvas를 지원하지 않는 브라우저에서도 모든 프로젝트를 읽을 수 있다.
 *
 * out/ 이 없으면(빌드 전) 건너뛴다. CI는 `npm run build` 뒤에 `npm run test:build`로 실행한다.
 * @jest-environment node
 */
import fs from 'node:fs'
import path from 'node:path'
import { allProjects, projects } from '@/data/projects'

const indexHtml = path.join(process.cwd(), 'out', 'index.html')
const hasBuild = fs.existsSync(indexHtml)
const d = hasBuild ? describe : describe.skip

/** HTML 엔티티를 대충 풀어 제목 비교용 텍스트로 만든다 */
function decode(html: string) {
  return html
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
}

d('정적 내보내기 (out/index.html)', () => {
  const html = hasBuild ? decode(fs.readFileSync(indexHtml, 'utf8')) : ''

  it('공개 프로젝트 제목이 모두 정적 HTML에 있다 (2D 대체 화면)', () => {
    for (const p of projects) expect(html).toContain(p.title)
  })

  it('정적 HTML에는 3D 캔버스가 없다 (3D는 기능 감지 뒤 브라우저에서만)', () => {
    expect(html).not.toMatch(/<canvas[^>]*content="drawable"/)
  })

  it('draft 프로젝트는 배포 빌드에 들어가지 않는다', () => {
    for (const p of allProjects.filter((x) => x.draft)) expect(html).not.toContain(p.title)
  })

  it('첫 화면 제목(h1)이 정적 HTML에 있다 (JS 없이도·검색엔진에도 보임)', () => {
    expect(html).toMatch(/<h1[\s>]/)
    expect(html).toContain('문제를 정의하고')
  })

  it('GitHub Pages 하위 경로(basePath)로 자산을 불러온다', () => {
    expect(html).toContain('/seobeomsu-portfolio/_next/')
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

  it('h1은 하나뿐이다', () => {
    expect(html.match(/<h1[\s>]/g)).toHaveLength(1)
  })

  it('sitemap.xml과 robots.txt가 배포 주소를 가리킨다', () => {
    const sitemap = fs.readFileSync(path.join(out, 'sitemap.xml'), 'utf8')
    expect(sitemap).toContain(`<loc>${SITE}</loc>`)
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
    expect(resume.match(/<h1[\s>]/g)).toHaveLength(1)
    expect(resume).toContain('PDF로 저장(인쇄)')
    expect(resume).not.toMatch(/<canvas/)
    expect(html).toContain('href="/seobeomsu-portfolio/resume/"')
    expect(html).not.toContain('/resume.pdf')
  })
})
