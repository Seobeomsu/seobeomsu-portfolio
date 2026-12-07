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
import { experiences } from '@/data/experience'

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

  it('시안 B(?proto=space)와 상관없이 정적 HTML에는 2D 히어로·타임라인이 그대로 있다', () => {
    expect(html).toMatch(/<h1[^>]*>[\s\S]*문제를 정의하고/)
    for (const e of experiences) expect(html).toContain(e.title)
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
