/**
 * 시안 B(?proto=space): 3D 히어로·경력이 진짜 DOM을 캔버스 안에 두고,
 * 실패(WebGL2 없음·컨텍스트 손실)하면 원래 2D로 돌아온다.
 */
import { act, render, screen, waitFor } from '@testing-library/react'

jest.mock('../../lib/htmlInCanvas', () => {
  const actual = jest.requireActual('../../lib/htmlInCanvas')
  return { ...actual, supportsHtmlInCanvas: () => true }
})
jest.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams() }))
jest.mock('@vercel/analytics', () => ({ track: jest.fn() }))

import Hero from '@/components/sections/Hero'
import Experience from '@/components/sections/Experience'
import { experiences } from '@/data/experience'

/** 무엇을 불러도 1을 돌려주는 가짜 WebGL2 (그리기 전 설정까지만 통과시키는 용도) */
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

let getContext: jest.SpyInstance
beforeAll(() => {
  window.history.replaceState({}, '', '/?proto=space')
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
    matches: !q.includes('reduce'),
    media: q,
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof window.matchMedia
  const proto = HTMLCanvasElement.prototype as unknown as Record<string, unknown>
  proto.requestPaint = () => {}
  proto.getElementImageDefaultSize = () => ({ width: 1, height: 1 })
  proto.updateElementGeometry = () => {}
  proto.clearElementGeometry = () => {}
  getContext = jest.spyOn(HTMLCanvasElement.prototype, 'getContext')
  jest.spyOn(console, 'warn').mockImplementation(() => {})
})

afterAll(() => window.history.replaceState({}, '', '/'))

describe('히어로 3D', () => {
  it('3D일 때도 제목·링크는 캔버스 안의 진짜 HTML이다 (키보드·화면 읽기)', async () => {
    getContext.mockClear()
    getContext.mockImplementation(fakeGL)
    const { container } = render(<Hero />)
    // 3D 코드는 따로 받는 청크라(lib: components/lazyComponent) 잠깐 뒤에 캔버스가 생긴다
    const canvas = await waitFor(() => {
      const c = container.querySelector('canvas[content="drawable"]')
      expect(c).not.toBeNull()
      return c
    })
    const h1 = screen.getByRole('heading', { level: 1 })
    expect(canvas!.contains(h1)).toBe(true)
    expect(canvas!.contains(screen.getByRole('link', { name: /프로젝트 보기/ }))).toBe(true)
    expect(canvas!.querySelectorAll(':scope > [drawable]')).toHaveLength(3)
  })

  it('컨텍스트를 잃으면 원래 2D 히어로로 돌아온다', async () => {
    getContext.mockClear()
    getContext.mockImplementation(fakeGL)
    const { container } = render(<Hero />)
    // 예산(lib/glPool)은 보임 정보가 오거나 잠시 기다린 뒤에 컨텍스트를 만든다
    await waitFor(() => expect(getContext).toHaveBeenCalled())
    const canvas = container.querySelector('canvas')!
    act(() => {
      canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true }))
    })
    await waitFor(() => expect(container.querySelector('canvas')).toBeNull())
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('문제를 정의하고')
    expect(container.querySelector('#hero')).toHaveClass('min-h-screen')
  })

  it('WebGL2를 못 열면 처음부터 2D', async () => {
    getContext.mockClear()
    getContext.mockReturnValue(null)
    const { container } = render(<Hero />)
    await waitFor(() => expect(getContext).toHaveBeenCalled())
    await waitFor(() => expect(container.querySelector('canvas')).toBeNull())
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument()
  })
})

describe('경력 3D', () => {
  it('카드가 시간순으로 캔버스 안에 있고, 실패하면 2D 타임라인으로', async () => {
    getContext.mockClear()
    getContext.mockImplementation(fakeGL)
    const { container } = render(<Experience />)
    // 예산(lib/glPool)은 보임 정보가 오거나 잠시 기다린 뒤에 컨텍스트를 만든다
    await waitFor(() => expect(getContext).toHaveBeenCalled())
    const canvas = container.querySelector('canvas')!
    const items = screen.getAllByRole('listitem')
    expect(items).toHaveLength(experiences.length)
    items.forEach((el) => expect(canvas.contains(el)).toBe(true))
    expect(items[0]).toHaveTextContent('2020.03') // 가장 이른 것부터
    act(() => {
      canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true }))
    })
    await waitFor(() => expect(container.querySelector('canvas')).toBeNull())
    experiences.forEach((e) => expect(screen.getByText(e.title)).toBeInTheDocument())
  })
})
