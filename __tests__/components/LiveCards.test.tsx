/**
 * 시안 A — 살아 있는 카드 (?proto=live). jsdom은 HTML-in-Canvas가 없으므로 2D 그리드·상세 창·맛보기 단독으로 확인한다.
 */
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import Projects from '@/components/sections/Projects'
import { FarmDemo, StarMapDemo } from '@/components/ui/LiveDemos'
import { projects } from '@/data/projects'
import { DEMO_TICK_MS, FARM_TICK_MS, LIVE_DEMOS } from '@/lib/liveProto'
import { LocaleProvider } from '@/lib/locale'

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

const openDemo = (id: string, label = '미리 해보기') => {
  const p = byId(id)
  fireEvent.click(screen.getByRole('button', { name: `${p.title} ${label}` }))
  return screen.getByRole('group', { name: `${p.title} ${label}` })
}

describe('?proto=live 가 없으면 (빌드 기본 gallery)', () => {
  it('지금 사이트와 같다 (맛보기 단추 없음)', () => {
    render(<Projects />)
    expect(screen.queryByRole('button', { name: /미리 해보기|구조 보기|비교해 보기/ })).toBeNull()
  })
})

describe('영어판(/en/)', () => {
  it('맛보기 글이 한국어뿐이라 ?proto=live 여도 맛보기 단추 없이 보통 카드', () => {
    window.history.replaceState({}, '', '/en/?proto=live')
    render(
      <LocaleProvider locale="en">
        <Projects />
      </LocaleProvider>,
    )
    expect(screen.queryByRole('button', { name: /미리 해보기|구조 보기|비교해 보기|카드로/ })).toBeNull()
    expect(screen.getAllByRole('button', { name: /Details$|details/i }).length).toBeGreaterThan(0)
  })
})

