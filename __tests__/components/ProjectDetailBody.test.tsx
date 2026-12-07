import { render, screen, within } from '@testing-library/react'
import { configureAxe, toHaveNoViolations } from 'jest-axe'
import ProjectDetailBody, { TODO_LABEL } from '@/components/ProjectDetailBody'
import { projectDetails } from '@/data/projectDetails'

expect.extend(toHaveNoViolations)

const axe = configureAxe({ impactLevels: ['serious', 'critical'], rules: { region: { enabled: false } } })

describe('프로젝트 상세 본문 (components/ProjectDetailBody)', () => {
  const entries = projectDetails.map((d) => [d.id, d] as const)

  it.each(entries)('%s: 맨 위에 "한눈에" 세 줄(무엇 / 내 역할 / 결과)이 있다', (_id, d) => {
    const { container } = render(<ProjectDetailBody detail={d} />)
    const box = screen.getByRole('region', { name: '한눈에' })
    // 본문에서 가장 먼저 나온다
    expect(container.firstElementChild).toBe(box)
    const terms = within(box).getAllByRole('term').map((t) => t.textContent)
    expect(terms).toEqual(['무엇', '내 역할', '결과'])
    const defs = within(box).getAllByRole('definition').map((t) => t.textContent)
    expect(defs).toEqual([d.glance.what, d.glance.role, d.glance.result])
  })

  it.each(entries)('%s: 문제 → 해결 → 결과 순서다', (_id, d) => {
    render(<ProjectDetailBody detail={d} />)
    const h2 = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
    expect(h2.slice(0, 4)).toEqual(['한눈에', '문제', '해결', '결과'])
  })

  it.each(entries)('%s: 초안이면 확인 필요 표시가 TODO 칸 수만큼 보인다', (_id, d) => {
    const { container } = render(<ProjectDetailBody detail={d} />)
    const n = (d.glanceTodo?.length ?? 0) + (d.resultsTodo?.length ?? 0) + d.design.reduce((a, s) => a + (s.todo?.length ?? 0), 0)
    expect(d.draft).toBe(true)
    expect(container.querySelectorAll('[data-todo]')).toHaveLength(n)
  })

  it('초안이 아니면(공개 확정 뒤) 확인 필요 표시를 그리지 않는다', () => {
    const d = { ...projectDetails.find((x) => x.id === 'byeoldori')!, draft: false }
    const { container } = render(<ProjectDetailBody detail={d} />)
    expect(container.querySelectorAll('[data-todo]')).toHaveLength(0)
    expect(container.textContent).not.toContain(TODO_LABEL)
  })

  it('별도리·레일독: 확인되지 않은 주장 옆에 TODO(확인 필요)가 붙는다', () => {
    const { container, unmount } = render(<ProjectDetailBody detail={projectDetails.find((x) => x.id === 'byeoldori')!} />)
    const text = container.textContent ?? ''
    for (const claim of ['약 20개 제어 API', '22만', '30~80단계', '10만', '팀 인원']) expect(text).toContain(claim)
    expect(text).toContain(TODO_LABEL)
    unmount()
    const rd = render(<ProjectDetailBody detail={projectDetails.find((x) => x.id === 'raildock')!} />)
    const todos = Array.from(rd.container.querySelectorAll('[data-todo]')).map((e) => e.textContent).join(' ')
    for (const claim of ['80%', '40%', '최우수상']) expect(todos).toContain(claim)
  })

  it.each(entries)('%s: 그림마다 <title>이 있다', (_id, d) => {
    const { container } = render(<ProjectDetailBody detail={d} />)
    const svgs = Array.from(container.querySelectorAll('svg[role="img"]'))
    expect(svgs).toHaveLength(d.design.filter((s) => s.diagram).length)
    for (const svg of svgs) expect(svg.querySelector('title')?.textContent?.trim()).toBeTruthy()
  })

  it.each(entries)('%s: 접근성 (axe, serious·critical)', async (_id, d) => {
    const { container } = render(<ProjectDetailBody detail={d} />)
    expect(await axe(container)).toHaveNoViolations()
  })
})
