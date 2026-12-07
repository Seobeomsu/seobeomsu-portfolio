'use client'
/**
 * 프로젝트 3D 회랑 (HTML-in-Canvas + WebGL2).
 *
 * - 카드는 <canvas content="drawable"> 안의 진짜 HTML이다. 브라우저가 카드를 배치하고,
 *   paint 이벤트 때 texElementSubImage2D로 카드 모습을 텍스처에 올려 3D 판에 붙인다.
 * - updateElementGeometry로 각 카드가 화면 어디에 그려졌는지 알려 주므로
 *   링크 클릭·탭 키 이동·화면 읽기 프로그램이 3D 위치 그대로 동작한다.
 * - 움직일 때만 다시 그린다(멈춰 있으면 GPU를 쓰지 않음). 그리기 버퍼는 최대 2배·4백만 픽셀.
 * - 컨텍스트는 페이지 WebGL 예산(lib/glPool, 최대 2개) 안에서만 갖는다(?proto=both에서 화면에서 먼 캔버스는 놓는다).
 * - 시안 A: 맛보기를 열고 닫으면 카드가 뒤집히며(FLIP_MS) 내용이 바뀌고, 카메라가 가운데 카드 정면(1:1)으로 다가간다.
 *   움직임 줄이기에서는 둘 다 즉시.
 * - 터치: 가로로 끌면 넘기기, 세로로 움직이면 끌기를 놓아 페이지 스크롤(touch-action: pan-y pinch-zoom). 시차는 마우스만.
 * - 무엇이든 실패하면(설정 중 예외, 컨텍스트 손실, 2.5초 안에 첫 그림이 안 나옴) onFail →
 *   부모가 기존 2D 그리드로 바꾼다.
 * - 화질 단계(lib/qualityTier): 움직이는 동안 프레임 간격 p90이 1초 넘게 24ms를 넘으면 한 단계 내린다.
 *   medium: MSAA 끔(컨텍스트 속성이라 캔버스를 한 번 새로 만든다)·배율 ≤1.25·반사 끔, low: 배율 1·굵은 격자만·옆 카드 2장,
 *   off: onFail → 2D. 세션 동안 다시 올리지 않는다.
 * - 바닥 격자 색은 CSS 변수 --color-signal을 읽는다(밝은 테마, NEXT_PUBLIC_ENABLE_THEME). 테마가 바뀌면 카드 텍스처도 다시 올린다.
 * - 부모(Projects)가 React.lazy로 불러온다 — 2D 방문자는 이 코드를 받지 않는다.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import type { Project } from '@/data/projects'
import ProjectCardBody, { cardFrameClass } from '@/components/ui/ProjectCardBody'
import { useContent } from '@/lib/locale'
import LiveCardBody from '@/components/ui/LiveCardBody'
import { liveDemoKind } from '@/lib/liveProto'
import {
  CARD_H,
  CARD_W,
  CARD_Y,
  FLIP_MS,
  FLOOR_Y,
  FOV,
  PX,
  backingScale,
  clampIndex,
  flipAngle,
  galleryCamera,
  placement,
  sideAlphaForFocus,
} from '@/lib/coverflow'
import { leaseGl, type GlLease } from '@/lib/glPool'
import { PAINT_STORM, frameGuard, rateGuard } from '@/lib/loopGuard'
import { type Mat4, lookAt, mul, perspective, rotationY, scaling, translation, viewport } from '@/lib/mat4'
import { frameMonitor, tierSettings } from '@/lib/qualityTier'
import { noteRenderer, reportSlow, useQualityTier } from '@/lib/qualityTierClient'
import { SIGNAL_FALLBACK, readCanvasColor, subscribeTheme } from '@/lib/theme'

interface Props {
  projects: Project[]
  onOpen: (project: Project) => void
  onFail: (reason: string) => void
  reducedMotion: boolean
  /** 시안 A(?proto=live): 가운데 카드에서 맛보기를 열 수 있다 */
  live?: boolean
  /** 상세 창이 떠 있는 동안 카드 맛보기의 움직임(반짝임·밭 시계)을 멈춘다 */
  paused?: boolean
}

const FIRST_PAINT_TIMEOUT_MS = 2500
const DRAG_CLICK_GUARD_MS = 300

const CARD_VS = `#version 300 es
in vec2 aPos;
uniform mat4 uMVP;
out vec2 vUv;
void main() {
  vUv = aPos;
  gl_Position = uMVP * vec4(aPos, 0.0, 1.0);
}`

