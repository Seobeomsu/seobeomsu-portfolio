/**
 * 이력서 인쇄 규칙 (app/(ko)/resume/resume.css).
 * jsdom은 인쇄 미리보기·쪽 나눔을 못 하므로, 여기서는 CSS를 읽어 인쇄 규칙이 있는지만 본다.
 * 실제 쪽수(A4 두 쪽 이내)는 docs/resume-print-check.md의 순서대로 크롬 인쇄 미리보기에서 확인한다.
 * CSS 파서 패키지를 새로 들이지 않으려고 중괄호 짝만 맞추는 작은 파서를 쓴다(이 파일 정도의 CSS면 충분하다).
 */
import fs from 'node:fs'
import path from 'node:path'
import { render } from '@testing-library/react'
import ResumePage from '@/app/(ko)/resume/page'
import { shortUrl } from '@/lib/resume'

const css = fs
  .readFileSync(path.join(process.cwd(), 'app', '(ko)', 'resume', 'resume.css'), 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '')

/** 최상위에서 `prelude { … }`를 찾아 [prelude, 안쪽] 목록으로 */
function topLevelBlocks(src: string): [string, string][] {
  const out: [string, string][] = []
  let depth = 0
  let start = 0
  let open = -1
  for (let i = 0; i < src.length; i++) {
    const ch = src[i]
    if (ch === '{') {
      if (depth === 0) open = i
      depth++
    } else if (ch === '}') {
      depth--
      if (depth === 0) {
        out.push([src.slice(start, open).trim(), src.slice(open + 1, i)])
        start = i + 1
      }
    }
  }
  return out
}

type Rule = { selectors: string[]; decls: Record<string, string> }

function rulesOf(block: string): Rule[] {
  return topLevelBlocks(block).map(([prelude, body]) => ({
    selectors: prelude.split(',').map((s) => s.trim().replace(/\s+/g, ' ')),
    decls: Object.fromEntries(
      body
        .split(';')
        .map((d) => d.trim())
        .filter(Boolean)
        .map((d) => {
          const i = d.indexOf(':')
          return [d.slice(0, i).trim(), d.slice(i + 1).trim()]
        }),
    ),
  }))
}

const top = topLevelBlocks(css)
const pageRules = top.filter(([p]) => p === '@page').map(([, b]) => rulesOf(`x{${b}}`)[0].decls)
const printBlock = top.filter(([p]) => /^@media\s+print$/.test(p)).map(([, b]) => b).join('\n')
const printRules = rulesOf(printBlock)

/** 인쇄 블록에서 selector를 포함한 규칙들의 선언을 합친다 */
function printDecls(selector: string): Record<string, string> {
  return Object.assign({}, ...printRules.filter((r) => r.selectors.includes(selector)).map((r) => r.decls))
}

const BLACK = /^#000(000)?$/i
const WHITE = /^#fff(fff)?$/i

describe('이력서 인쇄 CSS (resume.css)', () => {
  it('@page: A4, 여백이 mm로 정해져 있다', () => {
    expect(pageRules).toHaveLength(1)
    const page = pageRules[0]
    expect(page.size).toBe('A4')
    expect(page.margin).toMatch(/^\d+(\.\d+)?mm(\s+\d+(\.\d+)?mm){0,3}$/)
    // 두 쪽에 맞추려면 여백이 너무 크면 안 된다
    for (const m of page.margin.split(/\s+/)) expect(parseFloat(m)).toBeLessThanOrEqual(20)
  })

  it('@media print 블록이 있다', () => {
    expect(printRules.length).toBeGreaterThan(0)
  })

  it('인쇄 때 도구 막대(돌아가기·인쇄 버튼)를 숨긴다', () => {
    expect(printDecls('.resume-toolbar').display).toMatch(/^none/)
  })

  it.each(['.r-header', '.r-strengths li', '.r-timeline li', '.r-skills > div', '.r-project'])(
    '인쇄 때 항목 %s 가 쪽 사이에서 잘리지 않는다 (break-inside: avoid)',
    (sel) => {
      expect(printDecls(sel)['break-inside']).toBe('avoid')
    },
  )

  it('인쇄 때 절 제목 바로 뒤에서 쪽이 넘어가지 않는다', () => {
    expect(printDecls('.r-section h2')['break-after']).toBe('avoid')
  })

  it('인쇄 때 바깥 링크는 글자 뒤에 주소를 적는다 (글자가 이미 주소인 .r-url은 빼고)', () => {
    const rule = printRules.find((r) => r.selectors.some((s) => /a\[href\^=['"]http['"]\]/.test(s) && s.endsWith('::after')))
    expect(rule).toBeDefined()
    expect(rule!.selectors.join(' ')).toContain(':not(.r-url)')
    expect(rule!.decls.content).toMatch(/attr\(href\)/)
  })

  it('인쇄는 흰 바탕에 검은 글자다 (강조색도 검정)', () => {
    const shell = printDecls('.resume-shell')
    for (const v of ['--r-ink', '--r-dim', '--r-accent', '--r-accent-dark', '--r-amber']) expect(shell[v]).toMatch(BLACK)
    expect(shell.color).toMatch(BLACK)
    expect(shell.background).toMatch(WHITE)
    const paper = printDecls('.resume')
    expect(paper.color).toMatch(BLACK)
    expect(paper.background).toMatch(WHITE)
    expect(paper['box-shadow']).toBe('none')
    expect(printDecls('body:has(.resume-shell)').background).toMatch(WHITE)
  })
})

describe('이력서 링크와 인쇄 주소', () => {
  it('바깥 링크 중 글자가 주소와 같은 것만 .r-url이다 (인쇄 때 주소를 두 번 적지 않게)', () => {
    const { container } = render(<ResumePage />)
    const external = Array.from(container.querySelectorAll<HTMLAnchorElement>('a[href^="http"]'))
    expect(external.length).toBeGreaterThan(0)
    for (const a of external) {
      const href = a.getAttribute('href')!
      const sameAsUrl = a.textContent?.trim() === shortUrl(href)
      expect({ href, rUrl: a.classList.contains('r-url') }).toEqual({ href, rUrl: sameAsUrl })
    }
  })
})
