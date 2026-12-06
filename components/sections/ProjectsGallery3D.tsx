'use client'
/**
 * 프로젝트 3D 회랑 (HTML-in-Canvas + WebGL2).
 *
 * - 카드는 <canvas content="drawable"> 안의 진짜 HTML이다. 브라우저가 카드를 배치하고,
 *   paint 이벤트 때 texElementSubImage2D로 카드 모습을 텍스처에 올려 3D 판에 붙인다.
 * - updateElementGeometry로 각 카드가 화면 어디에 그려졌는지 알려 주므로
 *   링크 클릭·탭 키 이동·화면 읽기 프로그램이 3D 위치 그대로 동작한다.
 * - 움직일 때만 다시 그린다(멈춰 있으면 GPU를 쓰지 않음).
 * - 무엇이든 실패하면 onFail → 부모가 기존 2D 그리드로 바꾼다.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import type { Project } from '@/data/projects'
import ProjectCardBody, { cardFrameClass } from '@/components/ui/ProjectCardBody'
import {
  type Mat4,
  lookAt,
  mul,
  perspective,
  rotationY,
  scaling,
  translation,
  viewport,
} from '@/lib/mat4'

interface Props {
  projects: Project[]
  onOpen: (project: Project) => void
  onFail: (reason: string) => void
  reducedMotion: boolean
}

// ── 장면 상수 (월드 단위: 카드 1px = 0.01) ─────────────────────────
const CARD_W = 340 // CSS px
const CARD_H = 430 // CSS px
const PX = 0.01 // CSS px → 월드 단위
const CENTER_GAP = 3.05 // 가운데 카드와 첫 옆 카드 사이
const SPACING = 1.25 // 옆 카드끼리 간격
const SIDE_ANGLE = (58 * Math.PI) / 180
const SIDE_DEPTH = 1.5
const VISIBLE = 3.6 // 가운데에서 이 거리(카드 수)까지 보인다
const CARD_Y = 0.25
const FLOOR_Y = CARD_Y - (CARD_H * PX) / 2 - 0.04
const FOV = (38 * Math.PI) / 180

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
out vec4 outColor;
float grid(vec2 p, float step) {
  vec2 g = abs(fract(p / step - 0.5) - 0.5) / fwidth(p / step);
  return 1.0 - min(min(g.x, g.y), 1.0);
}
void main() {
  vec2 p = vec2(vXZ.x + uOffset, vXZ.y);
  float minor = grid(p, 0.5) * 0.35;
  float major = grid(p, 2.5);
  float line = max(minor, major);
  float dist = length(vec2(vXZ.x * 0.55, vXZ.y + 1.0));
  float fade = 1.0 - smoothstep(2.0, 11.0, dist);
  float a = line * fade * 0.32;
  vec3 teal = vec3(0.243, 0.878, 0.816);
  outColor = vec4(teal * a, a);
}`

function compile(gl: WebGL2RenderingContext, type: number, src: string) {
  const s = gl.createShader(type)
  if (!s) throw new Error('createShader failed')
  gl.shaderSource(s, src)
  gl.compileShader(s)
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    throw new Error('shader: ' + gl.getShaderInfoLog(s))
  }
  return s
}

function program(gl: WebGL2RenderingContext, vs: string, fs: string) {
  const p = gl.createProgram()
  if (!p) throw new Error('createProgram failed')
  gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs))
  gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs))
  gl.bindAttribLocation(p, 0, 'aPos')
  gl.linkProgram(p)
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    throw new Error('link: ' + gl.getProgramInfoLog(p))
  }
  return p
}

/** 카드 i가 가운데(current)에서 d만큼 떨어졌을 때의 놓임새 */
function placement(d: number) {
  const a = Math.min(Math.abs(d), 1)
  const sign = Math.sign(d)
  const x = sign * (a * CENTER_GAP + Math.max(0, Math.abs(d) - 1) * SPACING)
  const rot = -sign * a * SIDE_ANGLE
  const z = -a * SIDE_DEPTH - Math.max(0, Math.abs(d) - 1) * 0.15
  const alpha = 1 - Math.min(Math.max((Math.abs(d) - (VISIBLE - 1)) / 1, 0), 1)
  const dim = 1 - 0.42 * a
  return { x, z, rot, alpha, dim }
}

interface TexInfo {
  tex: WebGLTexture
  w: number
  h: number
  ready: boolean
}

