import {
  identity,
  lookAt,
  mul,
  perspective,
  rotationX,
  rotationY,
  scaling,
  transformPoint,
  translation,
  viewport,
} from '@/lib/mat4'

const close = (a: number[], b: number[], eps = 1e-4) =>
  a.forEach((v, i) => expect(v).toBeCloseTo(b[i], -Math.log10(eps)))

describe('mat4', () => {
  it('identity × M = M', () => {
    const m = translation(1, 2, 3)
    expect(Array.from(mul(identity(), m))).toEqual(Array.from(m))
  })

  it('곱하는 순서: mul(T, S)는 S 먼저, T 나중', () => {
    const p = transformPoint(mul(translation(10, 0, 0), scaling(2, 2, 2)), 1, 1, 1)
    close(p, [12, 2, 2])
  })

  it('rotationY(90°)는 +x를 -z로 돌린다 (오른손 좌표계)', () => {
    close(transformPoint(rotationY(Math.PI / 2), 1, 0, 0), [0, 0, -1])
  })

  it('rotationX(90°)는 +y를 +z(카메라 쪽)로 돌린다', () => {
    close(transformPoint(rotationX(Math.PI / 2), 0, 1, 0), [0, 0, 1])
  })

  it('카메라 정면의 원점은 화면(CSS px) 가운데로 간다', () => {
    const vp = mul(
      viewport(800, 600),
      perspective(Math.PI / 4, 800 / 600, 0.1, 100),
      lookAt([0, 0, 10], [0, 0, 0], [0, 1, 0]),
    )
    const [x, y] = transformPoint(vp, 0, 0, 0)
    expect(x).toBeCloseTo(400)
    expect(y).toBeCloseTo(300)
  })

  it('월드에서 위(+y)는 화면에서 위쪽(작은 y)이다', () => {
    const vp = mul(
      viewport(800, 600),
      perspective(Math.PI / 4, 800 / 600, 0.1, 100),
      lookAt([0, 0, 10], [0, 0, 0], [0, 1, 0]),
    )
    expect(transformPoint(vp, 0, 1, 0)[1]).toBeLessThan(300)
    expect(transformPoint(vp, 1, 0, 0)[0]).toBeGreaterThan(400)
  })

  it('DOMMatrix와 같은 열 우선 순서다 (translation이 12~14번)', () => {
    const m = translation(5, 6, 7)
    expect([m[12], m[13], m[14]]).toEqual([5, 6, 7])
  })
})
