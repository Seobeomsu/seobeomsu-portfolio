import {
  __resetQualityTierForTests,
  currentTier,
  noteRenderer,
  reportSlow,
  subscribeTier,
} from '@/lib/qualityTierClient'
import { STEP_COOLDOWN_MS } from '@/lib/qualityTier'

const SESSION_KEY = 'seobeomsu-portfolio:quality-tier'

function fakeGl(renderer: string | null, withExt = true) {
  const ext = { UNMASKED_RENDERER_WEBGL: 0x9246 }
  return {
    getExtension: (name: string) => (withExt && name === 'WEBGL_debug_renderer_info' ? ext : null),
    getParameter: (p: number) => (p === ext.UNMASKED_RENDERER_WEBGL ? renderer : 'WebKit WebGL'),
  } as unknown as WebGL2RenderingContext
}

function setNavigator(cores: number, memoryGb?: number) {
  Object.defineProperty(navigator, 'hardwareConcurrency', { configurable: true, value: cores })
  Object.defineProperty(navigator, 'deviceMemory', { configurable: true, value: memoryGb })
}

let now = 10_000
beforeEach(() => {
  __resetQualityTierForTests()
  setNavigator(8, 8)
  Object.defineProperty(window, 'devicePixelRatio', { configurable: true, value: 1 })
  now += 100_000
  jest.spyOn(performance, 'now').mockImplementation(() => now)
})
afterEach(() => jest.restoreAllMocks())

describe('페이지 화질 단계', () => {
  it('넉넉한 기기는 high, 코어 2개는 low', () => {
    expect(currentTier()).toBe('high')
    __resetQualityTierForTests()
    setNavigator(2)
    expect(currentTier()).toBe('low')
  })

  it('SwiftShader 렌더러면 off, 알림을 받는다', () => {
    const cb = jest.fn()
    subscribeTier(cb)
    noteRenderer(fakeGl('ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)'))
    expect(currentTier()).toBe('off')
    expect(cb).toHaveBeenCalledTimes(1)
  })

  it('확장이 없거나 렌더러가 진짜 GPU면 그대로', () => {
    noteRenderer(fakeGl('llvmpipe', false))
    expect(currentTier()).toBe('high')
    noteRenderer(fakeGl('ANGLE (NVIDIA, NVIDIA GeForce RTX 4060)'))
    expect(currentTier()).toBe('high')
  })

  it('느림 알림: 한 단계씩, 겹친 알림은 쿨다운으로 무시, 세션에 남는다', () => {
    reportSlow('gallery', 30)
    reportSlow('hero', 31) // 같은 순간 다른 캔버스
    expect(currentTier()).toBe('medium')
    expect(window.sessionStorage.getItem(SESSION_KEY)).toBe('medium')
    now += STEP_COOLDOWN_MS
    reportSlow('gallery', 30)
    expect(currentTier()).toBe('low')
  })

  it('새로 고침해도(같은 세션) 내려간 단계보다 높게 시작하지 않는다', () => {
    // 앞 페이지에서 low까지 내려갔다 (모듈 상태는 새 페이지처럼 비어 있음)
    window.sessionStorage.setItem(SESSION_KEY, 'low')
    expect(currentTier()).toBe('low')
  })

  it('sessionStorage가 막혀 있어도 던지지 않는다', () => {
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(currentTier()).toBe('high')
    expect(() => reportSlow('gallery', 40)).not.toThrow()
    expect(currentTier()).toBe('medium')
  })
})
