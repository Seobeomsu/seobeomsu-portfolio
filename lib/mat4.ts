/** WebGL용 4x4 행렬 (열 우선, Float32Array). DOMMatrix.fromFloat32Array와 같은 순서다. */
export type Mat4 = Float32Array<ArrayBuffer>

export function identity(): Mat4 {
  const m = new Float32Array(16)
  m[0] = m[5] = m[10] = m[15] = 1
  return m
}

export function multiply(a: Mat4, b: Mat4): Mat4 {
  const out = new Float32Array(16)
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      let sum = 0
      for (let k = 0; k < 4; k++) sum += a[k * 4 + r] * b[c * 4 + k]
      out[c * 4 + r] = sum
    }
  }
  return out
}

export function mul(...ms: Mat4[]): Mat4 {
  return ms.reduce((acc, m) => multiply(acc, m))
}

export function perspective(fovy: number, aspect: number, near: number, far: number): Mat4 {
  const f = 1 / Math.tan(fovy / 2)
  const m = new Float32Array(16)
  m[0] = f / aspect
  m[5] = f
  m[10] = (far + near) / (near - far)
  m[11] = -1
  m[14] = (2 * far * near) / (near - far)
  return m
}

type Vec3 = [number, number, number]

export function lookAt(eye: Vec3, center: Vec3, up: Vec3): Mat4 {
  let zx = eye[0] - center[0]
  let zy = eye[1] - center[1]
  let zz = eye[2] - center[2]
  let len = Math.hypot(zx, zy, zz) || 1
  zx /= len
  zy /= len
  zz /= len
  let xx = up[1] * zz - up[2] * zy
  let xy = up[2] * zx - up[0] * zz
  let xz = up[0] * zy - up[1] * zx
  len = Math.hypot(xx, xy, xz) || 1
  xx /= len
  xy /= len
  xz /= len
  const yx = zy * xz - zz * xy
  const yy = zz * xx - zx * xz
  const yz = zx * xy - zy * xx
  const m = new Float32Array(16)
  m[0] = xx; m[1] = yx; m[2] = zx
  m[4] = xy; m[5] = yy; m[6] = zy
  m[8] = xz; m[9] = yz; m[10] = zz
  m[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2])
  m[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2])
  m[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2])
  m[15] = 1
  return m
}

export function translation(x: number, y: number, z: number): Mat4 {
  const m = identity()
  m[12] = x
  m[13] = y
  m[14] = z
  return m
}

export function scaling(x: number, y: number, z: number): Mat4 {
  const m = identity()
  m[0] = x
  m[5] = y
  m[10] = z
  return m
}

export function rotationY(rad: number): Mat4 {
  const c = Math.cos(rad)
  const s = Math.sin(rad)
  const m = identity()
  m[0] = c
  m[2] = -s
  m[8] = s
  m[10] = c
  return m
}

/** X축 회전 (양수면 위쪽이 화면 쪽으로 — 오른손 좌표계) */
export function rotationX(rad: number): Mat4 {
  const c = Math.cos(rad)
  const s = Math.sin(rad)
  const m = identity()
  m[5] = c
  m[6] = s
  m[9] = -s
  m[10] = c
  return m
}

/** 클립 좌표 → 캔버스 CSS px (원점 왼쪽 위, y는 아래로) */
export function viewport(cssW: number, cssH: number): Mat4 {
  const m = identity()
  m[0] = cssW / 2
  m[5] = -cssH / 2
  m[12] = cssW / 2
  m[13] = cssH / 2
  return m
}

/** 점 변환(동차 나눗셈 포함) */
export function transformPoint(m: Mat4, x: number, y: number, z: number): [number, number, number] {
  const w = m[3] * x + m[7] * y + m[11] * z + m[15]
  return [
    (m[0] * x + m[4] * y + m[8] * z + m[12]) / w,
    (m[1] * x + m[5] * y + m[9] * z + m[13]) / w,
    (m[2] * x + m[6] * y + m[10] * z + m[14]) / w,
  ]
}
