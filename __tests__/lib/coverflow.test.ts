import { backingScale, cameraDistance, clampIndex, placement, VISIBLE } from '@/lib/coverflow'

describe('coverflow placement', () => {
  it('가운데 카드는 정면·원래 밝기·완전 불투명', () => {
    const p = placement(0)
    expect(p.x).toBe(0)
    expect(p.rot).toBeCloseTo(0)
    expect(p.z).toBeCloseTo(0)
    expect(p.alpha).toBe(1)
    expect(p.dim).toBe(1)
  })

  it('양옆은 좌우 대칭이다', () => {
    for (const d of [0.4, 1, 2.5]) {
      const l = placement(-d)
      const r = placement(d)
      expect(l.x).toBeCloseTo(-r.x)
      expect(l.rot).toBeCloseTo(-r.rot)
      expect(l.z).toBeCloseTo(r.z)
    }
  })

  it('멀수록 오른쪽·뒤로 가고, 카드끼리 순서가 뒤집히지 않는다', () => {
    let prevX = -Infinity
    let prevZ = Infinity
    for (let d = 0; d <= 3; d += 0.25) {
      const p = placement(d)
      expect(p.x).toBeGreaterThan(prevX)
      expect(p.z).toBeLessThanOrEqual(prevZ)
      prevX = p.x
      prevZ = p.z
    }
  })

  it(`VISIBLE(${VISIBLE})장 밖은 그리지 않는다`, () => {
    expect(placement(VISIBLE).alpha).toBe(0)
    expect(placement(VISIBLE - 1).alpha).toBe(1)
  })

  it('좁은 화면일수록 카메라가 멀어진다 (양옆 카드가 화면 안에)', () => {
    expect(cameraDistance(1)).toBeGreaterThan(cameraDistance(2))
    expect(cameraDistance(3)).toBe(cameraDistance(4)) // 넓으면 세로가 기준
  })
})

describe('backingScale (그리기 버퍼 상한)', () => {
  it('보통 화면은 기기 픽셀 비율 그대로', () => {
    expect(backingScale(1.25, 1500, 600)).toBe(1.25)
  })
  it('기기 픽셀 비율은 최대 2배', () => {
    expect(backingScale(3, 400, 600)).toBe(2)
  })
  it('큰 화면은 4백만 픽셀을 넘지 않게 줄인다', () => {
    const s = backingScale(2, 3840, 600)
    expect(3840 * s * 600 * s).toBeLessThanOrEqual(4_000_001)
  })
  it('값이 이상해도 0.5배 아래로는 안 내려간다', () => {
    expect(backingScale(0, 100000, 100000)).toBe(0.5)
  })
})

describe('clampIndex', () => {
  it('범위 밖은 끝으로', () => {
    expect(clampIndex(-1, 8)).toBe(0)
    expect(clampIndex(9, 8)).toBe(7)
    expect(clampIndex(3, 8)).toBe(3)
  })
})