const CARD_FS = `#version 300 es
precision mediump float;
in vec2 vUv;
uniform sampler2D uTex;
uniform float uDim;
uniform float uAlpha;
uniform float uReflect;
out vec4 outColor;
void main() {
  vec4 c = texture(uTex, vUv);
  float a = c.a * uAlpha;
  // 반사: 바닥에 닿는 쪽(카드 아래쪽, vUv.y=1)만 옅게 보이게
  if (uReflect > 0.5) a *= smoothstep(0.55, 1.0, vUv.y) * 0.16;
  outColor = vec4(c.rgb * uDim * a, a);
}`

const FLOOR_VS = `#version 300 es
in vec2 aPos;
uniform mat4 uVP;
uniform float uY;
out vec2 vXZ;
void main() {
  vXZ = aPos;
  gl_Position = uVP * vec4(aPos.x, uY, aPos.y, 1.0);
}`

const FLOOR_FS = `#version 300 es
precision mediump float;
in vec2 vXZ;
uniform float uOffset;
uniform vec3 uColor; // CSS --color-signal (어두운 테마 #3ee0d0)
uniform float uDetail; // 1: 잔 격자까지, 0: 굵은 격자만(화질 low)
out vec4 outColor;
float grid(vec2 p, float step) {
  vec2 g = abs(fract(p / step - 0.5) - 0.5) / fwidth(p / step);
  return 1.0 - min(min(g.x, g.y), 1.0);
}
void main() {
  vec2 p = vec2(vXZ.x + uOffset, vXZ.y);
  float line = grid(p, 2.5);
  if (uDetail > 0.5) line = max(grid(p, 0.5) * 0.35, line);
  float dist = length(vec2(vXZ.x * 0.55, vXZ.y + 1.0));
  float fade = 1.0 - smoothstep(2.0, 11.0, dist);
  float a = line * fade * 0.32;
  outColor = vec4(uColor * a, a);
}`

function compile(gl: WebGL2RenderingContext, type: number, src: string) {
  const s = gl.createShader(type)
  if (!s) throw new Error('createShader failed')
  gl.shaderSource(s, src)
  gl.compileShader(s)
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(s)
    gl.deleteShader(s)
    throw new Error('shader: ' + log)
  }
  return s
}

function program(gl: WebGL2RenderingContext, vsSrc: string, fsSrc: string) {
  const vs = compile(gl, gl.VERTEX_SHADER, vsSrc)
  let fs: WebGLShader
  try {
    fs = compile(gl, gl.FRAGMENT_SHADER, fsSrc)
  } catch (e) {
    gl.deleteShader(vs)
    throw e
  }
  const p = gl.createProgram()
  if (!p) throw new Error('createProgram failed')
  gl.attachShader(p, vs)
  gl.attachShader(p, fs)
  gl.bindAttribLocation(p, 0, 'aPos')
  gl.linkProgram(p)
  gl.detachShader(p, vs)
  gl.detachShader(p, fs)
  gl.deleteShader(vs)
  gl.deleteShader(fs)
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(p)
    gl.deleteProgram(p)
    throw new Error('link: ' + log)
  }
  return p
}

function quadVao(gl: WebGL2RenderingContext, data: number[]) {
  const vao = gl.createVertexArray()
  const buf = gl.createBuffer()
  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER, buf)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  gl.bindVertexArray(null)
  return { vao, buf }
}

interface TexInfo {
  tex: WebGLTexture
  w: number
  h: number
  ready: boolean
  /** 0단계를 새로 올렸고 축소용 밉맵은 아직 안 만듦 */
  mipDirty: boolean
  /** 마지막으로 브라우저에 알린 위치(같으면 다시 안 알림) */
  geomKey: string
}

// 카드 크기는 고정(CARD_W×CARD_H)이므로 요소 CSS px → 카드 로컬 변환도 고정이다.
// 요소 CSS px(원점 왼쪽 위, y 아래) → 카드 로컬(가운데 원점, y 위, 월드 단위)
const ELEM_TO_LOCAL = mul(translation((-CARD_W / 2) * PX, (CARD_H / 2) * PX, 0), scaling(PX, -PX, 1))
const UNIT_TO_ELEM = scaling(CARD_W, CARD_H, 1)
// 바닥 평면(y=FLOOR_Y)에 대한 거울상
const MIRROR = mul(translation(0, 2 * FLOOR_Y, 0), scaling(1, -1, 1))

