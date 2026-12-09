import { MAX_IDLE_FRAMES, PAINT_STORM, frameGuard, rateGuard } from '@/lib/loopGuard'

describe('frameGuard', () => {
  it('입력 없이 N프레임까지는 괜찮고, 넘으면 false', () => {
    const g = frameGuard(3)
    expect([g.frame(), g.frame(), g.frame(), g.frame()]).toEqual([true, true, true, false])
  })
  it('진전(입력)이 있으면 다시 센다, 루프가 멈춰도 다시 센다', () => {
    const g = frameGuard(2)
    g.frame()
    g.frame()
    g.progress()
    expect(g.frame()).toBe(true)
    g.reset()
    expect(g.count).toBe(0)
  })
  it('기본 한도는 약 10초(60fps) — 시차·스프링(수십~백여 프레임)은 넉넉히 들어간다', () => {
    expect(MAX_IDLE_FRAMES).toBeGreaterThanOrEqual(300)
    // 회랑 시차 수렴: 0.08씩 다가가 0.001 안 → 프레임 수
    let x = 1
    let n = 0
    while (Math.abs(x) > 0.001) {
      x -= x * 0.08
      n++
    }
    expect(n).toBeLessThan(MAX_IDLE_FRAMES / 4)
  })
})

describe('rateGuard', () => {
  it('창 안 횟수가 한도를 넘으면 false, 창이 지나면 다시 괜찮다', () => {
    const r = rateGuard(2, 1000)
    expect(r.hit(0)).toBe(true)
    expect(r.hit(10)).toBe(true)
    expect(r.hit(20)).toBe(false)
    expect(r.hit(2000)).toBe(true)
    expect(r.count).toBe(1)
  })
  it('paint: 프레임당 한 번(60fps)은 폭주가 아니다', () => {
    const r = rateGuard(PAINT_STORM.max, PAINT_STORM.windowMs)
    let ok = true
    for (let t = 0; t < 10_000; t += 1000 / 60) ok = r.hit(t) && ok
    expect(ok).toBe(true)
  })
  it('paint: 한 프레임 안에서 계속 다시 오면(동기 되먹임) 곧 멈춘다', () => {
    const r = rateGuard(PAINT_STORM.max, PAINT_STORM.windowMs)
    let n = 0
    while (r.hit(0)) n++
    expect(n).toBe(PAINT_STORM.max)
  })
})