export default function ProjectsGallery3D({ projects, onOpen, onFail, reducedMotion }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const cardRefs = useRef<(HTMLDivElement | null)[]>([])
  const [active, setActive] = useState(0)
  const activeRef = useRef(0)

  // 애니메이션 상태(렌더마다 바뀌지 않도록 ref)
  const anim = useRef({
    current: 0,
    target: 0,
    vel: 0,
    px: 0, // 포인터 시차 목표
    py: 0,
    cx: 0, // 포인터 시차 현재
    cy: 0,
    dragging: false,
    dragMoved: false,
    dragStartX: 0,
    dragStartCurrent: 0,
    raf: 0,
  })
  const requestFrameRef = useRef<() => void>(() => {})

  const goTo = useCallback(
    (i: number, focus = false) => {
      const n = projects.length
      const idx = Math.max(0, Math.min(n - 1, i))
      anim.current.target = idx
      activeRef.current = idx
      setActive(idx)
      if (reducedMotion) anim.current.current = idx
      requestFrameRef.current()
      if (focus) {
        const btn = cardRefs.current[idx]?.querySelector<HTMLElement>('[data-role="detail"]')
        btn?.focus({ preventScroll: true })
      }
    },
    [projects.length, reducedMotion],
  )

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const st = anim.current
    const failOnce = (why: string) => {
      cancelAnimationFrame(st.raf)
      onFail(why)
    }

    let gl: WebGL2RenderingContext | null = null
    try {
      gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true })
    } catch {
      gl = null
    }
    if (!gl || typeof gl.texElementSubImage2D !== 'function') {
      failOnce('webgl2 or texElementSubImage2D unavailable')
      return
    }
    const g = gl

    let cardProg: WebGLProgram, floorProg: WebGLProgram
    try {
      cardProg = program(g, CARD_VS, CARD_FS)
      floorProg = program(g, FLOOR_VS, FLOOR_FS)
    } catch (e) {
      failOnce(String(e))
      return
    }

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
    }

    // 단위 사각형 (0..1), 카드 텍스처 좌표와 같다 (y=0이 카드 위쪽)
    const quadVao = g.createVertexArray()
    g.bindVertexArray(quadVao)
    const quadBuf = g.createBuffer()
    g.bindBuffer(g.ARRAY_BUFFER, quadBuf)
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), g.STATIC_DRAW)
    g.enableVertexAttribArray(0)
    g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0)

    const floorVao = g.createVertexArray()
    g.bindVertexArray(floorVao)
    const floorBuf = g.createBuffer()
    g.bindBuffer(g.ARRAY_BUFFER, floorBuf)
    g.bufferData(
      g.ARRAY_BUFFER,
      new Float32Array([-40, -30, 40, -30, -40, 8, 40, 8]),
      g.STATIC_DRAW,
    )
    g.enableVertexAttribArray(0)
    g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0)
    g.bindVertexArray(null)

    const texs: TexInfo[] = projects.map(() => {
      const tex = g.createTexture()!
      g.bindTexture(g.TEXTURE_2D, tex)
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR)
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR)
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE)
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE)
      return { tex, w: 0, h: 0, ready: false }
    })

    // ── 캔버스 크기: 기기 픽셀과 맞춘다 ──────────────────────────
    let cssW = canvas.clientWidth
    let cssH = canvas.clientHeight
    const resize = (pw: number, ph: number, w: number, h: number) => {
      cssW = w
      cssH = h
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw
        canvas.height = ph
      }
      requestFrameRef.current()
    }
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const box = entry.contentRect
        const dp = entry.devicePixelContentBoxSize?.[0]
        const pw = dp ? dp.inlineSize : Math.round(box.width * window.devicePixelRatio)
        const ph = dp ? dp.blockSize : Math.round(box.height * window.devicePixelRatio)
        resize(pw, ph, box.width, box.height)
      }
    })
    try {
      ro.observe(canvas, { box: 'device-pixel-content-box' })
    } catch {
      ro.observe(canvas)
    }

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
      g.generateMipmap(g.TEXTURE_2D)
      t.ready = true
    }

    const draw = () => {
      const a = anim.current
      g.viewport(0, 0, canvas.width, canvas.height)
      g.clearColor(0, 0, 0, 0)
      g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT)
      g.enable(g.BLEND)
      g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA)

      const aspect = cssW / Math.max(1, cssH)
      // 세로로 카드가 잘 들어오고, 가로로 양옆 두 장씩은 보이도록 거리를 고른다
      const halfH = 3.15
      const halfW = 6.4
      const t = Math.tan(FOV / 2)
      const dist = Math.max(halfH / t, halfW / (t * aspect))
      const eye: [number, number, number] = [a.cx * 0.7, 0.55 + a.cy * 0.35, dist]
      const proj = perspective(FOV, aspect, 0.1, 100)
      const view = lookAt(eye, [a.cx * 0.25, 0.05, 0], [0, 1, 0])
      const vp = mul(proj, view)
      const toCss = viewport(cssW, cssH)

      // 바닥 격자 (깊이 쓰기 없음)
      g.disable(g.DEPTH_TEST)
      g.useProgram(floorProg)
      g.uniformMatrix4fv(uFloor.vp, false, vp)
      g.uniform1f(uFloor.y, FLOOR_Y)
      g.uniform1f(uFloor.offset, -a.current * 0.9)
      g.bindVertexArray(floorVao)
      g.drawArrays(g.TRIANGLE_STRIP, 0, 4)

      // 카드: 먼 것부터
      const order = projects
        .map((_, i) => i)
        .sort((i, j) => Math.abs(j - a.current) - Math.abs(i - a.current))

      g.useProgram(cardProg)
      g.uniform1i(uCard.tex, 0)
      g.activeTexture(g.TEXTURE0)
      g.bindVertexArray(quadVao)

      const models: (Mat4 | null)[] = projects.map(() => null)

      for (const pass of ['reflect', 'card'] as const) {
        for (const i of order) {
          const el = cardRefs.current[i]
          const tx = texs[i]
          if (!el || !tx.ready) continue
          const d = i - a.current
          const p = placement(d)
          if (p.alpha <= 0.001) continue
          const w = el.offsetWidth || CARD_W
          const h = el.offsetHeight || CARD_H
          // 요소 CSS px(원점 왼쪽 위) → 카드 로컬(가운데 원점, y 위로)
          const elemToLocal = mul(translation((-w / 2) * PX, (h / 2) * PX, 0), scaling(PX, -PX, 1))
          const place = mul(translation(p.x, CARD_Y, p.z), rotationY(p.rot))
          let model = mul(place, elemToLocal)
          if (pass === 'reflect') {
            // 바닥 평면(y=FLOOR_Y)에 대한 거울상
            const mirror = mul(translation(0, 2 * FLOOR_Y, 0), scaling(1, -1, 1))
            model = mul(mirror, model)
          } else {
            models[i] = model
          }
          const mvp = mul(vp, model, scaling(w, h, 1))
          g.uniformMatrix4fv(uCard.mvp, false, mvp)
          g.uniform1f(uCard.dim, p.dim)
          g.uniform1f(uCard.alpha, p.alpha)
          g.uniform1f(uCard.reflect, pass === 'reflect' ? 1 : 0)
          g.bindTexture(g.TEXTURE_2D, tx.tex)
          g.drawArrays(g.TRIANGLE_STRIP, 0, 4)
        }
      }
      g.bindVertexArray(null)

      // 클릭·포커스·화면 읽기용 위치 알려 주기. 먼 것부터 → 가까운 카드가 위에 온다.
      for (const i of order) {
        const el = cardRefs.current[i]
        if (!el) continue
        const m = models[i]
        if (!m || placement(i - a.current).alpha < 0.5) {
          canvas.clearElementGeometry!(el)
          continue
        }
        const canvasTransform = DOMMatrix.fromFloat32Array(mul(toCss, vp, m))
        canvas.updateElementGeometry!(el, { canvasTransform })
      }
    }

    const onPaint = (ev: Event) => {
      try {
        const changed = (ev as CanvasPaintEvent).changedElements ?? []
        const first = texs.some((t) => !t.ready)
        if (first) {
          projects.forEach((_, i) => upload(i))
        } else {
          for (const el of changed) {
            const i = cardRefs.current.findIndex((c) => c === el || (c && c.contains(el)))
            if (i >= 0) upload(i)
          }
        }
        draw()
      } catch (e) {
        failOnce(String(e))
      }
    }
    canvas.addEventListener('paint', onPaint)

    // ── 움직임: 움직이는 동안만 매 프레임 paint 요청 ───────────────
    let running = false
    const step = () => {
      const a = anim.current
      let moving = false
      if (!a.dragging) {
        if (reducedMotion) {
          a.current = a.target
          a.vel = 0
        } else {
          // 임계 감쇠 스프링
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
      canvas.requestPaint!()
      if (moving || a.dragging) {
        a.raf = requestAnimationFrame(step)
      } else {
        running = false
      }
    }
    requestFrameRef.current = () => {
      if (running) return
      running = true
      st.raf = requestAnimationFrame(step)
    }

    const onLost = (e: Event) => {
      e.preventDefault()
      failOnce('webgl context lost')
    }
    canvas.addEventListener('webglcontextlost', onLost)

    canvas.requestPaint!()

    return () => {
      cancelAnimationFrame(st.raf)
      running = false
      requestFrameRef.current = () => {}
      ro.disconnect()
      canvas.removeEventListener('paint', onPaint)
      canvas.removeEventListener('webglcontextlost', onLost)
      texs.forEach((t) => g.deleteTexture(t.tex))
      g.deleteBuffer(quadBuf)
      g.deleteBuffer(floorBuf)
      g.deleteVertexArray(quadVao)
      g.deleteVertexArray(floorVao)
      g.deleteProgram(cardProg)
      g.deleteProgram(floorProg)
    }
  }, [projects, onFail, reducedMotion])

  // ── 입력 ──────────────────────────────────────────────────────
  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const a = anim.current
    const rect = e.currentTarget.getBoundingClientRect()
    if (!reducedMotion) {
      a.px = ((e.clientX - rect.left) / rect.width - 0.5) * 2
      a.py = ((e.clientY - rect.top) / rect.height - 0.5) * -2
    }
    if (a.dragging) {
      const dx = e.clientX - a.dragStartX
      if (Math.abs(dx) > 8) a.dragMoved = true
      if (a.dragMoved) {
        const n = projects.length
        a.current = Math.max(-0.4, Math.min(n - 0.6, a.dragStartCurrent - dx / 170))
      }
    }
    requestFrameRef.current()
  }
  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    const a = anim.current
    a.dragging = true
    a.dragMoved = false
    a.dragStartX = e.clientX
    a.dragStartCurrent = a.current
    requestFrameRef.current()
  }
  const endDrag = () => {
    const a = anim.current
    if (!a.dragging) return
    a.dragging = false
    if (a.dragMoved) {
      goTo(Math.round(a.current))
      // 드래그 끝의 click은 무시하되, 다음 클릭까지 막지는 않게 곧 푼다
      setTimeout(() => {
        a.dragMoved = false
      }, 0)
    }
    requestFrameRef.current()
  }
  const onPointerLeave = () => {
    anim.current.px = 0
    anim.current.py = 0
    endDrag()
  }

  // 옆 카드를 누르면 먼저 가운데로 가져온다(링크가 바로 열리지 않게)
  const onCardClickCapture = (i: number) => (e: React.MouseEvent) => {
    if (anim.current.dragMoved) {
      e.preventDefault()
      e.stopPropagation()
      anim.current.dragMoved = false
      return
    }
    if (i !== activeRef.current) {
      e.preventDefault()
      e.stopPropagation()
      goTo(i)
    }
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      goTo(activeRef.current + 1, true)
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      goTo(activeRef.current - 1, true)
    } else if (e.key === 'Home') {
      e.preventDefault()
      goTo(0, true)
    } else if (e.key === 'End') {
      e.preventDefault()
      goTo(projects.length - 1, true)
    }
  }

  const n = projects.length
  const current = projects[active]

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="프로젝트 3D 회랑"
      onKeyDown={onKeyDown}
      className="relative"
    >
      <div className="relative">
        <canvas
          ref={canvasRef}
          content="drawable"
          onPointerMove={onPointerMove}
          onPointerDown={onPointerDown}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onPointerLeave={onPointerLeave}
          className="block w-full h-[600px] cursor-grab active:cursor-grabbing touch-pan-y select-none"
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
              <ProjectCardBody project={project} index={i} compact />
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
          type="button"
          onClick={() => goTo(active - 1, true)}
          disabled={active === 0}
          aria-label="이전 프로젝트"
          className="text-fg-dim border border-line-2 px-3 py-1.5 rounded-sm hover:border-signal/40 hover:text-signal disabled:opacity-30 disabled:pointer-events-none transition-colors"
        >
          ← 이전
        </button>
        <span className="text-muted tabular-nums" aria-live="polite">
          <span className="text-signal">{String(active + 1).padStart(2, '0')}</span> /{' '}
          {String(n).padStart(2, '0')}
          <span className="sr-only">: {current?.title}</span>
        </span>
        <button
          type="button"
          onClick={() => goTo(active + 1, true)}
          disabled={active === n - 1}
          aria-label="다음 프로젝트"
          className="text-fg-dim border border-line-2 px-3 py-1.5 rounded-sm hover:border-signal/40 hover:text-signal disabled:opacity-30 disabled:pointer-events-none transition-colors"
        >
          다음 →
        </button>
      </div>
      <div className="mt-3 flex flex-wrap justify-center gap-1.5" aria-hidden>
        {projects.map((p, i) => (
          <button
            key={p.id}
            type="button"
            tabIndex={-1}
            onClick={() => goTo(i)}
            title={p.title}
            className={`h-1.5 rounded-full transition-all ${
              i === active ? 'w-6 bg-signal' : p.draft ? 'w-1.5 bg-amber/50' : 'w-1.5 bg-line-2 hover:bg-fg-dim'
            }`}
          />
        ))}
      </div>
    </div>
  )
}
