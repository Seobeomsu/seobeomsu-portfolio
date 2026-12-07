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
import { detailRouteIds, projectDetails, publishedDetails } from '@/data/projectDetails'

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
    } else {
      expect(page).not.toContain(detail.summary)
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
