/**
 * 페이지 WebGL 예산의 실행부(lib/glPool).
 * - 캔버스 셋(히어로·회랑·타임라인)이어도 일하는 것은 둘, 셋째는 컨텍스트를 만들지도 않는다.
 * - 보임 정보가 오기 전에는 아무것도 시작하지 않는다(열자마자 만들었다 놓는 일 없음 — 9da2ddc 멈춤의 유력 원인).
 * - 놓을 때 WEBGL_lose_context를 쓰지 않는다(정리 함수만), 다시 들면 같은 컨텍스트로 다시 세운다.
 * - 정해진 보임 순서를 여러 번 흘려도 수렴한다(같은 입력이면 아무 일도 안 함, 언제나 ≤ 2).
 * - 주고받기가 너무 잦으면 그 캔버스는 2D로 물러난다.
 */
import { FIRST_VISIBILITY_TIMEOUT_MS, leaseGl, liveGlLabels } from '@/lib/glPool'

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

/** 캔버스의 '보임'과 '가까움'을 알린다(실제 IO처럼 처음 한 번은 꼭 알린다) */
function setView(canvas: Element, visible: boolean, near: boolean) {
  for (const o of observers.filter((x) => x.target === canvas)) {
    o.cb([{ isIntersecting: o.margin === '0px' ? visible : near }])
  }
}

function fakeCanvas() {
  const canvas = document.createElement('canvas')
  const ext = { loseContext: jest.fn(), restoreContext: jest.fn() }
  const gl = {
    texElementSubImage2D() {},
    getExtension: (name: string) => (name === 'WEBGL_lose_context' ? ext : null),
    isContextLost: () => false,
  } as unknown as WebGL2RenderingContext
  return { canvas, gl, ext }
}

let ops = 0
function lease(label: string) {
  const f = fakeCanvas()
  const stops: jest.Mock[] = []
  const start = jest.fn(() => {
    ops++
    const s = jest.fn(() => {
      ops++
    })
    stops.push(s)
    return s
  })
  const onFail = jest.fn()
  const create = jest.fn(() => f.gl)
  const l = leaseGl(f.canvas, { label, create, start, onFail })
  return { ...f, start, stops, onFail, create, l }
}

afterEach(() => {
  observers.length = 0
  ops = 0
})

