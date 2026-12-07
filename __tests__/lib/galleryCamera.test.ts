/**
 * 시안 A 전환: 맛보기를 열 때 회랑 카메라 쏠림(galleryCamera focus)과 카드 뒤집기(flipAngle).
 */
import {
  CARD_H,
  CARD_W,
  CARD_Y,
  FOV,
  PX,
  cameraDistance,
  flipAngle,
  galleryCamera,
  oneToOneCameraDistance,
  sideAlphaForFocus,
} from '@/lib/coverflow'
import { lookAt, mul, perspective, scaling, transformPoint, translation, viewport } from '@/lib/mat4'

/** 가운데 카드(정면)의 화면 위 모서리들 */
function centerCardOnScreen(cssW: number, cssH: number, focus: number, px = 0, py = 0) {
  const cam = galleryCamera(cssW / cssH, cssH, px, py, focus)
  const vp = mul(viewport(cssW, cssH), perspective(FOV, cssW / cssH, 0.1, 100), lookAt(cam.eye, cam.target, [0, 1, 0]))
  const model = mul(translation(0, CARD_Y, 0), translation((-CARD_W / 2) * PX, (CARD_H / 2) * PX, 0), scaling(PX, -PX, 1))
  const m = mul(vp, model)
  return {
    tl: transformPoint(m, 0, 0, 0),
    tr: transformPoint(m, CARD_W, 0, 0),
    bl: transformPoint(m, 0, CARD_H, 0),
    c: transformPoint(m, CARD_W / 2, CARD_H / 2, 0),
  }
}

describe('회랑 카메라', () => {
  it('focus 0은 원래 카메라(높이 0.55, 거리 cameraDistance)와 같다', () => {
    const cam = galleryCamera(2, 600, 0, 0, 0)
    expect(cam.eye).toEqual([0, 0.55, cameraDistance(2)])
    expect(cam.target).toEqual([0, 0.05, 0])
  })

  it('focus 1: 가운데 카드가 화면 가운데, 정면, CSS 1px = 화면 1px (넓은 화면)', () => {
    const { tl, tr, bl, c } = centerCardOnScreen(1600, 600, 1)
    expect(c[0]).toBeCloseTo(800, 0)
    expect(c[1]).toBeCloseTo(300, 0)
    expect(tr[0] - tl[0]).toBeCloseTo(CARD_W, 0)
    expect(bl[1] - tl[1]).toBeCloseTo(CARD_H, 0)
    expect(tr[1]).toBeCloseTo(tl[1], 3)
  })

  it('focus 1에서는 마우스 시차가 없다', () => {
    const a = galleryCamera(2, 600, 1, 1, 1)
    const b = galleryCamera(2, 600, 0, 0, 1)
    expect(a).toEqual(b)
  })

  it('좁은 화면(태블릿 세로)에서는 다가가서 카드가 커진다, 1:1보다 가깝지는 않다', () => {
    const before = centerCardOnScreen(800, 600, 0)
    const after = centerCardOnScreen(800, 600, 1)
    const w0 = before.tr[0] - before.tl[0]
    const w1 = after.tr[0] - after.tl[0]
    expect(w1).toBeGreaterThan(w0 * 1.3)
    expect(w1).toBeLessThanOrEqual(CARD_W + 0.5)
    expect(galleryCamera(800 / 600, 600, 0, 0, 1).eye[2]).toBeCloseTo(oneToOneCameraDistance(600))
  })

  it('쏠림은 단조롭게(앞으로만) 다가간다', () => {
    let prev = Infinity
    for (let f = 0; f <= 1.0001; f += 0.1) {
      const z = galleryCamera(800 / 600, 600, 0, 0, f).eye[2]
      expect(z).toBeLessThanOrEqual(prev + 1e-9)
      prev = z
    }
  })

  it('옆 카드는 쏠릴수록 흐려진다', () => {
    expect(sideAlphaForFocus(0)).toBe(1)
    expect(sideAlphaForFocus(1)).toBeCloseTo(0.35)
    expect(sideAlphaForFocus(0.5)).toBeLessThan(1)
  })
})

describe('카드 뒤집기', () => {
  it('처음·끝은 정면(0), 가운데는 옆면(±90°)', () => {
    expect(flipAngle(0)).toBe(0)
    expect(flipAngle(1)).toBeCloseTo(0)
    expect(Math.abs(flipAngle(0.5))).toBeCloseTo(Math.PI / 2)
    expect(Math.abs(flipAngle(0.4999))).toBeCloseTo(Math.PI / 2, 2)
  })
  it('뒷면은 보이지 않는다(|각| ≤ 90°)', () => {
    for (let t = 0; t <= 1; t += 0.01) expect(Math.abs(flipAngle(t))).toBeLessThanOrEqual(Math.PI / 2 + 1e-9)
  })
  it('범위 밖은 잘라 낸다', () => {
    expect(flipAngle(-1)).toBe(0)
    expect(flipAngle(2)).toBeCloseTo(0)
    expect(flipAngle(NaN)).toBe(0)
  })
})
