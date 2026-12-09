/**
 * 3D 회랑(coverflow)의 배치 계산. WebGL·DOM과 떨어진 순수 함수라 단위 테스트한다.
 * 월드 단위: 카드 CSS 1px = PX.
 */
export const CARD_W = 340 // CSS px
export const CARD_H = 430 // CSS px
export const PX = 0.01
export const CENTER_GAP = 3.05 // 가운데 카드와 첫 옆 카드 사이
export const SPACING = 1.25 // 옆 카드끼리 간격
export const SIDE_ANGLE = (58 * Math.PI) / 180
export const SIDE_DEPTH = 1.5
export const VISIBLE = 3.6 // 가운데에서 이 거리(카드 수)까지 보인다
export const CARD_Y = 0.25
export const FLOOR_Y = CARD_Y - (CARD_H * PX) / 2 - 0.04
export const FOV = (38 * Math.PI) / 180

export interface Placement {
  x: number
  z: number
  rot: number
  /** 0이면 안 그린다 */
  alpha: number
  /** 옆 카드일수록 어둡게 */
  dim: number
}

/** 가운데(current)에서 d장 떨어진 카드의 놓임새. visible: 이 거리(카드 수)까지 보인다(화질 단계 low에서 줄인다) */
export function placement(d: number, visible = VISIBLE): Placement {
  const ad = Math.abs(d)
  const a = Math.min(ad, 1)
  const sign = Math.sign(d)
  const x = sign * (a * CENTER_GAP + Math.max(0, ad - 1) * SPACING)
  const rot = -sign * a * SIDE_ANGLE
  const z = -a * SIDE_DEPTH - Math.max(0, ad - 1) * 0.15
  const alpha = 1 - Math.min(Math.max(ad - (visible - 1), 0), 1)
  const dim = 1 - 0.42 * a
  return { x, z, rot, alpha, dim }
}

/** 화면 안에 카드 높이와 양옆 두 장이 들어오도록 카메라 거리 */
export function cameraDistance(aspect: number) {
  const halfH = 3.15
  const halfW = 6.4
  const t = Math.tan(FOV / 2)
  return Math.max(halfH / t, halfW / (t * Math.max(aspect, 0.1)))
}

const clamp01 = (v: number) => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0)
const smooth = (t: number) => t * t * (3 - 2 * t)

/** 캔버스 높이 cssH에서 카메라를 향한 카드의 CSS 1px이 화면 1px로 보이는 거리 (글자가 가장 또렷) */
export function oneToOneCameraDistance(cssH: number) {
  return (Math.max(1, cssH) * PX) / (2 * Math.tan(FOV / 2))
}

export interface GalleryCamera {
  eye: [number, number, number]
  target: [number, number, number]
}

/**
 * 회랑 카메라. px·py는 마우스 시차(-1..1), focus는 맛보기 쏠림(0..1).
 * focus 1: 가운데 카드 정면, 카드 CSS 1px = 화면 1px(멀리 있던 카메라는 다가가고, 시차는 없어진다).
 * → 맛보기를 열면 카드가 또렷해지고, 손가락·마우스 움직임과 카드 안 좌표가 1:1에 가깝게 맞는다.
 */
export function galleryCamera(aspect: number, cssH: number, px: number, py: number, focus: number): GalleryCamera {
  const f = smooth(clamp01(focus))
  const far = cameraDistance(aspect)
  const near = Math.min(far, oneToOneCameraDistance(cssH))
  const dist = far + (near - far) * f
  const k = 1 - f
  return {
    eye: [px * 0.7 * k, 0.55 + (CARD_Y - 0.55) * f + py * 0.35 * k, dist],
    target: [px * 0.25 * k, 0.05 + (CARD_Y - 0.05) * f, 0],
  }
}

/** 맛보기 열기·닫기 때 카드를 뒤집는 시간(ms). 움직임 줄이기에서는 뒤집지 않고 바로 바뀐다 */
export const FLIP_MS = 380

/**
 * 카드 뒤집기 진행 0..1 → 더할 Y 회전(라디안). 0.5에서 옆면(90°)이 되고 그때 카드 내용이 바뀐다.
 * 뒷면(거꾸로 된 글자)이 보이지 않게 앞 절반은 0 → 90°, 뒤 절반은 −90° → 0으로 이어 돈다.
 */
export function flipAngle(t: number) {
  const x = clamp01(t)
  if (x < 0.5) {
    const u = x * 2
    return u * u * (Math.PI / 2) // 천천히 시작
  }
  const u = (x - 0.5) * 2
  return -(1 - u) * (1 - u) * (Math.PI / 2) // 천천히 멈춤
}

/** 옆 카드 진하기: 맛보기에 쏠릴수록 옆 카드는 흐려진다 */
export const sideAlphaForFocus = (focus: number) => 1 - 0.65 * smooth(clamp01(focus))

/**
 * 그리기 버퍼 배율. 기기 픽셀 비율을 따르되 최대 maxScale배(기본 2 — 화질 단계 medium 1.25, low 1),
 * 전체 4백만 픽셀을 넘지 않게 줄인다 (4K·고배율 화면이나 내장 그래픽에서 메모리·발열을 막기 위함).
 */
export function backingScale(dpr: number, cssW: number, cssH: number, maxPixels = 4_000_000, maxScale = 2) {
  const area = Math.max(1, cssW * cssH)
  return Math.max(0.5, Math.min(dpr || 1, maxScale, Math.sqrt(maxPixels / area)))
}

export function clampIndex(i: number, n: number) {
  return Math.max(0, Math.min(n - 1, i))
}
