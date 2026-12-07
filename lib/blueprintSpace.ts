/**
 * 시안 B — 설계도 공간(?proto=space)의 배치·카메라 계산.
 * WebGL·DOM과 떨어진 순수 함수라 단위 테스트한다.
 *
 * 월드 단위: 패널 CSS 1px = PX (lib/coverflow와 같음). y는 위, z는 화면 밖(카메라 쪽).
 */
import { PX } from '@/lib/coverflow'
import { parseProtoFlags } from '@/lib/protoFlags'
import { type Mat4, mul, rotationX, rotationY, scaling, translation } from '@/lib/mat4'

export { PX }
export type Vec3 = [number, number, number]

export const SPACE_FOV = (40 * Math.PI) / 180
export const FLOOR_Y = 0

/** 패널 크기 (CSS px) */
export interface PanelSize {
  w: number
  h: number
}

/** 패널 하나의 놓임새. 위치는 패널 가운데, 회전은 X(앞뒤로 눕힘) 다음 Y(좌우로 돎) */
export interface PanelPose {
  x: number
  y: number
  z: number
  rotX: number
  rotY: number
}

export interface CameraPose {
  eye: Vec3
  target: Vec3
}

/** 프레임 하나에 필요한 모든 것 */
export interface SceneFrame {
  camera: CameraPose
  poses: PanelPose[]
  /** 바닥 격자 진하기 0..1 */
  floorAlpha: number
  /** 바닥의 시간 축 선(경력 칸) — 없으면 null */
  line: { z: number; x0: number; x1: number } | null
}

// ── 공통 도우미 ──────────────────────────────────────────────

export const clamp01 = (v: number) => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0)
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export function smoothstep(e0: number, e1: number, x: number) {
  const t = clamp01((x - e0) / (e1 - e0))
  return t * t * (3 - 2 * t)
}
export const easeInOut = (t: number) => {
  const x = clamp01(t)
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
}

/** 3D 모드가 space·both 일 때만 시안을 켠다(NEXT_PUBLIC_3D_MODE / ?proto=). ?no3d 가 같이 있으면 끈다. */
export function spaceProtoEnabled(search: string): boolean {
  return parseProtoFlags(search).space
}

/**
 * 붙박이(sticky) 구간 스크롤 진행도. 구간 위쪽이 화면 위에 닿을 때 0,
 * 구간 끝이 화면 아래에 닿을 때(= 붙박이가 풀릴 때) 1.
 */
export function stickyProgress(top: number, height: number, viewportH: number) {
  const travel = height - viewportH
  if (!(travel > 0)) return top < 0 ? 1 : 0
  return clamp01(-top / travel)
}

/** 요소가 화면 아래에서 들어와(0) 화면 위로 빠져나갈 때(1)까지의 진행도 */
export function viewProgress(top: number, height: number, viewportH: number) {
  const span = viewportH + height
  if (!(span > 0)) return 0
  return clamp01((viewportH - top) / span)
}

/** 세로·가로 반폭(월드)이 화면에 다 들어오는 카메라 거리 */
export function fitDistance(halfW: number, halfH: number, fov: number, aspect: number) {
  const t = Math.tan(fov / 2)
  return Math.max(halfH / t, halfW / (t * Math.max(aspect, 0.1)))
}

/** 카메라를 향한 평면(z=0)에서 CSS 1px이 화면 CSS 1px로 보이는 거리 (글자가 가장 또렷) */
export function oneToOneDistance(cssH: number, fov: number) {
  return (Math.max(cssH, 1) * PX) / (2 * Math.tan(fov / 2))
}

/** 눈높이 각(elev)·방위각(yaw)으로 target에서 dist만큼 떨어진 눈 위치 */
export function orbitEye(target: Vec3, dist: number, yaw: number, elev: number): Vec3 {
  return [
    target[0] + dist * Math.sin(yaw) * Math.cos(elev),
    target[1] + dist * Math.sin(elev),
    target[2] + dist * Math.cos(yaw) * Math.cos(elev),
  ]
}

/** 먼 패널부터 그리기 순서 (깊이 버퍼 없이 순서로 가린다) */
export function farToNear(poses: PanelPose[], eye: Vec3): number[] {
  const d = poses.map((p) => Math.hypot(p.x - eye[0], p.y - eye[1], p.z - eye[2]))
  return poses.map((_, i) => i).sort((a, b) => d[b] - d[a] || a - b)
}

