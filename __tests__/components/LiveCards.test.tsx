/**
 * 시안 A — 살아 있는 카드 (?proto=live). jsdom은 HTML-in-Canvas가 없으므로 2D 그리드에서 확인한다.
 */
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import Projects from '@/components/sections/Projects'
import { StarScenarioDemo } from '@/components/ui/LiveDemos'
import { projects } from '@/data/projects'
import { DEMO_TICK_MS } from '@/lib/liveProto'

const byId = (id: string) => projects.find((p) => p.id === id)!

beforeAll(() => {
  class IO {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return []
    }
  }
  Object.assign(globalThis, { IntersectionObserver: IO })
})

afterEach(() => window.history.replaceState({}, '', '/'))

describe('?proto=live 가 없으면', () => {
  it('지금 사이트와 같다 (미리 해보기 단추 없음)', () => {
    render(<Projects />)
    expect(screen.queryByRole('button', { name: /미리 해보기|판 미리 보기/ })).toBeNull()
  })
})

describe('?proto=live 일 때 (2D 그리드)', () => {
  beforeEach(() => window.history.replaceState({}, '', '/?proto=live'))

  it('별토끼·별도리·증강장기 카드에만 단추가 붙는다', () => {
    render(<Projects />)
    expect(screen.getByRole('button', { name: `${byId('byeoltokki').title} 미리 해보기` })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: `${byId('byeoldori').title} 미리 해보기` })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: `${byId('augment-janggi').title} 판 미리 보기` })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: `${byId('raildock').title} 미리 해보기` })).toBeNull()
  })

  it('글자수 세기: 입력하면 바로 센다, 입력창을 눌러도 상세 창이 열리지 않는다, Esc로 돌아온다', () => {
    const p = byId('byeoltokki')
    render(<Projects />)
    const toggle = screen.getByRole('button', { name: `${p.title} 미리 해보기` })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(toggle)
    expect(screen.queryByRole('dialog')).toBeNull()

    const demo = screen.getByRole('group', { name: `${p.title} 미리 해보기` })
    const box = within(demo).getByLabelText('셀 글')
    fireEvent.click(box)
    expect(screen.queryByRole('dialog')).toBeNull()

    fireEvent.change(box, { target: { value: '별 토끼' } })
    const value = (label: string) => within(demo).getByText(label).nextElementSibling?.textContent
    expect(value('글자 수')).toBe('4')
    expect(value('공백 제외')).toBe('3')
    expect(value('바이트(UTF-8)')).toBe('10')

    fireEvent.keyDown(box, { key: 'Escape' })
    expect(screen.queryByRole('group', { name: `${p.title} 미리 해보기` })).toBeNull()
    const back = screen.getByRole('button', { name: `${p.title} 미리 해보기` })
    expect(back).toHaveAttribute('aria-expanded', 'false')
    expect(back).toHaveFocus()
  })

  it('별도리: 다음 단추로 시나리오 단계를 넘긴다', () => {
    const p = byId('byeoldori')
    render(<Projects />)
    fireEvent.click(screen.getByRole('button', { name: `${p.title} 미리 해보기` }))
    const demo = screen.getByRole('group', { name: `${p.title} 미리 해보기` })
    expect(within(demo).getByText('1 / 6')).toBeInTheDocument()
    const next = within(demo).getByRole('button', { name: /다음/ })
    for (let i = 0; i < 10; i++) fireEvent.click(next)
    expect(within(demo).getByText('6 / 6')).toBeInTheDocument()
    expect(next).toHaveAttribute('aria-disabled', 'true')
    expect(within(demo).getByText('북극성! 북쪽 하늘의 길잡이예요.')).toBeInTheDocument()
    fireEvent.click(within(demo).getByRole('button', { name: '처음으로' }))
    expect(within(demo).getByText('1 / 6')).toBeInTheDocument()
  })
})

describe('별도리 반짝임은 animate일 때만', () => {
  beforeEach(() => jest.useFakeTimers())
  afterEach(() => jest.useRealTimers())

  const opacities = (c: HTMLElement) => Array.from(c.querySelectorAll('svg > circle')).map((el) => el.getAttribute('opacity'))

  it('animate=false면 시간이 가도 그림이 바뀌지 않는다', () => {
    const { container } = render(<StarScenarioDemo animate={false} />)
    const before = opacities(container)
    act(() => jest.advanceTimersByTime(DEMO_TICK_MS * 20))
    expect(opacities(container)).toEqual(before)
  })

  it('animate=true면 바뀌고, false로 바꾸면 멈춘다', () => {
    const { container, rerender } = render(<StarScenarioDemo animate />)
    const before = opacities(container)
    act(() => jest.advanceTimersByTime(DEMO_TICK_MS * 20))
    expect(opacities(container)).not.toEqual(before)
    rerender(<StarScenarioDemo animate={false} />)
    const stopped = opacities(container)
    act(() => jest.advanceTimersByTime(DEMO_TICK_MS * 20))
    expect(opacities(container)).toEqual(stopped)
  })
})