describe('glPool', () => {
  it('보임 정보가 오기 전에는 아무것도 시작하지 않고, 오면 둘만 (셋째는 컨텍스트도 안 만든다)', () => {
    const hero = lease('hero')
    const gallery = lease('gallery')
    const timeline = lease('timeline')
    expect(liveGlLabels()).toEqual([])
    expect(hero.create).not.toHaveBeenCalled()

    setView(hero.canvas, true, true)
    setView(gallery.canvas, false, false)
    setView(timeline.canvas, false, false)
    expect(liveGlLabels().sort()).toEqual(['gallery', 'hero'])
    expect(timeline.create).not.toHaveBeenCalled()
    // 열 때 만들었다 놓는 일이 없다
    expect(hero.stops[0]).not.toHaveBeenCalled()
    expect(gallery.stops[0]).not.toHaveBeenCalled()

    for (const x of [hero, gallery, timeline]) x.l.dispose()
    expect(liveGlLabels()).toEqual([])
  })

  it('먼 캔버스들의 보임이 먼저 와도, 보이는 캔버스 것이 올 때까지 기다린다 (만들었다 놓기 없음)', () => {
    const gallery = lease('gallery')
    const timeline = lease('timeline')
    const hero = lease('hero')
    setView(gallery.canvas, false, false)
    setView(timeline.canvas, false, false)
    expect(liveGlLabels()).toEqual([])
    setView(hero.canvas, true, true)
    expect(liveGlLabels().sort()).toEqual(['gallery', 'hero'])
    expect(timeline.create).not.toHaveBeenCalled()
    expect(ops).toBe(2) // 시작 둘, 정리 0
    for (const x of [hero, gallery, timeline]) x.l.dispose()
  })

  it('보임 정보가 안 오면(IO 없음·늦음) 잠시 뒤 등록 순서대로 시작', () => {
    jest.useFakeTimers()
    try {
      const a = lease('a')
      expect(a.start).not.toHaveBeenCalled()
      jest.advanceTimersByTime(FIRST_VISIBILITY_TIMEOUT_MS + 1)
      expect(a.start).toHaveBeenCalledTimes(1)
      a.l.dispose()
    } finally {
      jest.useRealTimers()
    }
  })

  it('스크롤: 먼 히어로는 정리(loseContext 없음), 돌아오면 같은 컨텍스트로 다시 세운다', () => {
    const hero = lease('hero')
    const gallery = lease('gallery')
    const timeline = lease('timeline')
    setView(hero.canvas, true, true)
    setView(gallery.canvas, false, false)
    setView(timeline.canvas, false, false)

    setView(hero.canvas, false, false)
    setView(gallery.canvas, true, true)
    setView(timeline.canvas, false, true)
    expect(liveGlLabels().sort()).toEqual(['gallery', 'timeline'])
    expect(hero.stops[0]).toHaveBeenCalledTimes(1)
    expect(hero.ext.loseContext).not.toHaveBeenCalled()
    expect(hero.onFail).not.toHaveBeenCalled()

    setView(timeline.canvas, false, false)
    setView(gallery.canvas, false, true)
    setView(hero.canvas, true, true)
    expect(liveGlLabels().sort()).toEqual(['gallery', 'hero'])
    expect(hero.start).toHaveBeenCalledTimes(2)
    expect(hero.create).toHaveBeenCalledTimes(1)
    expect(timeline.stops[0]).toHaveBeenCalledTimes(1)
    for (const x of [hero, gallery, timeline]) {
      expect(x.ext.loseContext).not.toHaveBeenCalled()
      expect(x.ext.restoreContext).not.toHaveBeenCalled()
      x.l.dispose()
    }
  })

  it('수렴: 같은 보임을 다시 알려도 아무 일도 안 하고, 정해진 스크롤 순서를 끝까지 흘려도 언제나 ≤ 2', () => {
    const hero = lease('hero')
    const gallery = lease('gallery')
    const timeline = lease('timeline')
    const cs = [hero.canvas, gallery.canvas, timeline.canvas]
    // 위 → 아래 → 위를 두 번, 한 화면씩 (보임: i, 가까움: i-1..i+1)
    const order = [0, 1, 2, 1, 0, 1, 2, 2, 1, 0]
    for (const at of order) {
      cs.forEach((c, i) => setView(c, i === at, Math.abs(i - at) <= 1))
      expect(liveGlLabels().length).toBeLessThanOrEqual(2)
      const before = ops
      // 같은 상태를 세 번 더 알려도 시작·정리가 없다(진동 없음)
      for (let k = 0; k < 3; k++) cs.forEach((c, i) => setView(c, i === at, Math.abs(i - at) <= 1))
      expect(ops).toBe(before)
      // 보이는 것은 언제나 일하고 있다
      expect(liveGlLabels()).toContain(['hero', 'gallery', 'timeline'][at])
    }
    for (const x of [hero, gallery, timeline]) {
      expect(x.onFail).not.toHaveBeenCalled()
      x.l.dispose()
    }
  })

  it('경계에서 떨림(보임이 매 프레임 바뀜)이 이어지면 그 캔버스는 2D로 물러난다', () => {
    const a = lease('a')
    const b = lease('b')
    const c = lease('c')
    setView(a.canvas, true, true)
    setView(b.canvas, true, true)
    setView(c.canvas, false, false)
    for (let k = 0; k < 20; k++) {
      // c와 a가 번갈아 보였다 안 보였다
      setView(c.canvas, k % 2 === 0, true)
      setView(a.canvas, k % 2 === 1, true)
    }
    const failed = [a, b, c].filter((x) => x.onFail.mock.calls.length > 0)
    expect(failed.length).toBeGreaterThan(0)
    expect(failed[0].onFail).toHaveBeenCalledWith('webgl budget thrash (too many restarts)')
    expect(liveGlLabels().length).toBeLessThanOrEqual(2)
    for (const x of [a, b, c]) x.l.dispose()
  })

  it('WebGL2를 못 열면 onFail, 설정 중 예외도 onFail', () => {
    jest.useFakeTimers()
    try {
      const f = fakeCanvas()
      const onFail = jest.fn()
      const l = leaseGl(f.canvas, { label: 'x', create: () => null, start: jest.fn(), onFail })
      jest.advanceTimersByTime(FIRST_VISIBILITY_TIMEOUT_MS + 1)
      expect(onFail).toHaveBeenCalledWith('webgl2 or texElementSubImage2D unavailable')
      l.dispose()

      const g = fakeCanvas()
      const onFail2 = jest.fn()
      const l2 = leaseGl(g.canvas, {
        label: 'y',
        create: () => g.gl,
        start: () => {
          throw new Error('boom')
        },
        onFail: onFail2,
      })
      jest.advanceTimersByTime(FIRST_VISIBILITY_TIMEOUT_MS + 1)
      expect(onFail2).toHaveBeenCalledWith('Error: boom')
      l2.dispose()
    } finally {
      jest.useRealTimers()
    }
  })
})