describe('?proto=live 일 때 (2D 그리드)', () => {
  beforeEach(() => window.history.replaceState({}, '', '/?proto=live'))

  it('행운토끼·바이엇을 뺀 여섯 카드에 단추가 하나씩', () => {
    render(<Projects />)
    const buttons = screen.getAllByRole('button', { name: /미리 해보기$|구조 보기$|비교해 보기$/ })
    expect(buttons).toHaveLength(Object.keys(LIVE_DEMOS).filter((id) => projects.some((p) => p.id === id)).length)
    expect(screen.getByRole('button', { name: `${byId('raildock').title} 구조 보기` })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: `${byId('club-homepage').title} 비교해 보기` })).toBeInTheDocument()
    for (const id of ['lucky-rabbit', 'byaht']) {
      const p = projects.find((q) => q.id === id)
      if (p) expect(screen.queryByRole('button', { name: new RegExp(`^${p.title.replace(/[()]/g, '.')} (미리|구조|비교)`) })).toBeNull()
    }
  })

  it('별토끼 글자수 세기: 입력하면 바로 센다, 입력창을 눌러도 상세 창이 열리지 않는다, Esc로 돌아온다', () => {
    const p = byId('byeoltokki')
    render(<Projects />)
    const demo = openDemo('byeoltokki')
    expect(screen.queryByRole('dialog')).toBeNull()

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

  it('별토끼 더치페이: 탭을 ← →로 바꾸고, 총액·인원·단위로 1인당 금액을 낸다', () => {
    render(<Projects />)
    const demo = openDemo('byeoltokki')
    const countTab = within(demo).getByRole('tab', { name: '글자수 세기' })
    expect(countTab).toHaveAttribute('aria-selected', 'true')
    fireEvent.keyDown(countTab, { key: 'ArrowRight' })
    const dutchTab = within(demo).getByRole('tab', { name: '더치페이' })
    expect(dutchTab).toHaveAttribute('aria-selected', 'true')
    expect(dutchTab).toHaveFocus()

    const value = (label: string) => within(demo).getByText(label).nextElementSibling?.textContent
    // 기본: 50,000원 / 3명 / 100원 단위
    expect(value('1인당')).toBe('16,700원')
    expect(value('남는 돈')).toBe('100원')
    fireEvent.change(within(demo).getByLabelText('총액(원)'), { target: { value: '10,000' } })
    fireEvent.change(within(demo).getByLabelText('올림 단위'), { target: { value: '1' } })
    expect(value('1인당')).toBe('3,334원')
    fireEvent.click(within(demo).getByRole('button', { name: '인원 늘리기' }))
    expect(value('1인당')).toBe('2,500원')
    expect(value('남는 돈')).toBe('0원')
    fireEvent.change(within(demo).getByLabelText('총액(원)'), { target: { value: 'abc' } })
    expect(within(demo).getByText(/총액을 숫자로/)).toBeInTheDocument()
  })

  it('별도리(?proto=live,steps): 끌기 별지도 대신 단계 도식 — 다음 단추로 시나리오를 넘긴다', () => {
    window.history.replaceState({}, '', '/?proto=live,steps')
    render(<Projects />)
    const demo = openDemo('byeoldori')
    // steps면 별지도(role=application)는 나오지 않는다
    expect(within(demo).queryByRole('application')).toBeNull()
    expect(within(demo).getByRole('img', { name: /북두칠성 도식/ })).toBeInTheDocument()
    expect(within(demo).getByText('1 / 6')).toBeInTheDocument()
    const next = within(demo).getByRole('button', { name: /다음/ })
    for (let i = 0; i < 10; i++) fireEvent.click(next)
    expect(within(demo).getByText('6 / 6')).toBeInTheDocument()
    expect(within(demo).getByText('북극성! 북쪽 하늘의 길잡이예요.')).toBeInTheDocument()
    expect(within(demo).getByText('북극성')).toBeInTheDocument()
    fireEvent.click(within(demo).getByRole('button', { name: '처음으로' }))
    expect(within(demo).getByText('1 / 6')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('별도리(기본 ?proto=live): 끌기 별지도 — 별을 누르면 이름이 보이고, 다음 단추로 단계를 넘긴다', () => {
    const p = byId('byeoldori')
    render(<Projects />)
    const demo = openDemo('byeoldori')
    expect(within(demo).getByRole('application')).toBeInTheDocument()
    expect(within(demo).getByText('1 / 6')).toBeInTheDocument()
    const dubhe = demo.querySelector('[data-star="dubhe"]')!
    fireEvent.click(dubhe)
    expect(within(demo).getByText('고른 별: 두베')).toBeInTheDocument()
    expect(within(dubhe as HTMLElement).getByText('두베')).toBeInTheDocument()

    const next = within(demo).getByRole('button', { name: /다음/ })
    for (let i = 0; i < 10; i++) fireEvent.click(next)
    expect(within(demo).getByText('6 / 6')).toBeInTheDocument()
    expect(next).toHaveAttribute('aria-disabled', 'true')
    expect(within(demo).getByText('북극성! 북쪽 하늘의 길잡이예요.')).toBeInTheDocument()
    fireEvent.click(within(demo).getByRole('button', { name: '처음으로' }))
    expect(within(demo).getByText('1 / 6')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(p).toBeTruthy()
  })

  it('파머 버니: 밭을 눌러 갈고 심고, 시간 넘기기로 자란다', () => {
    render(<Projects />)
    const demo = openDemo('rabbit-farmer')
    const tile = within(demo).getByRole('button', { name: /^밭 4: 빈 땅/ })
    fireEvent.click(tile)
    expect(within(demo).getByRole('button', { name: /^밭 4: 간 땅/ })).toBeInTheDocument()
    fireEvent.click(within(demo).getByRole('button', { name: /^밭 4: 간 땅/ }))
    expect(within(demo).getByRole('button', { name: /^밭 4: 자라는 중 \(1\// })).toBeInTheDocument()
    expect(within(demo).getByText('당근을 심었어요.')).toBeInTheDocument()
    // 처음 밭에 다 자란 당근이 있어, 한 틱 넘기면 일꾼이 하나 거둔다
    fireEvent.click(within(demo).getByRole('button', { name: /시간 넘기기/ }))
    expect(within(demo).getByText(/당근 1/)).toBeInTheDocument()
    expect(within(demo).getByRole('button', { name: /^밭 4: 자라는 중 \(2\// })).toBeInTheDocument()
  })

  it('증강장기: 차를 누르면 갈 수 있는 점이 생기고, 점을 누르면 옮긴다', () => {
    render(<Projects />)
    const demo = openDemo('augment-janggi')
    const cha = within(demo).getByRole('button', { name: '초 차 (위에서 10째 줄 왼쪽에서 1째 칸)' })
    fireEvent.click(cha)
    expect(cha).toHaveAttribute('aria-pressed', 'true')
    expect(within(demo).getByText('초 차: 갈 수 있는 곳 2곳')).toBeInTheDocument()
    const targets = within(demo).getAllByRole('button', { name: /^여기로 옮기기/ })
    expect(targets).toHaveLength(2)
    fireEvent.click(within(demo).getByRole('button', { name: '여기로 옮기기: 위에서 8째 줄 왼쪽에서 1째 칸' }))
    expect(within(demo).getByRole('button', { name: '초 차 (위에서 8째 줄 왼쪽에서 1째 칸)' })).toBeInTheDocument()
    expect(within(demo).queryAllByRole('button', { name: /^여기로 옮기기/ })).toHaveLength(0)
    fireEvent.click(within(demo).getByRole('button', { name: '처음 배치로' }))
    expect(within(demo).getByRole('button', { name: '초 차 (위에서 10째 줄 왼쪽에서 1째 칸)' })).toBeInTheDocument()
    // 포·궁 같은 다른 말은 단추가 아니다
    expect(within(demo).queryByRole('button', { name: /초 포|초 궁/ })).toBeNull()
  })

  it('레일독: 서버 경유 ↔ S3+CloudFront 직접 전달을 바꿔 본다', () => {
    render(<Projects />)
    const demo = openDemo('raildock', '구조 보기')
    expect(within(demo).getByRole('img').getAttribute('aria-label')).toContain('S3 (AI 결과물) → 백엔드 서버 → 사용자')
    fireEvent.click(within(demo).getByRole('button', { name: 'S3 + CloudFront' }))
    expect(within(demo).getByRole('button', { name: 'S3 + CloudFront' })).toHaveAttribute('aria-pressed', 'true')
    expect(within(demo).getByRole('img').getAttribute('aria-label')).toContain('S3 (AI 결과물) → CloudFront → 사용자')
    expect(within(demo).getByText(/약 80% 감소/)).toBeInTheDocument()
  })

  it('동아리: 이름 노출 ↔ 익명을 바꾸면 작성자 칸이 바뀐다', () => {
    render(<Projects />)
    const demo = openDemo('club-homepage', '비교해 보기')
    expect(within(demo).getByText('홍길동')).toBeInTheDocument()
    fireEvent.click(within(demo).getByRole('button', { name: '익명(이름 가림)' }))
    expect(within(demo).queryByText('홍길동')).toBeNull()
    expect(within(demo).getAllByText('익명')).toHaveLength(3)
    expect(within(demo).getByText(/약 3배/)).toBeInTheDocument()
  })

  it('상세 창에도 같은 맛보기가 들어간다', () => {
    render(<Projects />)
    fireEvent.click(screen.getByRole('button', { name: `${byId('raildock').title} 상세 보기` }))
    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByRole('region', { name: `${byId('raildock').title} 구조 보기` })).toBeInTheDocument()
  })
})

describe('키 처리', () => {
  it('별지도는 화살표·Enter를 스스로 쓰고 바깥(회랑)으로 보내지 않는다', () => {
    const outer = jest.fn()
    render(
      <div onKeyDown={outer}>
        <StarMapDemo animate={false} />
      </div>,
    )
    const map = screen.getByRole('application')
    const before = map.querySelector('[data-star="dubhe"] circle:last-of-type')!.getAttribute('cx')
    fireEvent.keyDown(map, { key: 'ArrowLeft' })
    const after = map.querySelector('[data-star="dubhe"] circle:last-of-type')!.getAttribute('cx')
    expect(Number(after)).toBeGreaterThan(Number(before))
    fireEvent.keyDown(map, { key: 'Enter' })
    expect(outer).not.toHaveBeenCalled()
    fireEvent.keyDown(map, { key: 'Escape' })
    expect(outer).toHaveBeenCalledTimes(1)
  })
})

describe('움직임은 animate일 때만', () => {
  beforeEach(() => jest.useFakeTimers())
  afterEach(() => jest.useRealTimers())

  const opacities = (c: HTMLElement) => Array.from(c.querySelectorAll('svg > circle')).map((el) => el.getAttribute('opacity'))

  it('별도리: animate=false면 시간이 가도 그림이 바뀌지 않는다', () => {
    const { container } = render(<StarMapDemo animate={false} />)
    const before = opacities(container)
    expect(before.length).toBeGreaterThan(5)
    act(() => jest.advanceTimersByTime(DEMO_TICK_MS * 20))
    expect(opacities(container)).toEqual(before)
  })

  it('별도리: animate=true면 바뀌고, false로 바꾸면 멈춘다', () => {
    const { container, rerender } = render(<StarMapDemo animate />)
    const before = opacities(container)
    act(() => jest.advanceTimersByTime(DEMO_TICK_MS * 20))
    expect(opacities(container)).not.toEqual(before)
    rerender(<StarMapDemo animate={false} />)
    const stopped = opacities(container)
    act(() => jest.advanceTimersByTime(DEMO_TICK_MS * 20))
    expect(opacities(container)).toEqual(stopped)
  })

  it('파머 버니: animate=false면 밭이 그대로, true면 일꾼이 거두고 다 거두면 시계가 멈춘다', () => {
    const { rerender } = render(<FarmDemo animate={false} />)
    act(() => jest.advanceTimersByTime(FARM_TICK_MS * 10))
    expect(screen.getByText(/당근 0/)).toBeInTheDocument()
    rerender(<FarmDemo animate />)
    act(() => jest.advanceTimersByTime(FARM_TICK_MS * 20))
    expect(screen.getByText(/당근 3/)).toBeInTheDocument()
    // 쉬는 밭: 더 이상 시계가 없다
    expect(jest.getTimerCount()).toBe(0)
  })
})
