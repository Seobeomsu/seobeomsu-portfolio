import { DEC_MAX, DEC_MIN, SKY_H, SKY_W, backgroundStars, midView, nearestStar, panBy, project, starRadius } from '@/lib/starMap'
import { STARS, VIEWS } from '@/lib/starScenario'

const star = (id: string) => STARS.find((s) => s.id === id)!
const DIPPER = ['alkaid', 'mizar', 'alioth', 'megrez', 'phecda', 'merak', 'dubhe']

describe('평사 투영', () => {
  it('시야 가운데 별은 화면 가운데에 놓인다', () => {
    const p = project({ ra: 5, dec: 60 }, { ra: 5, dec: 60 })!
    expect(p.x).toBeCloseTo(SKY_W / 2)
    expect(p.y).toBeCloseTo(SKY_H / 2)
    expect(p.inView).toBe(true)
  })

  it('올려다본 하늘: 적위가 큰 별은 위, 적경이 큰(동쪽) 별은 왼쪽', () => {
    const v = { ra: 10, dec: 50 }
    const north = project({ ra: 10, dec: 55 }, v)!
    const east = project({ ra: 10.3, dec: 50 }, v)!
    expect(north.y).toBeLessThan(SKY_H / 2)
    expect(north.x).toBeCloseTo(SKY_W / 2)
    expect(east.x).toBeLessThan(SKY_W / 2)
  })

  it('시야 반대편 별은 그리지 않는다', () => {
    expect(project({ ra: 0, dec: -60 }, { ra: 12, dec: 60 })).toBeNull()
  })

  it('처음 시야에는 북두칠성 일곱 별이 다 보이고 북극성은 화면 밖(끌어서 찾기)', () => {
    for (const id of DIPPER) expect(project(star(id), VIEWS.dipper)!.inView).toBe(true)
    const pol = project(star('polaris'), VIEWS.dipper)!
    expect(pol.inView).toBe(false)
    expect(pol.y).toBeLessThan(0) // 위쪽 화면 밖
  })

  it('안내 단계 시야에는 메라크와 북극성이 함께 보이고, 마지막 시야에는 북극성과 국자 끝 두 별이 보인다', () => {
    const margin = (p: { x: number; y: number }) => Math.min(p.x, SKY_W - p.x, p.y, SKY_H - p.y)
    for (const id of ['merak', 'polaris']) expect(margin(project(star(id), VIEWS.guide)!)).toBeGreaterThanOrEqual(4)
    for (const id of ['merak', 'dubhe', 'polaris']) expect(project(star(id), VIEWS.polaris)!.inView).toBe(true)
  })

  it('메라크→두베 방향을 이으면 북극성 쪽을 가리킨다(도식이 거꾸로 되지 않았는지)', () => {
    const v = VIEWS.guide
    const m = project(star('merak'), v)!
    const d = project(star('dubhe'), v)!
    const p = project(star('polaris'), v)!
    const a = Math.atan2(d.y - m.y, d.x - m.x)
    const b = Math.atan2(p.y - m.y, p.x - m.x)
    expect(Math.abs(a - b)).toBeLessThan(0.35) // 약 20° 안
  })
})

describe('끌어서 시야 옮기기', () => {
  it('끈 만큼 별이 손가락을 따라간다(가운데 근처에서 약 1:1)', () => {
    const v = { ra: 12, dec: 50 }
    const s = { ra: 12, dec: 50 }
    const moved = panBy(v, 20, 0)
    const p = project(s, moved)!
    expect(p.x - SKY_W / 2).toBeCloseTo(20, 0)
    const down = project(s, panBy(v, 0, 15))!
    expect(down.y - SKY_H / 2).toBeCloseTo(15, 0)
  })

  it('적위는 범위 안으로 자르고, 적경은 0~24로 돈다', () => {
    expect(panBy({ ra: 1, dec: 80 }, 0, 10_000).dec).toBe(DEC_MAX)
    expect(panBy({ ra: 1, dec: 40 }, 0, -10_000).dec).toBe(DEC_MIN)
    const r = panBy({ ra: 23.9, dec: 50 }, 50, 0).ra
    expect(r).toBeGreaterThanOrEqual(0)
    expect(r).toBeLessThan(24)
  })

  it('극 근처에서도 한 번 끌기로 적경이 튀지 않는다', () => {
    const a = panBy({ ra: 6, dec: DEC_MAX }, 10, 0)
    expect(Math.abs(a.ra - 6)).toBeLessThan(1)
  })

  it('panBy는 끌기 시작 시야 + 전체 이동으로 써도 나눠 끈 것과 거의 같다', () => {
    const v = { ra: 12, dec: 55 }
    const once = panBy(v, 30, 12)
    const twice = panBy(panBy(v, 15, 6), 15, 6)
    expect(once.ra).toBeCloseTo(twice.ra, 1)
    expect(once.dec).toBeCloseTo(twice.dec, 5)
  })
})

describe('별 고르기·기타', () => {
  it('누른 자리에서 가장 가까운 별, 멀면 없음', () => {
    const p = project(star('dubhe'), VIEWS.dipper)!
    expect(nearestStar(STARS, VIEWS.dipper, p.x + 3, p.y - 2)).toBe('dubhe')
    expect(nearestStar(STARS, VIEWS.dipper, 2, 2)).toBeNull()
    // 화면 밖 별(처음 시야의 북극성)은 고르지 않는다
    const pol = project(star('polaris'), VIEWS.dipper)!
    expect(nearestStar(STARS, VIEWS.dipper, pol.x, pol.y, 999)).not.toBe('polaris')
  })

  it('두 시야의 가운데는 적경을 짧은 쪽으로 잡는다', () => {
    expect(midView({ ra: 23, dec: 40 }, { ra: 1, dec: 60 })).toEqual({ ra: 0, dec: 50 })
  })

  it('밝은 별일수록 크게', () => {
    expect(starRadius(1.8)).toBeGreaterThan(starRadius(3.3))
    expect(starRadius(9)).toBeGreaterThan(0)
  })

  it('배경 별은 씨앗이 같으면 같은 자리, 적경 0~24·적위 25~90', () => {
    const a = backgroundStars(40)
    expect(a).toEqual(backgroundStars(40))
    expect(a).not.toEqual(backgroundStars(40, 8))
    for (const s of a) {
      expect(s.ra).toBeGreaterThanOrEqual(0)
      expect(s.ra).toBeLessThanOrEqual(24)
      expect(s.dec).toBeGreaterThanOrEqual(25)
      expect(s.dec).toBeLessThanOrEqual(90)
    }
  })
})
