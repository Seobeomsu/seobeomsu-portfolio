/**
 * 화질 단계와 3D 지연 로딩:
 * - 3D 회랑 코드는 따로 받는 청크다. 오기 전에는 2D 그리드가 그대로 보인다(이 파일의 첫 테스트 — 청크를 아직 안 받은 상태).
 * - 소프트웨어 렌더러(SwiftShader 등)면 단계가 off → 기존 2D로. 같은 세션에서는 다시 3D를 시도하지 않는다.
 */
import { render, screen, waitFor } from '@testing-library/react'

jest.mock('../../lib/htmlInCanvas', () => {
  const actual = jest.requireActual('../../lib/htmlInCanvas')
  return { ...actual, supportsHtmlInCanvas: () => true }
})

import Projects from '@/components/sections/Projects'
import { projects } from '@/data/projects'
import { __resetQualityTierForTests } from '@/lib/qualityTierClient'

const UNMASKED = 0x9246
let renderer = 'ANGLE (NVIDIA, NVIDIA GeForce RTX 4060)'
function fakeGL() {
  return new Proxy(
    {},
    {
      get: (_, key) => {
        if (key === 'then') return undefined
        if (key === 'getExtension') return (n: string) => (n === 'WEBGL_debug_renderer_info' ? { UNMASKED_RENDERER_WEBGL: UNMASKED } : null)
        if (key === 'getParameter') return (p: number) => (p === UNMASKED ? renderer : 1)
        return () => 1
      },
    },
  ) as unknown as WebGL2RenderingContext
}

beforeAll(() => {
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
    matches: !q.includes('reduce') && !q.includes('light'),
    media: q,
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof window.matchMedia
  const proto = HTMLCanvasElement.prototype as unknown as Record<string, unknown>
  proto.requestPaint = () => {}
  proto.getElementImageDefaultSize = () => ({ width: 1, height: 1 })
  proto.updateElementGeometry = () => {}
  proto.clearElementGeometry = () => {}
  jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(fakeGL as never)
  jest.spyOn(console, 'warn').mockImplementation(() => {})
})

beforeEach(() => {
  __resetQualityTierForTests()
  window.sessionStorage.clear()
  window.localStorage.clear()
})

describe('3D 지연 로딩', () => {
  it('3D 코드가 오기 전에는 2D 그리드, 오면 3D 회랑', async () => {
    renderer = 'ANGLE (NVIDIA, NVIDIA GeForce RTX 4060)'
    const { container } = render(<Projects />)
    // 첫 렌더: 아직 청크가 없으므로 2D 카드 그대로
    expect(container.querySelector('canvas')).toBeNull()
    expect(screen.getByText(projects[0].title)).toBeInTheDocument()
    await waitFor(() => expect(container.querySelector('canvas[content="drawable"]')).not.toBeNull())
  })
})

describe('소프트웨어 렌더러', () => {
  it('SwiftShader면 3D를 끄고 2D, 세션에 off를 남긴다 (다시 시도하지 않음은 QualityTierSession.test)', async () => {
    renderer = 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)'
    const first = render(<Projects />)
    await waitFor(() => expect(first.container.querySelector('canvas')).not.toBeNull())
    // 예산(lib/glPool)이 컨텍스트를 만든 뒤 렌더러를 보고 off → 2D
    await waitFor(() => expect(first.container.querySelector('canvas')).toBeNull())
    projects.forEach((p) => expect(screen.getAllByText(p.title).length).toBeGreaterThan(0))
    expect(window.sessionStorage.getItem('seobeomsu-portfolio:quality-tier')).toBe('off')
  })
})
