/**
 * 별도리 맛보기의 작은 별지도: 적경·적위(RA/Dec)를 가진 별을 시야 가운데 기준 평사 투영(stereographic)으로
 * 화면에 놓고, 끌기(drag)로 시야를 옮긴다. 하늘을 올려다보는 방향이라 동쪽이 왼쪽이다.
 * 실제 별지도(별도리는 Stellarium Web)가 아니라 카드 안의 시연용 도식이다. 순수 함수라 단위 테스트한다.
 */

export interface SkyPoint {
  /** 적경(시) 0~24 */
  ra: number
  /** 적위(도) -90~90 */
  dec: number
}

export interface View extends SkyPoint {}

export const SKY_W = 280
export const SKY_H = 160
/** 시야 가운데에서 1라디안이 몇 px인가 */
export const SKY_SCALE = 220
export const DEC_MIN = 30
export const DEC_MAX = 86

const RAD = Math.PI / 180

export interface Projected {
  x: number
  y: number
  /** 화면(SKY_W×SKY_H) 안에 들어오는지 */
  inView: boolean
}

/** 시야 반대편(가운데에서 120° 넘게)은 그리지 않는다 → null */
export function project(p: SkyPoint, view: View, scale = SKY_SCALE, w = SKY_W, h = SKY_H): Projected | null {
  const a = p.ra * 15 * RAD
  const d = p.dec * RAD
  const a0 = view.ra * 15 * RAD
  const d0 = view.dec * RAD
  const cosc = Math.sin(d0) * Math.sin(d) + Math.cos(d0) * Math.cos(d) * Math.cos(a - a0)
  if (cosc < -0.5) return null
  const k = 2 / (1 + cosc)
  const px = k * Math.cos(d) * Math.sin(a - a0)
  const py = k * (Math.cos(d0) * Math.sin(d) - Math.sin(d0) * Math.cos(d) * Math.cos(a - a0))
  // 올려다본 하늘: 동쪽(적경이 큰 쪽)이 왼쪽, 북쪽(적위가 큰 쪽)이 위
  const x = w / 2 - px * scale
  const y = h / 2 - py * scale
  return { x, y, inView: x >= 0 && x <= w && y >= 0 && y <= h }
}

const wrapRa = (ra: number) => ((ra % 24) + 24) % 24
const clampDec = (dec: number) => Math.max(DEC_MIN, Math.min(DEC_MAX, dec))

/**
 * 화면을 (dx, dy)px 끌었을 때의 새 시야. 하늘이 손가락을 따라 움직인다:
 * 오른쪽으로 끌면 서쪽 하늘이 보이고(가운데 적경이 커짐), 아래로 끌면 북쪽(위) 하늘이 내려온다.
 * 극 근처에서 적경이 크게 튀지 않도록 cos(적위)를 0.25 아래로 내리지 않는다.
 */
export function panBy(view: View, dx: number, dy: number, scale = SKY_SCALE): View {
  const cosd = Math.max(0.25, Math.cos(view.dec * RAD))
  const dRaDeg = dx / scale / RAD / cosd
  const dDecDeg = dy / scale / RAD
  return { ra: wrapRa(view.ra + dRaDeg / 15), dec: clampDec(view.dec + dDecDeg) }
}

/** 화면 점 (x, y)에서 maxDist px 안의 가장 가까운 별 id (없으면 null). 화면 밖 별은 고르지 않는다. */
export function nearestStar<T extends SkyPoint & { id: string }>(
  stars: readonly T[],
  view: View,
  x: number,
  y: number,
  maxDist = 18,
): string | null {
  let best: string | null = null
  let bestD = maxDist
  for (const s of stars) {
    const p = project(s, view)
    if (!p || !p.inView) continue
    const d = Math.hypot(p.x - x, p.y - y)
    if (d <= bestD) {
      bestD = d
      best = s.id
    }
  }
  return best
}

/** 두 시야 사이의 가운데(적경은 짧은 쪽으로) */
export function midView(a: SkyPoint, b: SkyPoint): View {
  let dRa = b.ra - a.ra
  if (dRa > 12) dRa -= 24
  if (dRa < -12) dRa += 24
  return { ra: wrapRa(a.ra + dRa / 2), dec: clampDec((a.dec + b.dec) / 2) }
}

/** 등급 → 반지름(px). 밝을수록(등급이 작을수록) 크다. */
export function starRadius(mag: number): number {
  return Math.max(0.6, Math.min(3.4, 3.2 - mag * 0.55))
}

/** 배경의 작은 별: 같은 씨앗이면 언제나 같은 자리(서버·브라우저 결과가 같도록) */
export function backgroundStars(count: number, seed = 7): (SkyPoint & { mag: number })[] {
  let s = seed >>> 0
  const rand = () => {
    // mulberry32
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  return Array.from({ length: count }, () => {
    // 적위 25~90°에 넓이가 고르게(sin(적위)를 고르게) 흩는다
    const sinDec = Math.sin(25 * RAD) + rand() * (1 - Math.sin(25 * RAD))
    return {
      ra: Math.round(rand() * 2400) / 100,
      dec: Math.round((Math.asin(sinDec) / RAD) * 100) / 100,
      mag: 4 + Math.round(rand() * 15) / 10,
    }
  })
}
