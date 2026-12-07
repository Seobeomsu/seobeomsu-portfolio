import { render } from '@testing-library/react'
import { diagrams } from '@/components/project-diagrams'
import { MIN_FONT, W } from '@/components/project-diagrams/primitives'
import { projectDetails } from '@/data/projectDetails'

/**
 * 글자 폭 어림 (em 단위). jsdom에는 레이아웃이 없어 실제 폭을 못 재므로, 넉넉하게 어림해서
 * 360px 화면에서 상자·그림 밖으로 넘치는 글자를 잡는다. 한글·화살표는 1em, 영문 대문자·숫자 0.62em,
 * 소문자 0.55em, 공백 0.28em, 그 밖의 기호 0.6em.
 */
function estimateWidth(text: string, fontSize: number, bold = false): number {
  let em = 0
  for (const ch of text) {
    if (/[ᄀ-ᇿ㄰-㆏가-힣　-〿一-鿿←-⇿]/.test(ch)) em += 1
    else if (ch === ' ') em += 0.28
    else if (/[A-Z0-9]/.test(ch)) em += 0.62
    else if (/[a-z]/.test(ch)) em += 0.55
    else em += 0.6
  }
  return em * fontSize * (bold ? 1.04 : 1)
}

/** <text>가 차지하는 가로 범위 [왼쪽, 오른쪽] */
function extent(t: Element): [number, number] {
  const x = Number(t.getAttribute('x'))
  const w = estimateWidth(t.textContent ?? '', Number(t.getAttribute('font-size')), Number(t.getAttribute('font-weight')) >= 600)
  const anchor = t.getAttribute('text-anchor') ?? 'start'
  if (anchor === 'middle') return [x - w / 2, x + w / 2]
  if (anchor === 'end') return [x - w, x]
  return [x, x + w]
}

/** 같은 <g> 안에 있는 상자 rect (Box·Group). 없으면 상자 밖 글자(화살표 이름·주석) */
const ownRect = (t: Element) => Array.from(t.parentElement?.children ?? []).find((c) => c.tagName.toLowerCase() === 'rect')

