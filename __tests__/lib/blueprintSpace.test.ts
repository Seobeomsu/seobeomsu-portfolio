import {
  HERO_FLAT_AT,
  HERO_TRACK_EXTRA,
  heroHandoffPx,
  HERO_GAP,
  HERO_MAIN_W,
  HERO_METRICS_W,
  HERO_STACK_W,
  SPACE_FOV,
  chronologicalOrder,
  clamp01,
  easeInOut,
  farToNear,
  fitDistance,
  heroBackdropAlpha,
  heroCamera,
  heroFlatLayout,
  heroScene,
  heroStandingPoses,
  orbitEye,
  panelModel,
  periodStart,
  spaceProtoEnabled,
  stickyProgress,
  timelineScene,
  viewProgress,
  type PanelSize,
  type SceneInput,
} from '@/lib/blueprintSpace'
import { lookAt, mul, perspective, transformPoint, viewport } from '@/lib/mat4'

const SIZES: PanelSize[] = [
  { w: HERO_MAIN_W, h: 430 },
  { w: HERO_STACK_W, h: 190 },
  { w: HERO_METRICS_W, h: 150 },
]

const input = (over: Partial<SceneInput> = {}): SceneInput => ({
  progress: 0,
  px: 0,
  py: 0,
  cssW: 1600,
  cssH: 900,
  sizes: SIZES,
  ...over,
})

/** 패널 네 모서리의 화면 위치(CSS px) */
function projectCorners(frameInput: SceneInput, i: number) {
  const f = heroScene(frameInput)
  const { cssW, cssH } = frameInput
  const vp = mul(
    viewport(cssW, cssH),
    perspective(SPACE_FOV, cssW / cssH, 0.1, 200),
    lookAt(f.camera.eye, f.camera.target, [0, 1, 0]),
  )
  const m = mul(vp, panelModel(f.poses[i], SIZES[i]))
  const { w, h } = SIZES[i]
  return [
    [0, 0],
    [w, 0],
    [0, h],
    [w, h],
  ].map(([x, y]) => transformPoint(m, x, y, 0))
}

describe('플래그', () => {
  it('?proto=space 일 때만 켠다', () => {
    expect(spaceProtoEnabled('?proto=space')).toBe(true)
    expect(spaceProtoEnabled('?a=1&proto=space')).toBe(true)
    expect(spaceProtoEnabled('')).toBe(false)
    expect(spaceProtoEnabled('?proto=other')).toBe(false)
    expect(spaceProtoEnabled('?space')).toBe(false)
  })
  it('?no3d 가 같이 있으면 끈다', () => {
    expect(spaceProtoEnabled('?proto=space&no3d')).toBe(false)
  })
  it('?proto=both 에서도 켜진다(시안 A+B)', () => {
    expect(spaceProtoEnabled('?proto=both')).toBe(true)
    expect(spaceProtoEnabled('?proto=both,starmap')).toBe(true)
    expect(spaceProtoEnabled('?proto=live')).toBe(false)
  })
})

describe('스크롤 진행도', () => {
  it('붙박이 구간: 위에 닿으면 0, 끝나면 1, 사이는 비례', () => {
    expect(stickyProgress(100, 1800, 1000)).toBe(0)
    expect(stickyProgress(0, 1800, 1000)).toBe(0)
    expect(stickyProgress(-400, 1800, 1000)).toBeCloseTo(0.5)
    expect(stickyProgress(-800, 1800, 1000)).toBe(1)
    expect(stickyProgress(-5000, 1800, 1000)).toBe(1)
  })
  it('구간이 화면보다 짧아도 0 또는 1만 낸다 (0으로 나누지 않음)', () => {
    expect(stickyProgress(10, 500, 1000)).toBe(0)
    expect(stickyProgress(-10, 500, 1000)).toBe(1)
  })
  it('지나가는 요소: 아래에서 들어올 때 0, 위로 빠질 때 1', () => {
    expect(viewProgress(1000, 500, 1000)).toBe(0)
    expect(viewProgress(-500, 500, 1000)).toBe(1)
    expect(viewProgress(250, 500, 1000)).toBeCloseTo(0.5)
  })
  it('이상한 값은 0..1 안으로', () => {
    expect(clamp01(NaN)).toBe(0)
    expect(clamp01(-3)).toBe(0)
    expect(clamp01(7)).toBe(1)
    expect(easeInOut(0)).toBe(0)
    expect(easeInOut(1)).toBe(1)
    expect(easeInOut(0.5)).toBeCloseTo(0.5)
  })
})

