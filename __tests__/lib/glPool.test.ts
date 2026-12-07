/**
 * 페이지 WebGL 예산의 실행부(lib/glPool): 캔버스 셋(히어로·회랑·타임라인)이 있어도 컨텍스트는 둘만,
 * 화면에서 먼 것은 WEBGL_lose_context로 놓고 가까워지면 되살린다. 일부러 놓은 손실은 실패가 아니다.
 */
import { leaseGl, liveGlLabels } from '@/lib/glPool'

type IOCallback = (entries: { isIntersecting: boolean }[]) => void
const observers: { cb: IOCallback; margin: string; target: Element | null }[] = []

beforeAll(() => {
  class IO {
    cb: IOCallback
    margin: string
    constructor(cb: IOCallback, opts?: { rootMargin?: string }) {
      this.cb = cb
      this.margin = opts?.rootMargin ?? '0px'
    }
    observe(el: Element) {
      observers.push({ cb: this.cb, margin: this.margin, target: el })
    }
    disconnect() {
      for (let i = observers.length - 1; i >= 0; i--) if (observers[i].cb === this.cb) observers.splice(i, 1)
    }
    unobserve() {}
    takeRecords() {
      return []
    }
  }
  Object.assign(globalThis, { IntersectionObserver: IO })
})

/** 캔버스의 '보임'과 '가까움'을 바꾼다 */
function setView(canvas: Element, visible: boolean, near: boolean) {
  for (const o of observers.filter((x) => x.target === canvas)) {
    o.cb([{ isIntersecting: o.margin === '0px' ? visible : near }])
  }
}

/** loseContext/restoreContext를 흉내 내는 가짜 컨텍스트 */
function fakeCanvas() {
  const canvas = document.createElement('canvas')
  let lost = false
  const ext = {
    loseContext: jest.fn(() => {
      lost = true
      const ev = new Event('webglcontextlost', { cancelable: true })
      canvas.dispatchEvent(ev)
      ;(ext as { prevented?: boolean }).prevented = ev.defaultPrevented
    }),
    restoreContext: jest.fn(() => {
      lost = false
      canvas.dispatchEvent(new Event('webglcontextrestored'))
    }),
  }
  const gl = {
    texElementSubImage2D() {},
    getExtension: (name: string) => (name === 'WEBGL_lose_context' ? ext : null),
    isContextLost: () => lost,
  } as unknown as WebGL2RenderingContext
  return { canvas, gl, ext }
}

function lease(label: string) {
  const f = fakeCanvas()
  const start = jest.fn(() => jest.fn())
  const onFail = jest.fn()
  const create = jest.fn(() => f.gl)
  const l = leaseGl(f.canvas, { label, create, start, onFail })
  return { ...f, start, onFail, create, l, cleanups: () => start.mock.results.map((r) => r.value as jest.Mock) }
}

describe('glPool', () => {
  afterEach(() => {
    observers.length = 0
  })

  it('셋을 올려도 컨텍스트는 둘만 (세 번째는 만들지도 않는다)', () => {
    const hero = lease('hero')
    const gallery = lease('gallery')
    const timeline = lease('timeline')
    expect(liveGlLabels()).toEqual(['hero', 'gallery'])
    expect(timeline.create).not.toHaveBeenCalled()
    for (const x of [hero, gallery, timeline]) x.l.dispose()
    expect(liveGlLabels()).toEqual([])
  })

  it('스크롤해 내려가면 먼 히어로가 컨텍스트를 놓고(실패 아님), 돌아오면 되살려 다시 세운다', () => {
    const hero = lease('hero')
    const gallery = lease('gallery')
    const timeline = lease('timeline')
    setView(hero.canvas, true, true)

    // 회랑이 보이고 타임라인이 가까워짐, 히어로는 멀어짐
    setView(hero.canvas, false, false)
    setView(gallery.canvas, true, true)
    setView(timeline.canvas, false, true)
    expect(liveGlLabels().sort()).toEqual(['gallery', 'timeline'])
    expect(hero.cleanups()[0]).toHaveBeenCalled() // 텍스처 등 정리
    expect(hero.ext.loseContext).toHaveBeenCalledTimes(1)
    expect((hero.ext as { prevented?: boolean }).prevented).toBe(true) // 되살릴 수 있게
    expect(hero.onFail).not.toHaveBeenCalled()
    expect(timeline.start).toHaveBeenCalledTimes(1)

    // 다시 위로: 히어로가 가까워지고 타임라인은 멀어짐
    setView(timeline.canvas, false, false)
    setView(gallery.canvas, false, true)
    setView(hero.canvas, false, true)
    expect(liveGlLabels().sort()).toEqual(['gallery', 'hero'])
    expect(hero.ext.restoreContext).toHaveBeenCalledTimes(1)
    expect(hero.start).toHaveBeenCalledTimes(2) // 되살린 뒤 다시 세움
    expect(hero.create).toHaveBeenCalledTimes(1) // 새 컨텍스트를 만들지 않음
    expect(timeline.ext.loseContext).toHaveBeenCalledTimes(1)
    expect(liveGlLabels().length).toBeLessThanOrEqual(2)

    for (const x of [hero, gallery, timeline]) x.l.dispose()
  })

  it('WebGL2를 못 열면 onFail', () => {
    const f = fakeCanvas()
    const onFail = jest.fn()
    const l = leaseGl(f.canvas, { label: 'x', create: () => null, start: jest.fn(), onFail })
    expect(onFail).toHaveBeenCalledWith('webgl2 or texElementSubImage2D unavailable')
    l.dispose()
  })

  it('설정 중 예외는 onFail', () => {
    const f = fakeCanvas()
    const onFail = jest.fn()
    const l = leaseGl(f.canvas, {
      label: 'x',
      create: () => f.gl,
      start: () => {
        throw new Error('boom')
      },
      onFail,
    })
    expect(onFail).toHaveBeenCalledWith('Error: boom')
    l.dispose()
  })

  it('되살리기가 오지 않으면 시간이 지나 onFail (→ 그 섹션만 2D)', () => {
    jest.useFakeTimers()
    try {
      const a = lease('a')
      const b = lease('b')
      const c = lease('c')
      // c가 보이고 a는 멀어짐 → a가 놓음
      setView(b.canvas, true, true)
      setView(c.canvas, true, true)
      expect(a.ext.loseContext).toHaveBeenCalled()
      // a의 되살리기가 이벤트를 안 보내게
      a.ext.restoreContext.mockImplementation(() => {})
      setView(c.canvas, false, false)
      setView(a.canvas, true, true)
      expect(a.onFail).not.toHaveBeenCalled()
      jest.advanceTimersByTime(3000)
      expect(a.onFail).toHaveBeenCalledWith('webgl context restore timeout')
      for (const x of [a, b, c]) x.l.dispose()
    } finally {
      jest.useRealTimers()
    }
  })
})
