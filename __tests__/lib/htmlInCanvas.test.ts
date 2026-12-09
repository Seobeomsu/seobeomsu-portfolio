import { supportsHtmlInCanvas } from '@/lib/htmlInCanvas'

/**
 * jsdom에는 HTML-in-Canvas가 없으므로, 필요한 조각을 하나씩 붙여 가며 감지 결과를 본다.
 * 모든 조각이 있어야만 true, 하나라도 없거나 예외가 나면 false(→ 2D 화면).
 */
type Patch = {
  reflectContent?: boolean
  canvasMethods?: string[]
  webgl2?: boolean
  texElement?: boolean
  throwOnCreate?: boolean
}

const ALL_METHODS = ['requestPaint', 'getElementImageDefaultSize', 'updateElementGeometry', 'clearElementGeometry']

function setup(p: Patch) {
  const proto = HTMLCanvasElement.prototype as unknown as Record<string, unknown>
  const saved: Record<string, PropertyDescriptor | undefined> = {}
  const keys = [...ALL_METHODS, 'content']
  keys.forEach((k) => (saved[k] = Object.getOwnPropertyDescriptor(proto, k)))
  const g = globalThis as unknown as Record<string, unknown>
  const savedGL = g.WebGL2RenderingContext
  const savedCreate = document.createElement

  if (p.reflectContent) {
    Object.defineProperty(proto, 'content', {
      configurable: true,
      get(this: HTMLCanvasElement) {
        return this.getAttribute('content') === 'drawable' ? 'drawable' : 'fallback'
      },
    })
  }
  for (const m of p.canvasMethods ?? []) {
    Object.defineProperty(proto, m, { configurable: true, value: () => undefined })
  }
  if (p.webgl2) {
    function FakeGL() {}
    if (p.texElement) FakeGL.prototype.texElementSubImage2D = () => undefined
    g.WebGL2RenderingContext = FakeGL
  } else {
    delete g.WebGL2RenderingContext
  }
  if (p.throwOnCreate) {
    document.createElement = (() => {
      throw new Error('boom')
    }) as typeof document.createElement
  }

  return () => {
    keys.forEach((k) => {
      if (saved[k]) Object.defineProperty(proto, k, saved[k]!)
      else delete proto[k]
    })
    if (savedGL === undefined) delete g.WebGL2RenderingContext
    else g.WebGL2RenderingContext = savedGL
    document.createElement = savedCreate
  }
}

const full: Patch = { reflectContent: true, canvasMethods: ALL_METHODS, webgl2: true, texElement: true }

describe('supportsHtmlInCanvas', () => {
  let restore: () => void = () => {}
  afterEach(() => restore())

  it('모든 조각이 있으면 true (크롬 157+)', () => {
    restore = setup(full)
    expect(supportsHtmlInCanvas()).toBe(true)
  })

  it('content 속성이 없으면 false (사파리·파이어폭스·구형 크롬)', () => {
    restore = setup({ ...full, reflectContent: false })
    expect(supportsHtmlInCanvas()).toBe(false)
  })

  it.each(ALL_METHODS)('캔버스 메서드 %s가 없으면 false (예전 시험판·부분 구현)', (missing) => {
    restore = setup({ ...full, canvasMethods: ALL_METHODS.filter((m) => m !== missing) })
    expect(supportsHtmlInCanvas()).toBe(false)
  })

  it('WebGL2가 없으면 false', () => {
    restore = setup({ ...full, webgl2: false })
    expect(supportsHtmlInCanvas()).toBe(false)
  })

  it('texElementSubImage2D가 없으면 false (2D만 지원하는 구현)', () => {
    restore = setup({ ...full, texElement: false })
    expect(supportsHtmlInCanvas()).toBe(false)
  })

  it('감지 중 예외가 나도 던지지 않고 false', () => {
    restore = setup({ ...full, throwOnCreate: true })
    expect(() => supportsHtmlInCanvas()).not.toThrow()
    expect(supportsHtmlInCanvas()).toBe(false)
  })
})