/**
 * 패널 모델 행렬: 요소 CSS px(원점 왼쪽 위, y 아래) → 월드.
 * updateElementGeometry에 넘길 행렬은 viewport × 투영 × 시점 × 이것.
 */
export function panelModel(pose: PanelPose, size: PanelSize): Mat4 {
  return mul(
    translation(pose.x, pose.y, pose.z),
    rotationY(pose.rotY),
    rotationX(pose.rotX),
    translation((-size.w / 2) * PX, (size.h / 2) * PX, 0),
    scaling(PX, -PX, 1),
  )
}

/** X로 rotX만큼 눕힌 높이 h(월드) 패널이 바닥에 서 있을 때 가운데 높이 */
export function standingY(hWorld: number, rotX: number) {
  return FLOOR_Y + (hWorld / 2) * Math.cos(rotX) + 0.02
}

// ── 히어로 ──────────────────────────────────────────────────

/** 패널 CSS 너비 — 컴포넌트와 배치 계산이 같은 값을 쓴다 */
export const HERO_MAIN_W = 680
export const HERO_STACK_W = 320
export const HERO_GAP = 32
export const HERO_METRICS_W = HERO_MAIN_W + HERO_GAP + HERO_STACK_W

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

/**
 * 평평해졌을 때(진행도 1)의 2D 배치 (CSS px, 원점 왼쪽 위).
 * [main | stack]
 * [   metrics   ]
 */
export function heroFlatLayout(sizes: PanelSize[]): { rects: Rect[]; width: number; height: number } {
  const [main, stack, metrics] = sizes
  const row1 = Math.max(main.h, stack.h)
  const rects: Rect[] = [
    { x: 0, y: 0, w: main.w, h: main.h },
    { x: main.w + HERO_GAP, y: 0, w: stack.w, h: stack.h },
    { x: 0, y: row1 + HERO_GAP, w: metrics.w, h: metrics.h },
  ]
  const width = Math.max(main.w + HERO_GAP + stack.w, metrics.w)
  const height = row1 + HERO_GAP + metrics.h
  return { rects, width, height }
}

/** 평평한 배치를 화면에 띄울 높이(월드) — 바닥 위로 떠오른 칠판 */
export function heroFlatCenterY(sizes: PanelSize[]) {
  return FLOOR_Y + (heroFlatLayout(sizes).height / 2) * PX + 0.6
}

/** 진행도 0: 바닥 위에 서 있는 패널들 */
export function heroStandingPoses(sizes: PanelSize[]): PanelPose[] {
  const [main, stack, metrics] = sizes.map((s) => ({ w: s.w * PX, h: s.h * PX }))
  const mainX = -1.3
  const stackRotX = 0
  const metricsRotX = -0.52 // 위쪽이 뒤로 기운 계기판
  return [
    { x: mainX, y: standingY(main.h, 0), z: 0, rotX: 0, rotY: 0.2 },
    {
      x: mainX + main.w / 2 + 0.9 + stack.w / 2,
      y: standingY(stack.h, stackRotX),
      z: -1.4,
      rotX: stackRotX,
      rotY: -0.45,
    },
    { x: 0.5, y: standingY(metrics.h, metricsRotX), z: 2.7, rotX: metricsRotX, rotY: -0.06 },
  ]
}

/** 진행도 1: 카메라를 향해 한 판으로 평평하게 */
export function heroFlatPoses(sizes: PanelSize[]): PanelPose[] {
  const { rects, width, height } = heroFlatLayout(sizes)
  const cy = heroFlatCenterY(sizes)
  return rects.map((r) => ({
    x: (r.x + r.w / 2 - width / 2) * PX,
    y: cy - (r.y + r.h / 2 - height / 2) * PX,
    z: 0,
    rotX: 0,
    rotY: 0,
  }))
}

export function lerpPose(a: PanelPose, b: PanelPose, t: number): PanelPose {
  return {
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t),
    z: lerp(a.z, b.z, t),
    rotX: lerp(a.rotX, b.rotX, t),
    rotY: lerp(a.rotY, b.rotY, t),
  }
}

