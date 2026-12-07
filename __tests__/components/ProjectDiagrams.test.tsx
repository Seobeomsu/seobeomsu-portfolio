import { render } from '@testing-library/react'
import { diagrams } from '@/components/project-diagrams'
import { projectDetails } from '@/data/projectDetails'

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