describe('프로젝트 설계도 SVG', () => {
  const entries = Object.entries(diagrams)

  it.each(entries)('%s: <title>·<desc>가 있고 role="img"로 이름이 붙는다', (_id, Figure) => {
    const { container } = render(<Figure />)
    const svg = container.querySelector('svg')!
    expect(svg).toHaveAttribute('role', 'img')
    const title = svg.querySelector(':scope > title')
    const desc = svg.querySelector(':scope > desc')
    expect(title?.textContent?.trim()).toBeTruthy()
    expect(desc?.textContent?.trim()).toBeTruthy()
    const labelledby = svg.getAttribute('aria-labelledby')!.split(' ')
    expect(labelledby).toEqual([title!.id, desc!.id])
  })

  it.each(entries)('%s: 색은 테마 토큰(currentColor·CSS 변수)만 쓴다', (_id, Figure) => {
    const { container } = render(<Figure />)
    const colors = Array.from(container.querySelectorAll('svg *')).flatMap((el) =>
      ['fill', 'stroke'].map((a) => el.getAttribute(a)).filter((v): v is string => !!v),
    )
    for (const c of colors) expect(c).toMatch(/^(none|currentColor|var\(--color-[a-z0-9-]+\))$/)
  })

  it.each(entries)('%s: 휴대폰 폭에 맞춘 세로형(가로 360 단위)이다', (_id, Figure) => {
    const { container } = render(<Figure />)
    const [, , w] = container.querySelector('svg')!.getAttribute('viewBox')!.split(' ').map(Number)
    expect(w).toBeLessThanOrEqual(360)
  })

  it.each(entries)('%s: 그려지고, <svg> 바로 아래 <title>이 있다', (_id, Figure) => {
    const { container } = render(<Figure />)
    const svg = container.querySelector('figure > svg')
    expect(svg).not.toBeNull()
    expect(svg!.firstElementChild?.tagName.toLowerCase()).toBe('title')
    expect(svg!.querySelectorAll('rect, line, text').length).toBeGreaterThan(0)
  })

  it.each(entries)('%s: 글자는 모두 MIN_FONT(12) 단위 이상이다 (360px 화면에서 12px 이상)', (_id, Figure) => {
    const { container } = render(<Figure />)
    const texts = Array.from(container.querySelectorAll('svg text'))
    expect(texts.length).toBeGreaterThan(0)
    const small = texts
      .filter((t) => !(Number(t.getAttribute('font-size')) >= MIN_FONT))
      .map((t) => `${t.textContent} (${t.getAttribute('font-size')})`)
    expect(small).toEqual([])
    // 그림 이름표(figcaption)도 12px 이상
    expect(container.querySelector('figcaption')!.className).toMatch(/text-\[(1[2-9]|[2-9]\d)px\]/)
  })

  it.each(entries)('%s: 360px 화면에서 그림이 본문 여백까지 차지해 1단위 = 1px이 된다', (_id, Figure) => {
    const { container } = render(<Figure />)
    expect(container.querySelector('figure')!.className).toMatch(/(^|\s)-mx-4(\s|$)/)
  })

  it.each(entries)('%s: 글자가 상자·그림 밖으로 넘치지 않는다 (글자 폭 어림)', (_id, Figure) => {
    const { container } = render(<Figure />)
    const svg = container.querySelector('svg')!
    const [, , vbW] = svg.getAttribute('viewBox')!.split(' ').map(Number)
    const overflow: string[] = []
    for (const t of Array.from(svg.querySelectorAll('text'))) {
      const [l, r] = extent(t)
      const rect = ownRect(t)
      const [minX, maxX] = rect
        ? [Number(rect.getAttribute('x')) + 3, Number(rect.getAttribute('x')) + Number(rect.getAttribute('width')) - 3]
        : [0, vbW]
      if (l < minX - 0.5 || r > maxX + 0.5) overflow.push(`${t.textContent} [${l.toFixed(0)}, ${r.toFixed(0)}] ⊄ [${minX}, ${maxX}]`)
    }
    if (process.env.DIAGRAM_SLACK) {
      // 디버그: DIAGRAM_SLACK=1 npx jest ProjectDiagrams 로 여유가 가장 적은 글자를 본다
      const slack = Array.from(svg.querySelectorAll('text')).map((t) => {
        const [l, r] = extent(t)
        const rect = ownRect(t)
        const [minX, maxX] = rect
          ? [Number(rect.getAttribute('x')) + 3, Number(rect.getAttribute('x')) + Number(rect.getAttribute('width')) - 3]
          : [0, vbW]
        return [Math.min(l - minX, maxX - r), t.textContent] as const
      })
      console.log(_id, slack.sort((a, b) => a[0] - b[0]).slice(0, 3).map(([s, t]) => `${s.toFixed(1)} ${t}`))
    }
    expect(overflow).toEqual([])
  })

  it.each(entries)('%s: 상자 밖 글자(화살표 이름·주석)가 다른 상자를 덮지 않는다 (글자 폭 어림)', (_id, Figure) => {
    const { container } = render(<Figure />)
    const svg = container.querySelector('svg')!
    // 상자 = 바탕을 칠한 rect (묶음 테두리는 fill="none")
    const boxes = Array.from(svg.querySelectorAll('rect')).filter((r) => r.getAttribute('fill') !== 'none')
    const free = Array.from(svg.querySelectorAll('text')).filter((t) => !ownRect(t))
    const hits: string[] = []
    for (const t of free) {
      const [l, r] = extent(t)
      const y = Number(t.getAttribute('y'))
      const half = Number(t.getAttribute('font-size')) * 0.6
      for (const b of boxes) {
        const bx = Number(b.getAttribute('x'))
        const by = Number(b.getAttribute('y'))
        const bw = Number(b.getAttribute('width'))
        const bh = Number(b.getAttribute('height'))
        if (l < bx + bw && r > bx && y - half < by + bh && y + half > by) hits.push(`${t.textContent} ↔ rect@${bx},${by}`)
      }
    }
    expect(hits).toEqual([])
  })

  it('가로 폭 상수는 360이다', () => {
    expect(W).toBe(360)
  })

  it('상세 문안이 가리키는 그림이 모두 있다', () => {
    for (const d of projectDetails)
      for (const s of d.design) if (s.diagram) expect(diagrams[s.diagram]).toBeDefined()
  })

  it('한 페이지 안에서 그림 id(title·marker)가 겹치지 않는다', () => {
    for (const d of projectDetails) {
      const figs = d.design.filter((s) => s.diagram).map((s) => diagrams[s.diagram!])
      const { container, unmount } = render(
        <>
          {figs.map((F, i) => (
            <F key={i} />
          ))}
        </>,
      )
      const ids = Array.from(container.querySelectorAll('[id]')).map((e) => e.id)
      expect(new Set(ids).size).toBe(ids.length)
      unmount()
    }
  })
})
