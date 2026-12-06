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

/** 가운데(current)에서 d장 떨어진 카드의 놓임새 */
export function placement(d: number): Placement {
  const ad = Math.abs(d)
  const a = Math.min(ad, 1)
  const sign = Math.sign(d)
  const x = sign * (a * CENTER_GAP + Math.max(0, ad - 1) * SPACING)
  const rot = -sign * a * SIDE_ANGLE
  const z = -a * SIDE_DEPTH - Math.max(0, ad - 1) * 0.15
  const alpha = 1 - Math.min(Math.max(ad - (VISIBLE - 1), 0), 1)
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

/**
 * 그리기 버퍼 배율. 기기 픽셀 비율을 따르되 최대 2배, 전체 4백만 픽셀을 넘지 않게 줄인다
 * (4K·고배율 화면이나 내장 그래픽에서 메모리·발열을 막기 위함).
 */
export function backingScale(dpr: number, cssW: number, cssH: number, maxPixels = 4_000_000) {
  const area = Math.max(1, cssW * cssH)
  return Math.max(0.5, Math.min(dpr || 1, 2, Math.sqrt(maxPixels / area)))
}

export function clampIndex(i: number, n: number) {
  return Math.max(0, Math.min(n - 1, i))
}
