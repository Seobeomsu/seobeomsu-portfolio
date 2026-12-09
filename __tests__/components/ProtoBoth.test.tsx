/**
 * ?proto=both — 시안 B 히어로·타임라인 + 시안 A 살아 있는 카드.
 * - 넓은 화면·지원 브라우저: 3D 캔버스가 셋 생기지만 WebGL 컨텍스트는 둘만(페이지 예산).
 * - 휴대폰 폭(<768): 모두 2D, 프로젝트 2D 그리드 카드 안에서 맛보기가 열린다.
 */
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'

jest.mock('../../lib/htmlInCanvas', () => {
  const actual = jest.requireActual('../../lib/htmlInCanvas')
  return { ...actual, supportsHtmlInCanvas: () => true }
})
jest.mock('@vercel/analytics', () => ({ track: jest.fn() }))

import Hero from '@/components/sections/Hero'
import Projects from '@/components/sections/Projects'
import Experience from '@/components/sections/Experience'
import { projects } from '@/data/projects'
import { LIVE_DEMOS } from '@/lib/liveProto'
import { liveGlLabels } from '@/lib/glPool'

function fakeGL() {
  return new Proxy(
    {},
    {
      get: (_, key) => {
        if (key === 'then') return undefined
        if (key === 'getExtension') return () => null
        return () => 1
      },
    },
  ) as unknown as WebGL2RenderingContext
}

let wide = true
let getContext: jest.SpyInstance
beforeAll(() => {
  window.history.replaceState({}, '', '/?proto=both')
  class IO {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return []
    }
  }
  class RO {
    observe() {}
    disconnect() {}
  }
  Object.assign(globalThis, { IntersectionObserver: IO, ResizeObserver: RO })
  window.matchMedia = ((q: string) => ({
    matches: q.includes('reduce') ? false : q.includes('min-width') ? wide : false,
    media: q,
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof window.matchMedia
  const proto = HTMLCanvasElement.prototype as unknown as Record<string, unknown>
  proto.requestPaint = () => {}
  proto.getElementImageDefaultSize = () => ({ width: 1, height: 1 })
  proto.updateElementGeometry = () => {}
  proto.clearElementGeometry = () => {}
  getContext = jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(fakeGL)
  jest.spyOn(console, 'warn').mockImplementation(() => {})
})

afterAll(() => window.history.replaceState({}, '', '/'))

function Page() {
  return (
    <>
      <Hero />
      <Projects />
      <Experience />
    </>
  )
}

describe('?proto=both, 넓은 화면', () => {
  beforeEach(() => {
    wide = true
    getContext.mockClear()
  })

  it('히어로·회랑·타임라인 캔버스 셋, 그러나 WebGL 컨텍스트는 둘만 (열 때 만들었다 놓는 일 없음)', async () => {
    const { container, unmount } = render(<Page />)
    // 3D 코드는 따로 받는 청크라 잠깐 뒤에 캔버스가 생긴다
    await waitFor(() => expect(container.querySelectorAll('canvas[content="drawable"]')).toHaveLength(3))
    // 보임 정보가 오기 전(이 jsdom IO는 알리지 않음 → 잠깐 기다린 뒤 등록 순서대로)에는 아무것도 만들지 않는다
    expect(getContext).not.toHaveBeenCalled()
    await waitFor(() => expect(getContext).toHaveBeenCalledTimes(2))
    await new Promise((r) => setTimeout(r, 400))
    expect(getContext).toHaveBeenCalledTimes(2)
    expect(liveGlLabels()).toEqual(['hero', 'gallery'])
    // 회랑 카드에는 맛보기 단추가 있다(시안 A)
    const byeoldori = projects.find((p) => p.id === 'byeoldori')!
    expect(screen.getByRole('button', { name: `${byeoldori.title} 미리 해보기` })).toBeInTheDocument()
    unmount()
    expect(liveGlLabels()).toEqual([])
  })

  it('첫 그림 전에는 3D 위를 배경색 막으로 덮는다(2D → 3D 바뀔 때 빈 화면 번쩍임 방지)', () => {
    const { container } = render(<Hero />)
    const veil = container.querySelector('[data-space-veil]') as HTMLElement
    expect(veil).not.toBeNull()
    expect(veil.style.opacity).toBe('1')
    expect(veil.getAttribute('aria-hidden')).toBe('true')
  })
})

describe('?proto=both, 휴대폰 폭(<768)', () => {
  beforeEach(() => {
    wide = false
    getContext.mockClear()
  })

  it('3D 없이 2D 히어로·그리드·타임라인, 그리드 카드 안에서 맛보기가 열린다', () => {
    const { container } = render(<Page />)
    expect(container.querySelector('canvas')).toBeNull()
    expect(getContext).not.toHaveBeenCalled()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('문제를 정의하고')

    const buttons = screen.getAllByRole('button', { name: /미리 해보기$|구조 보기$|비교해 보기$/ })
    expect(buttons).toHaveLength(Object.keys(LIVE_DEMOS).filter((id) => projects.some((p) => p.id === id)).length)

    const janggi = projects.find((p) => p.id === 'augment-janggi')!
    fireEvent.click(screen.getByRole('button', { name: `${janggi.title} 미리 해보기` }))
    const demo = screen.getByRole('group', { name: `${janggi.title} 미리 해보기` })
    expect(within(demo).getByRole('button', { name: '초 차 (위에서 10째 줄 왼쪽에서 1째 칸)' })).toBeInTheDocument()
    // 2D에서는 바뀔 때 짧은 CSS 애니메이션(움직임 줄이기면 CSS가 끈다)
    expect(demo.className).toContain('demo-swap')
    expect(screen.queryByRole('dialog')).toBeNull()

    const byeoldori = projects.find((p) => p.id === 'byeoldori')!
    fireEvent.click(screen.getByRole('button', { name: `${byeoldori.title} 미리 해보기` }))
    const star = screen.getByRole('group', { name: `${byeoldori.title} 미리 해보기` })
    // 기본은 끌기 별지도(fix/starmap-freeze 이후) — 조작은 바깥 div(role=application), svg는 aria-hidden 그림
    const map = within(star).getByRole('application')
    expect(map.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
  })
})