export default function ProjectsGallery3D({ projects, onOpen, onFail, reducedMotion, live = false, paused = false }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const t = useContent().ui.gallery
  const cardRefs = useRef<(HTMLDivElement | null)[]>([])
  const prevBtnRef = useRef<HTMLButtonElement>(null)
  const nextBtnRef = useRef<HTMLButtonElement>(null)
  const [active, setActive] = useState(0)
  const [announce, setAnnounce] = useState(false)
  const activeRef = useRef(0)
  // 시안 A: 맛보기가 열린 카드(가운데 카드만), 캔버스가 화면에 보이는지(안 보이면 반짝임을 멈춘다)
  const [demoOpen, setDemoOpen] = useState<string | null>(null)
  const [onScreen, setOnScreen] = useState(false)

  // 화질 단계: 바뀌면 그리기 설정(ref)만 바꾸고 다시 그린다. MSAA는 컨텍스트 속성이라 바뀔 때만 캔버스를 새로 만든다(key·effect 의존성).
  // 이 컴포넌트는 브라우저에서만 그려지므로(정적 HTML은 2D) window를 바로 읽어도 된다.
  const tier = useQualityTier()
  const settings = tierSettings(tier)
  const settingsRef = useRef(settings)
  const onTierChangeRef = useRef<() => void>(() => {})
  const aa = settings.msaa && window.devicePixelRatio < 2
  useEffect(() => {
    settingsRef.current = tierSettings(tier)
    onTierChangeRef.current()
    if (tier === 'off') onFail('quality tier off')
  }, [tier, onFail])

  // 애니메이션·입력 상태(렌더마다 바뀌지 않도록 ref)
  const anim = useRef({
    current: 0,
    target: 0,
    vel: 0,
    px: 0, // 포인터 시차 목표
    py: 0,
    cx: 0, // 포인터 시차 현재
    cy: 0,
    dirty: true,
    dragging: false,
    dragMoved: false,
    dragStartX: 0,
    dragStartY: 0,
    dragStartCurrent: 0,
    dragEndAt: -Infinity,
    raf: 0,
    // 맛보기 쏠림(카메라) 목표·현재 0..1
    focusTarget: 0,
    focus: 0,
    // 카드 뒤집기: 어느 카드, 시작 시각, 가운데(내용 바꾸기)를 지났는지, 그때 할 일
    flip: null as null | { card: number; start: number; swapped: boolean; swap: () => void },
  })
  const requestFrameRef = useRef<() => void>(() => {})

  const n = projects.length

  const goTo = useCallback(
    (i: number, focus = false) => {
      const idx = clampIndex(i, n)
      const a = anim.current
      a.target = idx
      a.dirty = true
      // 다른 카드로 넘어가면 열려 있던 맛보기를 닫는다(가운데가 아닌 카드는 움직이지 않게). 뒤집기·쏠림도 바로 끝낸다
      if (idx !== activeRef.current) {
        setDemoOpen(null)
        a.flip = null
        a.focusTarget = 0
      }
      activeRef.current = idx
      setActive(idx)
      if (reducedMotion) a.current = idx
      requestFrameRef.current()
      if (focus) {
        const btn = cardRefs.current[idx]?.querySelector<HTMLElement>('[data-role="detail"]')
        btn?.focus({ preventScroll: true })
      }
    },
    [n, reducedMotion],
  )

  const demoOpenRef = useRef<string | null>(null)
  useEffect(() => {
    demoOpenRef.current = demoOpen
    // 닫힌 경로가 어디든(다른 카드로 넘김 등) 카메라 쏠림은 맛보기 상태를 따른다
    const a = anim.current
    if (!a.flip) a.focusTarget = demoOpen ? 1 : 0
    if (reducedMotion) a.focus = a.focusTarget
    a.dirty = true
    requestFrameRef.current()
  }, [demoOpen, reducedMotion])

  /** 맛보기 열기·닫기: 카드를 뒤집어 옆면일 때 내용을 바꾸고, 카메라를 가운데 카드로 쏠리게(움직임 줄이기면 즉시) */
  const toggleDemo = useCallback(
    (i: number, id: string) => {
      if (i !== activeRef.current) return
      const a = anim.current
      if (a.flip && !a.flip.swapped) return // 뒤집는 중 두 번 누름은 무시
      const opening = demoOpenRef.current !== id
      const swap = () => setDemoOpen(opening ? id : null)
      a.focusTarget = opening ? 1 : 0
      if (reducedMotion) {
        a.flip = null
        a.focus = a.focusTarget
        swap()
        return
      }
      const flip = { card: i, start: performance.now(), swapped: false, swap }
      a.flip = flip
      a.dirty = true
      requestFrameRef.current()
      // 그리기가 멈춰 있어도(컨텍스트를 놓은 상태 등) 내용은 반드시 바뀌게
      window.setTimeout(() => {
        if (!flip.swapped) {
          flip.swapped = true
          swap()
        }
        if (a.flip === flip && !glRunningRef.current) a.flip = null
      }, FLIP_MS / 2 + 120)
    },
    [reducedMotion],
  )
  const glRunningRef = useRef(false)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!live || !canvas || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver((entries) => setOnScreen(entries.some((e) => e.isIntersecting)))
    io.observe(canvas)
    return () => io.disconnect()
  }, [live, aa])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const st = anim.current
    let disposed = false
    let failed = false
    const failOnce = (why: string) => {
      if (failed || disposed) return
      failed = true
      cancelAnimationFrame(st.raf)
      onFail(why)
    }

    // 컨텍스트는 페이지 예산(lib/glPool, 최대 2개) 안에서만. 설정 중 예외는 onFail → 2D (React 루트가 통째로 내려가지 않게)
    let reportTo: GlLease | null = null
    const lease = leaseGl(canvas, {
      label: 'gallery',
      create: (c) =>
        c.getContext('webgl2', {
          alpha: true,
          premultipliedAlpha: true,
          antialias: aa,
          depth: false,
          powerPreference: 'low-power',
        }),
      start: (g) => {
        // 소프트웨어 렌더러면 단계가 off가 되고, 위 효과가 onFail → 2D
        noteRenderer(g)
        return setup(g, canvas)
      },
      onFail: failOnce,
    })
    reportTo = lease
    return () => {
      disposed = true
      lease.dispose()
    }

    function setup(g: WebGL2RenderingContext, canvas: HTMLCanvasElement) {
      const cardProg = program(g, CARD_VS, CARD_FS)
      const floorProg = program(g, FLOOR_VS, FLOOR_FS)
      const uCard = {
        mvp: g.getUniformLocation(cardProg, 'uMVP'),
        tex: g.getUniformLocation(cardProg, 'uTex'),
        dim: g.getUniformLocation(cardProg, 'uDim'),
        alpha: g.getUniformLocation(cardProg, 'uAlpha'),
        reflect: g.getUniformLocation(cardProg, 'uReflect'),
      }
      const uFloor = {
        vp: g.getUniformLocation(floorProg, 'uVP'),
        y: g.getUniformLocation(floorProg, 'uY'),
        offset: g.getUniformLocation(floorProg, 'uOffset'),
        color: g.getUniformLocation(floorProg, 'uColor'),
        detail: g.getUniformLocation(floorProg, 'uDetail'),
      }
      let floorColor = readCanvasColor('--color-signal', SIGNAL_FALLBACK)
      // 테마가 바뀌면: 격자 색을 다시 읽고, 카드 모습(CSS 변수 색)도 모두 다시 올린다
      let reuploadAll = false
      const unsubTheme = subscribeTheme(() => {
        floorColor = readCanvasColor('--color-signal', SIGNAL_FALLBACK)
        reuploadAll = true
        st.dirty = true
        requestFrameRef.current()
      })

      // 단위 사각형 (0..1), 카드 텍스처 좌표와 같다 (y=0이 카드 위쪽)
      const card = quadVao(g, [0, 0, 1, 0, 0, 1, 1, 1])
      // 반사는 바닥 쪽 45%만 보이므로 그 부분만 그린다
      const reflect = quadVao(g, [0, 0.55, 1, 0.55, 0, 1, 1, 1])
      const floor = quadVao(g, [-40, -30, 40, -30, -40, 8, 40, 8])

      const texs: TexInfo[] = projects.map(() => {
        const tex = g.createTexture()!
        g.bindTexture(g.TEXTURE_2D, tex)
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR)
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR)
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE)
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE)
        return { tex, w: 0, h: 0, ready: false, mipDirty: false, geomKey: '' }
      })

      // ── 캔버스 크기 ────────────────────────────────────────────
      let cssW = canvas.clientWidth
      let cssH = canvas.clientHeight
      const resize = () => {
        const scale = backingScale(window.devicePixelRatio, cssW, cssH, undefined, settingsRef.current.maxScale)
        const pw = Math.max(1, Math.round(cssW * scale))
        const ph = Math.max(1, Math.round(cssH * scale))
        if (canvas.width !== pw || canvas.height !== ph) {
          canvas.width = pw
          canvas.height = ph
        }
        st.dirty = true
        requestFrameRef.current()
      }
      const ro = new ResizeObserver((entries) => {
        for (const entry of entries) {
          cssW = entry.contentRect.width
          cssH = entry.contentRect.height
          resize()
        }
      })
      ro.observe(canvas)

      const upload = (i: number) => {
        const el = cardRefs.current[i]
        if (!el) return
        const size = canvas.getElementImageDefaultSize!(el)
        const w = Math.max(1, Math.ceil(size.width))
        const h = Math.max(1, Math.ceil(size.height))
        const t = texs[i]
        g.bindTexture(g.TEXTURE_2D, t.tex)
        if (t.w !== w || t.h !== h) {
          g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, w, h, 0, g.RGBA, g.UNSIGNED_BYTE, null)
          t.w = w
          t.h = h
        }
        g.texElementSubImage2D!(g.TEXTURE_2D, 0, 0, 0, el)
        // 새 0단계와 옛 밉맵이 섞이지 않게, 밉맵은 옆으로 갔을 때 다시 만든다
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR)
        t.mipDirty = true
        t.ready = true
      }

      const draw = () => {
        const a = st
        const q = settingsRef.current
        g.viewport(0, 0, canvas.width, canvas.height)
        g.clearColor(0, 0, 0, 0)
        g.clear(g.COLOR_BUFFER_BIT)
        g.enable(g.BLEND)
        g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA)

        const aspect = cssW / Math.max(1, cssH)
        const cam = galleryCamera(aspect, cssH, a.cx, a.cy, a.focus)
        const proj = perspective(FOV, aspect, 0.1, 100)
        const view = lookAt(cam.eye, cam.target, [0, 1, 0])
        const sideAlpha = sideAlphaForFocus(a.focus)
        const flip = a.flip
        const flipRot = flip ? flipAngle((performance.now() - flip.start) / FLIP_MS) : 0
        const vp = mul(proj, view)
        const toCss = viewport(cssW, cssH)

        // 바닥 격자
        g.useProgram(floorProg)
        g.uniformMatrix4fv(uFloor.vp, false, vp)
        g.uniform1f(uFloor.y, FLOOR_Y)
        g.uniform1f(uFloor.offset, -a.current * 0.9)
        g.uniform3f(uFloor.color, floorColor[0], floorColor[1], floorColor[2])
        g.uniform1f(uFloor.detail, q.floorDetail ? 1 : 0)
        g.bindVertexArray(floor.vao)
        g.drawArrays(g.TRIANGLE_STRIP, 0, 4)

        // 카드: 먼 것부터 (깊이 버퍼 없이 순서로 가린다)
        const order = projects
          .map((_, i) => i)
          .sort((i, j) => Math.abs(j - a.current) - Math.abs(i - a.current))

        g.useProgram(cardProg)
        g.uniform1i(uCard.tex, 0)
        g.activeTexture(g.TEXTURE0)

        const models: (Mat4 | null)[] = projects.map(() => null)
        // 반사는 화질 high에서만
        for (const pass of q.reflections ? (['reflect', 'card'] as const) : (['card'] as const)) {
          g.bindVertexArray(pass === 'reflect' ? reflect.vao : card.vao)
          g.uniform1f(uCard.reflect, pass === 'reflect' ? 1 : 0)
          for (const i of order) {
            const tx = texs[i]
            if (!tx.ready) continue
            const d = i - a.current
            const p = placement(d, q.visibleSide)
            if (p.alpha <= 0.001) continue
            g.bindTexture(g.TEXTURE_2D, tx.tex)
            if (tx.mipDirty && Math.abs(d) > 0.3) {
              g.generateMipmap(g.TEXTURE_2D)
              g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR)
              tx.mipDirty = false
            }
            const rot = p.rot + (flip && flip.card === i ? flipRot : 0)
            let model = mul(translation(p.x, CARD_Y, p.z), rotationY(rot), ELEM_TO_LOCAL)
            if (pass === 'reflect') model = mul(MIRROR, model)
            else models[i] = model
            g.uniformMatrix4fv(uCard.mvp, false, mul(vp, model, UNIT_TO_ELEM))
            g.uniform1f(uCard.dim, p.dim)
            // 맛보기에 쏠리면 옆 카드는 흐리게 (가운데에서 한 장 이상 떨어진 만큼)
            g.uniform1f(uCard.alpha, p.alpha * (1 + (sideAlpha - 1) * Math.min(Math.abs(d), 1)))
            g.drawArrays(g.TRIANGLE_STRIP, 0, 4)
          }
        }
        g.bindVertexArray(null)

        // 클릭·포커스·화면 읽기용 위치. 먼 것부터 → 가까운 카드가 위에 온다. 같으면 다시 안 알림.
        for (const i of order) {
          const el = cardRefs.current[i]
          if (!el) continue
          const t = texs[i]
          const m = models[i]
          if (!m || placement(i - a.current, q.visibleSide).alpha < 0.5) {
            if (t.geomKey !== 'cleared') {
              canvas.clearElementGeometry!(el)
              t.geomKey = 'cleared'
            }
            continue
          }
          const full = mul(toCss, vp, m)
          const key = Array.from(full, (v) => v.toFixed(3)).join(',')
          if (key !== t.geomKey) {
            canvas.updateElementGeometry!(el, { canvasTransform: DOMMatrix.fromFloat32Array(full) })
            t.geomKey = key
          }
        }
      }

      // 안전망(lib/loopGuard): paint 폭주나 입력 없이 끝나지 않는 rAF 루프 → 2D로
      const paints = rateGuard(PAINT_STORM.max, PAINT_STORM.windowMs)
      const frames = frameGuard()

      const onPaint = (ev: Event) => {
        if (!paints.hit(performance.now())) {
          failOnce('paint event storm')
          return
        }
        try {
          const changed = (ev as CanvasPaintEvent).changedElements ?? []
          if (reuploadAll || texs.some((t) => !t.ready)) {
            reuploadAll = false
            projects.forEach((_, i) => upload(i))
          } else {
            for (const el of changed) {
              const i = cardRefs.current.findIndex((c) => c === el || (c && c.contains(el)))
              if (i >= 0) upload(i)
            }
          }
          draw()
          reportTo?.report(
            texs.map((t) => ({ w: t.w, h: t.h, mip: !t.mipDirty && t.ready })),
            { w: canvas.width, h: canvas.height, msaa: aa },
          )
        } catch (e) {
          failOnce(String(e))
        }
      }
      canvas.addEventListener('paint', onPaint)

      // ── 움직임: 바뀐 게 있을 때만 paint 요청 ──────────────────────
      let running = false
      // 화질: 움직이는 동안의 프레임 간격(rAF 사이)을 잰다. 루프가 멈추면 다시 센다
      const monitor = frameMonitor()
      onTierChangeRef.current = () => {
        monitor.reset()
        resize()
      }
      const step = () => {
        const a = st
        if (failed) {
          running = false
          return
        }
        const slow = monitor.frame(performance.now())
        if (slow !== null) reportSlow('gallery', slow)
        // 끄는 동안은 손가락이 멈춰 있어도 도는 게 정상이라 세지 않는다
        if (!a.dragging && !frames.frame()) {
          running = false
          failOnce('frame loop did not settle')
          return
        }
        let moving = false
        if (!a.dragging) {
          if (reducedMotion) {
            if (a.current !== a.target) a.dirty = true
            a.current = a.target
            a.vel = 0
          } else {
            const k = 0.085
            const damp = 0.72
            a.vel = (a.vel + (a.target - a.current) * k) * damp
            a.current += a.vel
            if (Math.abs(a.target - a.current) < 0.0005 && Math.abs(a.vel) < 0.0005) {
              a.current = a.target
              a.vel = 0
            } else moving = true
          }
        }
        if (!reducedMotion) {
          a.cx += (a.px - a.cx) * 0.08
          a.cy += (a.py - a.cy) * 0.08
          if (Math.abs(a.px - a.cx) > 0.001 || Math.abs(a.py - a.cy) > 0.001) moving = true
        }
        // 맛보기 쏠림: 카메라를 부드럽게 (움직임 줄이기면 즉시)
        const df = a.focusTarget - a.focus
        if (reducedMotion || Math.abs(df) < 0.002) {
          if (a.focus !== a.focusTarget) {
            a.focus = a.focusTarget
            a.dirty = true
          }
        } else {
          a.focus += df * 0.14
          moving = true
        }
        // 카드 뒤집기: 옆면(가운데)을 지날 때 내용을 바꾸고, 끝나면 멈춘다
        if (a.flip) {
          const t = (performance.now() - a.flip.start) / FLIP_MS
          if (t >= 0.5 && !a.flip.swapped) {
            a.flip.swapped = true
            a.flip.swap()
          }
          if (t >= 1) {
            a.flip = null
            a.dirty = true
          } else moving = true
        }
        if (moving || a.dirty) {
          a.dirty = false
          try {
            canvas.requestPaint!()
          } catch (e) {
            failOnce(String(e))
            running = false
            return
          }
        }
        if (moving || a.dragging) a.raf = requestAnimationFrame(step)
        else {
          running = false
          frames.reset()
          monitor.reset()
        }
      }
      requestFrameRef.current = () => {
        frames.progress() // 입력·상태 변화 = 진전
        if (running || failed) return
        running = true
        st.raf = requestAnimationFrame(step)
      }
      glRunningRef.current = true

      const onLost = (e: Event) => {
        e.preventDefault()
        failOnce('webgl context lost')
      }
      canvas.addEventListener('webglcontextlost', onLost)

      // 화면에 보였는데도 첫 그림이 안 나오면(브라우저 버그·API 변화) 2D로
      let watchdog = 0
      const io = new IntersectionObserver((entries) => {
        if (!entries.some((e) => e.isIntersecting)) return
        io.disconnect()
        watchdog = window.setTimeout(() => {
          if (!texs.every((t) => t.ready)) failOnce('no paint event within timeout')
        }, FIRST_PAINT_TIMEOUT_MS)
      })
      io.observe(canvas)

      canvas.requestPaint!()

      return () => {
        cancelAnimationFrame(st.raf)
        running = false
        requestFrameRef.current = () => {}
        onTierChangeRef.current = () => {}
        unsubTheme()
        glRunningRef.current = false
        clearTimeout(watchdog)
        io.disconnect()
        ro.disconnect()
        canvas.removeEventListener('paint', onPaint)
        canvas.removeEventListener('webglcontextlost', onLost)
        texs.forEach((t) => g.deleteTexture(t.tex))
        for (const q of [card, reflect, floor]) {
          g.deleteBuffer(q.buf)
          g.deleteVertexArray(q.vao)
        }
        g.deleteProgram(cardProg)
        g.deleteProgram(floorProg)
        // 그리기 버퍼를 바로 놓아 준다 (2D↔3D를 여러 번 바꿔도 GPU 메모리가 쌓이지 않게).
        // StrictMode 재실행 때는 새 ResizeObserver가 크기를 되돌린다.
        canvas.width = 1
        canvas.height = 1
      }
    }
  }, [projects, onFail, reducedMotion, aa])

  // ── 입력 ──────────────────────────────────────────────────────
  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const a = anim.current
    // 시차는 마우스만 (터치로 끄는 동안 카메라가 같이 흔들리지 않게)
    const mouse = e.pointerType === 'mouse'
    if (!reducedMotion && mouse) {
      const rect = e.currentTarget.getBoundingClientRect()
      a.px = ((e.clientX - rect.left) / rect.width - 0.5) * 2
      a.py = ((e.clientY - rect.top) / rect.height - 0.5) * -2
    }
    if (a.dragging) {
      const dx = e.clientX - a.dragStartX
      const dy = e.clientY - a.dragStartY
      // 터치·펜: 가로보다 세로로 먼저 움직이면 넘기기가 아니라 페이지 스크롤 → 끌기를 놓는다
      if (!a.dragMoved && !mouse && Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx)) {
        a.dragging = false
        return
      }
      if (!a.dragMoved && Math.abs(dx) > 8) {
        a.dragMoved = true
        // 실제로 끌기 시작한 뒤에만 포인터를 붙잡는다(누르자마자 잡으면 카드 클릭이 캔버스로 가 버림)
        try {
          e.currentTarget.setPointerCapture(e.pointerId)
        } catch {
          /* 무시 */
        }
      }
      if (a.dragMoved) {
        const next = Math.max(-0.4, Math.min(n - 0.6, a.dragStartCurrent - dx / 170))
        if (next !== a.current) {
          a.current = next
          a.dirty = true
        }
      }
    }
    if ((!reducedMotion && mouse) || a.dragging) requestFrameRef.current()
  }
  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    const a = anim.current
    a.dragging = true
    a.dragMoved = false
    a.dragStartX = e.clientX
    a.dragStartY = e.clientY
    a.dragStartCurrent = a.current
    requestFrameRef.current()
  }
  const endDrag = () => {
    const a = anim.current
    if (!a.dragging) return
    a.dragging = false
    if (a.dragMoved) {
      a.dragEndAt = performance.now()
      goTo(Math.round(a.current))
    }
    requestFrameRef.current()
  }
  const onPointerLeave = () => {
    anim.current.px = 0
    anim.current.py = 0
    endDrag()
  }

  const onCardClickCapture = (i: number) => (e: React.MouseEvent) => {
    const a = anim.current
    // 끌기 직후의 클릭은 무시 (안드로이드에서는 클릭이 늦게 와서 시간으로 막는다)
    if (performance.now() - a.dragEndAt < DRAG_CLICK_GUARD_MS) {
      e.preventDefault()
      e.stopPropagation()
      return
    }
    if (i !== activeRef.current) {
      // 마우스·터치로 옆 카드를 누르면 먼저 가운데로 가져온다(링크가 바로 열리지 않게).
      // 키보드·화면 읽기 프로그램의 클릭(detail === 0)은 막지 않는다.
      if (e.detail > 0) {
        e.preventDefault()
        e.stopPropagation()
      }
      goTo(i)
    }
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
    // 맛보기 입력창에서 ← → Home End는 글자 사이 이동이고, 별지도·도구 탭은 그 키를 스스로 쓴다(회랑을 넘기지 않는다)
    if ((e.target as HTMLElement).closest?.('input, textarea, select, [contenteditable="true"], [data-own-keys]')) return
    const map: Record<string, number> = {
      ArrowRight: activeRef.current + 1,
      ArrowLeft: activeRef.current - 1,
      Home: 0,
      End: n - 1,
    }
    if (!(e.key in map)) return
    e.preventDefault()
    setAnnounce(true)
    goTo(map[e.key], true)
  }

  const step = (delta: number) => {
    const idx = clampIndex(activeRef.current + delta, n)
    setAnnounce(true)
    goTo(idx)
    // 끝에 닿아 버튼이 비활성되면 반대쪽 버튼으로 포커스를 옮긴다
    if (idx === 0 && delta < 0) nextBtnRef.current?.focus()
    if (idx === n - 1 && delta > 0) prevBtnRef.current?.focus()
  }

  const current = projects[active]

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={t.regionLabel}
      onKeyDown={onKeyDown}
      className="relative"
    >
      <div className="relative">
        <canvas
          // MSAA를 끌 때(화질 high → medium) 새 캔버스 = 새 컨텍스트 (안티에일리어싱은 만든 뒤 못 바꾼다)
          key={aa ? 'aa' : 'plain'}
          ref={canvasRef}
          content="drawable"
          onPointerMove={onPointerMove}
          onPointerDown={onPointerDown}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onPointerLeave={onPointerLeave}
          style={{ touchAction: 'pan-y pinch-zoom' }}
          className="block w-full h-[600px] cursor-grab active:cursor-grabbing select-none"
        >
          {projects.map((project, i) => (
            <div
              key={project.id}
              ref={(el) => {
                cardRefs.current[i] = el
              }}
              drawable=""
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} / ${n}: ${project.title}`}
              onFocusCapture={() => {
                if (activeRef.current !== i) goTo(i)
              }}
              onClickCapture={onCardClickCapture(i)}
              onClick={() => onOpen(project)}
              style={{ width: CARD_W, height: CARD_H, boxSizing: 'border-box' }}
              className={`absolute left-0 top-0 cursor-pointer rounded-md p-5 border flex flex-col overflow-hidden transition-colors ${cardFrameClass(project, true)}`}
            >
              {/* 탭 키는 가운데 카드 안에서만 멈춘다. 다른 카드는 ← → 키·버튼으로 넘긴다 */}
              {live && liveDemoKind(project.id) ? (
                <LiveCardBody
                  project={project}
                  index={i}
                  compact
                  tabbable={i === active}
                  open={demoOpen === project.id && i === active}
                  onToggle={() => toggleDemo(i, project.id)}
                  animate={demoOpen === project.id && i === active && onScreen && !reducedMotion && !paused}
                />
              ) : (
                <ProjectCardBody project={project} index={i} compact tabbable={i === active} />
              )}
            </div>
          ))}
        </canvas>
        {/* 양 끝을 배경색으로 흐리게 */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-ink to-transparent"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-ink to-transparent"
        />
      </div>

      {/* 조작 줄 */}
      <div className="max-w-6xl mx-auto px-6 sm:px-10 lg:px-0 mt-2 flex flex-wrap items-center justify-center gap-4 font-mono text-[12px]">
        <button
          ref={prevBtnRef}
          type="button"
          onClick={() => step(-1)}
          disabled={active === 0}
          aria-label={t.prevLabel}
          className="text-fg-dim border border-line-2 px-3 py-1.5 rounded-sm hover:border-signal/40 hover:text-signal disabled:opacity-30 disabled:pointer-events-none transition-colors"
        >
          <span aria-hidden>←</span> {t.prev}
        </button>
        <span className="text-muted tabular-nums" aria-live={announce ? 'polite' : 'off'} aria-atomic="true">
          <span className="text-signal">{String(active + 1).padStart(2, '0')}</span> / {String(n).padStart(2, '0')}
          <span className="sr-only">: {current?.title}</span>
        </span>
        <button
          ref={nextBtnRef}
          type="button"
          onClick={() => step(1)}
          disabled={active === n - 1}
          aria-label={t.nextLabel}
          className="text-fg-dim border border-line-2 px-3 py-1.5 rounded-sm hover:border-signal/40 hover:text-signal disabled:opacity-30 disabled:pointer-events-none transition-colors"
        >
          {t.next} <span aria-hidden>→</span>
        </button>
      </div>
      {/* 점: 마우스용 바로가기(키보드·화면 읽기는 이전/다음 버튼과 ← → 키) */}
      <div className="mt-3 flex flex-wrap justify-center gap-1.5" aria-hidden>
        {projects.map((p, i) => (
          <span
            key={p.id}
            onClick={() => goTo(i)}
            title={p.title}
            className={`h-1.5 rounded-full cursor-pointer transition-all ${
              i === active ? 'w-6 bg-signal' : p.draft ? 'w-1.5 bg-amber/50' : 'w-1.5 bg-line-2 hover:bg-fg-dim'
            }`}
          />
        ))}
      </div>
    </div>
  )
}