/** 히어로 화면 여백(CSS px) — 평평한 판이 화면 가장자리에 붙지 않게 */
const HERO_MARGIN_X = 64
const HERO_MARGIN_Y = 96

export interface SceneInput {
  /** 스크롤 진행도 0..1 */
  progress: number
  /** 포인터 -1..1 (오른쪽·위가 +) */
  px: number
  py: number
  cssW: number
  cssH: number
  sizes: PanelSize[]
}

/** 히어로 붙박이 구간 길이: 화면 높이 + 화면 높이 × 이만큼 (HeroSpace의 section 높이와 같다) */
export const HERO_TRACK_EXTRA = 0.85

/**
 * 붙박이 진행도 가운데 평평해지기까지 쓰는 몫. 나머지(0.8..1)는 '넘겨주기' 구간:
 * 평평해진 판이 점점 빨라지며 화면 위로 올라가, 붙박이가 풀리는 순간(진행도 1) 스크롤 1px당 정확히 1px로 움직인다.
 * → 풀린 뒤 페이지 스크롤과 위치·속도가 모두 이어져 '툭' 끊기지 않는다.
 */
export const HERO_FLAT_AT = 0.8

/** 붙박이 진행도 → 평평해지기 진행도 0..1 */
export const heroFlatten = (progress: number) => clamp01(clamp01(progress) / HERO_FLAT_AT)

/**
 * 넘겨주기 구간에서 판이 화면 위로 올라간 거리(CSS px).
 * u = 넘겨주기 진행도, 거리 = travel·(1−FLAT_AT)·u²/2 → 스크롤 1px당 속도 u: 시작 0, 끝 1.
 */
export function heroHandoffPx(progress: number, travelPx: number) {
  const u = clamp01((clamp01(progress) - HERO_FLAT_AT) / (1 - HERO_FLAT_AT))
  return (Math.max(0, travelPx) * (1 - HERO_FLAT_AT) * u * u) / 2
}

/** 카메라를 향한 평면에서 화면 CSS 1px이 몇 월드 단위인가 */
export const worldPerCssPx = (dist: number, cssH: number, fov: number) => (2 * dist * Math.tan(fov / 2)) / Math.max(1, cssH)

/** 히어로 카메라. 진행도가 커질수록 앞·아래로 다가가 정면(평평)에서 멈추고, 끝에서 판을 페이지 스크롤에 넘겨준다 */
export function heroCamera(input: SceneInput): CameraPose {
  const { cssW, cssH, sizes } = input
  const t = easeInOut(heroFlatten(input.progress))
  const aspect = cssW / Math.max(1, cssH)
  const flat = heroFlatLayout(sizes)
  const flatCy = heroFlatCenterY(sizes)

  // 정면: 1:1(가장 또렷)이 기본, 화면이 작으면 다 들어오게 물러난다
  const flatDist = Math.max(
    oneToOneDistance(cssH, SPACE_FOV),
    fitDistance(
      ((flat.width + HERO_MARGIN_X * 2) / 2) * PX,
      ((flat.height + HERO_MARGIN_Y * 2) / 2) * PX,
      SPACE_FOV,
      aspect,
    ),
  )
  // 서 있을 때: 장면 전체(가로 약 12, 세로 약 6)를 위에서 내려다본다. 정면보다 늘 조금 멀다(→ 앞으로 다가감)
  const standDist = Math.max(fitDistance(6.6, 3.6, SPACE_FOV, aspect) * 1.12, flatDist * 1.15)

  const target: Vec3 = [lerp(0.8, 0, t), lerp(1.9, flatCy, t), lerp(0.3, 0, t)]
  const tilt = 1 - 0.85 * t // 평평해질수록 포인터 영향은 작게
  const yaw = lerp(-0.14, 0, t) + clampUnit(input.px) * 0.12 * tilt
  const elev = lerp(0.4, 0, t) + clampUnit(input.py) * 0.06 * tilt
  const dist = lerp(standDist, flatDist, t)
  // 넘겨주기: 카메라를 내리면 판이 그만큼 화면 위로 올라간다 (붙박이 길이 = 화면 높이 × HERO_TRACK_EXTRA)
  const drop = heroHandoffPx(input.progress, cssH * HERO_TRACK_EXTRA) * worldPerCssPx(dist, cssH, SPACE_FOV)
  target[1] -= drop
  return { eye: orbitEye(target, dist, yaw, elev), target }
}