describe('카메라 도우미', () => {
  it('fitDistance: 좁은 화면일수록 멀어지고, 넓으면 세로가 기준', () => {
    expect(fitDistance(6, 3, SPACE_FOV, 1)).toBeGreaterThan(fitDistance(6, 3, SPACE_FOV, 2))
    expect(fitDistance(1, 3, SPACE_FOV, 3)).toBe(fitDistance(1, 3, SPACE_FOV, 4))
  })
  it('orbitEye: 각이 0이면 target 바로 앞(+z)', () => {
    expect(orbitEye([1, 2, 3], 10, 0, 0)).toEqual([1, 2, 13])
    const up = orbitEye([0, 0, 0], 10, 0, Math.PI / 2)
    expect(up[1]).toBeCloseTo(10)
  })
  it('farToNear: 눈에서 먼 것부터', () => {
    const p = (z: number) => ({ x: 0, y: 0, z, rotX: 0, rotY: 0 })
    expect(farToNear([p(0), p(-5), p(3)], [0, 0, 10])).toEqual([1, 0, 2])
  })
})

describe('히어로 장면', () => {
  it('평평한 배치: [main | stack] 위, metrics 아래, 겹치지 않는다', () => {
    const { rects, width, height } = heroFlatLayout(SIZES)
    expect(rects[1].x).toBe(HERO_MAIN_W + HERO_GAP)
    expect(rects[2].y).toBe(430 + HERO_GAP)
    expect(width).toBe(HERO_METRICS_W)
    expect(height).toBe(430 + HERO_GAP + 150)
  })

  it('진행도 0: 패널이 바닥(y=0) 위에 서 있다', () => {
    const f = heroScene(input({ progress: 0 }))
    const stand = heroStandingPoses(SIZES)
    f.poses.forEach((p, i) => expect(p).toEqual(stand[i]))
    stand.forEach((pose, i) => {
      // 패널 아래 가장자리의 월드 y
      const m = panelModel(pose, SIZES[i])
      const [, yl] = transformPoint(m, 0, SIZES[i].h, 0)
      const [, yr] = transformPoint(m, SIZES[i].w, SIZES[i].h, 0)
      expect(Math.min(yl, yr)).toBeGreaterThanOrEqual(-0.001)
      expect(Math.min(yl, yr)).toBeLessThan(0.2)
    })
    expect(f.floorAlpha).toBe(1)
  })

  it('진행도 0: 카메라가 위에서 내려다본다', () => {
    const c = heroCamera(input({ progress: 0 }))
    expect(c.eye[1]).toBeGreaterThan(c.target[1] + 2)
  })

  it('진행도 1: 정면에서 본 평평한 판, 큰 화면에서는 CSS 1px = 화면 1px (또렷)', () => {
    const inp = input({ progress: 1, cssW: 1920, cssH: 1080 })
    const f = heroScene(inp)
    expect(f.camera.eye[0]).toBeCloseTo(f.camera.target[0])
    expect(f.camera.eye[1]).toBeCloseTo(f.camera.target[1])
    f.poses.forEach((p) => {
      expect(p.rotX).toBe(0)
      expect(p.rotY).toBe(0)
      expect(p.z).toBe(0)
    })
    const [tl, tr, bl] = projectCorners(inp, 0)
    expect(tr[0] - tl[0]).toBeCloseTo(HERO_MAIN_W, 0)
    expect(bl[1] - tl[1]).toBeCloseTo(430, 0)
    expect(tr[1]).toBeCloseTo(tl[1], 3) // 기울지 않음
    expect(f.floorAlpha).toBe(0)
  })

  it('진행도 1: 작은 화면에서도 판 전체가 화면 안에 들어온다', () => {
    const inp = input({ progress: 1, cssW: 800, cssH: 560 })
    for (let i = 0; i < 3; i++) {
      for (const [x, y] of projectCorners(inp, i)) {
        expect(x).toBeGreaterThanOrEqual(0)
        expect(x).toBeLessThanOrEqual(800)
        expect(y).toBeGreaterThanOrEqual(0)
        expect(y).toBeLessThanOrEqual(560)
      }
    }
  })

  it('스크롤할수록 카메라가 앞·아래로 다가간다', () => {
    let prevDist = Infinity
    let prevH = Infinity
    for (let p = 0; p <= 1.0001; p += 0.125) {
      const c = heroCamera(input({ progress: p }))
      const d = Math.hypot(c.eye[0] - c.target[0], c.eye[1] - c.target[1], c.eye[2] - c.target[2])
      const h = c.eye[1] - c.target[1]
      expect(d).toBeLessThanOrEqual(prevDist + 1e-9)
      expect(h).toBeLessThanOrEqual(prevH + 1e-9)
      prevDist = d
      prevH = h
    }
  })

  it('포인터는 살짝만 기울이고, 평평해지면 거의 영향이 없다', () => {
    const a = heroCamera(input({ progress: 0, px: 1, py: 1 }))
    const b = heroCamera(input({ progress: 0 }))
    const moved = Math.hypot(a.eye[0] - b.eye[0], a.eye[1] - b.eye[1], a.eye[2] - b.eye[2])
    expect(moved).toBeGreaterThan(0.3)
    expect(moved).toBeLessThan(3)
    const c = heroCamera(input({ progress: 1, px: 1, py: 1 }))
    const d = heroCamera(input({ progress: 1 }))
    expect(Math.abs(c.eye[0] - d.eye[0])).toBeLessThan(moved / 3)
  })

  it('포인터 값이 이상해도(NaN·범위 밖) 카메라가 망가지지 않는다', () => {
    const c = heroCamera(input({ px: NaN, py: 99 }))
    c.eye.forEach((v) => expect(Number.isFinite(v)).toBe(true))
  })

  it('2D 격자 배경은 거의 평평해졌을 때 다시 보인다', () => {
    expect(heroBackdropAlpha(0)).toBe(0)
    expect(heroBackdropAlpha(0.5 * HERO_FLAT_AT)).toBe(0)
    expect(heroBackdropAlpha(HERO_FLAT_AT)).toBe(1)
    expect(heroBackdropAlpha(1)).toBe(1)
  })
})