const clampUnit = (v: number) => (Number.isFinite(v) ? Math.max(-1, Math.min(1, v)) : 0)

export function heroScene(input: SceneInput): SceneFrame {
  const f = heroFlatten(input.progress)
  const t = easeInOut(f)
  const stand = heroStandingPoses(input.sizes)
  const flat = heroFlatPoses(input.sizes)
  return {
    camera: heroCamera(input),
    poses: stand.map((s, i) => lerpPose(s, flat[i], t)),
    floorAlpha: 1 - smoothstep(0.45, 0.95, f),
    line: null,
  }
}

/** 평평해질 즈음 2D 설계도 격자(배경)를 다시 보이게 하는 진하기 (평평해지면 다 보임) */
export const heroBackdropAlpha = (progress: number) => smoothstep(0.55, 1, heroFlatten(progress))

// ── 경력 타임라인 ────────────────────────────────────────────

export const TIMELINE_CARD_W = 320
export const TIMELINE_GAP = 1.1 // 카드 사이(월드)
export const TIMELINE_LINE_Z = 0.9 // 카드 앞 바닥의 시간 축

/** "2024.03 — 2025.12" → 202403 (시작 연월). 못 읽으면 Infinity(맨 뒤) */
export function periodStart(period: string) {
  const m = /(\d{4})\.(\d{1,2})/.exec(period)
  return m ? Number(m[1]) * 100 + Number(m[2]) : Infinity
}

/** 시작이 이른 것부터의 순서(같으면 원래 순서) */
export function chronologicalOrder(periods: string[]): number[] {
  return periods.map((_, i) => i).sort((a, b) => periodStart(periods[a]) - periodStart(periods[b]) || a - b)
}

/** 타임라인 위 i번째(시간순) 카드 가운데 x */
export function timelineX(slot: number, n: number) {
  const step = TIMELINE_CARD_W * PX + TIMELINE_GAP
  return (slot - (n - 1) / 2) * step
}

/**
 * 경력 카드: 바닥 시간 축 뒤에 서서, 번갈아 조금 앞·뒤로 엇갈린다.
 * slots[i] = i번째 카드(데이터 순서)의 시간순 자리.
 */
export function timelinePoses(sizes: PanelSize[], slots: number[]): PanelPose[] {
  const n = sizes.length
  return sizes.map((s, i) => {
    const slot = slots[i]
    return {
      x: timelineX(slot, n),
      y: standingY(s.h * PX, 0),
      z: slot % 2 === 0 ? 0 : -0.45,
      rotX: 0,
      rotY: 0.16,
    }
  })
}

/** 경력 카메라: 스크롤하면 시간 축을 따라 첫 카드에서 마지막 카드 쪽으로 옆걸음한다 */
export function timelineScene(input: SceneInput & { slots: number[] }): SceneFrame {
  const { sizes, slots, cssW, cssH } = input
  const n = sizes.length
  const aspect = cssW / Math.max(1, cssH)
  const t = easeInOut(input.progress)
  const x0 = timelineX(0, n)
  const x1 = timelineX(Math.max(0, n - 1), n)
  const maxH = Math.max(1, ...sizes.map((s) => s.h)) * PX
  const target: Vec3 = [lerp(x0 + 0.6, x1 - 0.6, t), FLOOR_Y + maxH / 2 + 0.1, 0]
  // 카드 두세 장과 높이가 들어오는 거리, 1:1보다 가깝게는 가지 않는다
  const dist = Math.max(fitDistance(5.2, maxH / 2 + 0.9, SPACE_FOV, aspect), oneToOneDistance(cssH, SPACE_FOV) * 0.9)
  const yaw = -0.22 + clampUnit(input.px) * 0.08
  const elev = 0.2 + clampUnit(input.py) * 0.05
  return {
    camera: { eye: orbitEye(target, dist, yaw, elev), target },
    poses: timelinePoses(sizes, slots),
    floorAlpha: 1,
    line: { z: TIMELINE_LINE_Z, x0: x0 - 2.2, x1: x1 + 2.2 },
  }
}