describe('히어로 → 페이지 넘겨주기 (튀지 않음)', () => {
  /** 진행도 p에서 평평한 판(main 패널) 왼쪽 위 모서리의 화면 y */
  const topY = (p: number, cssW = 1600, cssH = 900) => projectCorners(input({ progress: p, cssW, cssH }), 0)[0][1]

  it('평평해지는 지점까지는 넘겨주기 거리가 0, 끝에서 travel·(1−FLAT_AT)/2', () => {
    expect(heroHandoffPx(0, 1000)).toBe(0)
    expect(heroHandoffPx(HERO_FLAT_AT, 1000)).toBe(0)
    expect(heroHandoffPx(1, 1000)).toBeCloseTo((1000 * (1 - HERO_FLAT_AT)) / 2)
  })

  it('붙박이가 풀리는 순간(진행도 1) 판은 스크롤 1px당 화면 위로 1px — 풀린 뒤 페이지 스크롤과 속도가 같다', () => {
    for (const [w, h] of [
      [1600, 900],
      [1024, 700],
    ]) {
      const travel = h * HERO_TRACK_EXTRA
      const dp = 1 / travel // 스크롤 1px
      const v = (topY(1, w, h) - topY(1 - dp, w, h)) / 1
      expect(v).toBeCloseTo(-1, 1)
    }
  })

  it('넘겨주기가 시작될 때는 판이 멈춰 있다(속도 0에서 서서히)', () => {
    const travel = 900 * HERO_TRACK_EXTRA
    const dp = 1 / travel
    const v = topY(HERO_FLAT_AT + dp) - topY(HERO_FLAT_AT)
    expect(Math.abs(v)).toBeLessThan(0.05)
  })

  it('넘겨주기 동안 판은 위로만 움직인다(되돌아오지 않음)', () => {
    let prev = Infinity
    for (let p = HERO_FLAT_AT; p <= 1.0001; p += 0.02) {
      const y = topY(Math.min(p, 1))
      expect(y).toBeLessThanOrEqual(prev + 1e-6)
      prev = y
    }
  })
})

describe('경력 타임라인', () => {
  const periods = ['2025.10 — 2026.04', '2020.03 — 2026.02', '2024.03 — 2025.12']
  it('기간의 시작 연월을 읽는다', () => {
    expect(periodStart('2024.03 — 2025.12')).toBe(202403)
    expect(periodStart('언젠가')).toBe(Infinity)
  })
  it('시작이 이른 것부터', () => {
    expect(chronologicalOrder(periods)).toEqual([1, 2, 0])
  })
  it('카드는 시간순으로 왼쪽→오른쪽, 바닥에 서 있고, 카메라는 스크롤하면 오른쪽으로 간다', () => {
    const order = chronologicalOrder(periods)
    const slots: number[] = []
    order.forEach((dataIdx, slot) => (slots[dataIdx] = slot))
    const sizes = periods.map(() => ({ w: 320, h: 260 }))
    const a = timelineScene({ ...input({ sizes, cssH: 540 }), slots, progress: 0 })
    const b = timelineScene({ ...input({ sizes, cssH: 540 }), slots, progress: 1 })
    expect(a.poses[1].x).toBeLessThan(a.poses[2].x)
    expect(a.poses[2].x).toBeLessThan(a.poses[0].x)
    a.poses.forEach((p) => expect(p.y - 1.3).toBeGreaterThan(0))
    expect(b.camera.target[0]).toBeGreaterThan(a.camera.target[0])
    expect(a.line).not.toBeNull()
  })
})
