'use client'
/**
 * 시안 B — 설계도 공간의 공용 3D 캔버스 (HTML-in-Canvas + WebGL2).
 * ProjectsGallery3D와 같은 방식이다:
 * - 패널은 <canvas content="drawable"> 안의 진짜 HTML. paint 이벤트에서 바뀐 패널만 texElementSubImage2D로 올린다.
 * - updateElementGeometry로 패널이 그려진 자리를 알려 주므로 클릭·탭 이동·화면 읽기가 그대로 된다.
 * - 스크롤·포인터로 장면이 바뀔 때만, 그리고 화면에 보일 때만(IntersectionObserver) 다시 그린다.
 * - 그리기 버퍼는 lib/coverflow의 backingScale 상한(최대 2배·4백만 픽셀)을 따른다.
 * - 실패(WebGL2 없음, 설정·그리기 중 예외, 컨텍스트 손실, 보였는데 2.5초 안에 첫 그림 없음) → onFail.
 * - 페이지 예산(lib/glPool: 일하는 캔버스 최대 2개) 안에서만 그린다. 밀려나면 GPU 자원을 모두 놓고(컨텍스트는 잃게 하지 않음),
 *   다시 가까워지면 같은 컨텍스트로 다시 세운다.
 * - 안전망(lib/loopGuard): paint 폭주, 입력 없이 끝나지 않는 rAF 루프 → onFail(2D).
 * - 첫 그림이 나올 때까지는 캔버스 위를 배경색 막(veil)으로 덮었다가 걷는다(2D → 3D로 바뀔 때 빈 화면이 번쩍이지 않게).
 *   막은 캔버스 밖의 형제 요소라 텍스처를 다시 올리지 않는다. 부모는 position:relative여야 한다.
 * 장면(카메라·패널 놓임새)은 lib/blueprintSpace의 순수 함수가 정한다.
 * - 화질 단계(lib/qualityTier, 회랑과 페이지 전체가 함께 씀): 움직이는 동안 프레임 간격 p90이 1초 넘게 24ms를 넘으면 한 단계 내린다.
 *   medium: MSAA 끔(캔버스를 한 번 새로 만든다)·배율 ≤1.25, low: 배율 1·굵은 격자만, off: onFail → 2D.
 * - 바닥 격자 색은 CSS 변수 --color-signal(밝은 테마 대응). 테마가 바뀌면 패널 텍스처도 다시 올린다.
 * - 히어로·경력 섹션이 React.lazy로 불러온다 — 2D 방문자는 이 코드를 받지 않는다.
 */
import { useEffect, useRef, type HTMLAttributes, type ReactNode } from 'react'
import { frameMonitor, tierSettings } from '@/lib/qualityTier'
import { noteRenderer, reportSlow, useQualityTier } from '@/lib/qualityTierClient'
import { SIGNAL_FALLBACK, readCanvasColor, subscribeTheme } from '@/lib/theme'
import { backingScale } from '@/lib/coverflow'
import { leaseGl, type GlLease } from '@/lib/glPool'
import { PAINT_STORM, frameGuard, rateGuard } from '@/lib/loopGuard'
import {
  FLOOR_Y,
  SPACE_FOV,
  farToNear,
  panelModel,
  type PanelSize,
  type SceneFrame,
  type SceneInput,
} from '@/lib/blueprintSpace'
import { lookAt, mul, perspective, scaling, transformPoint, viewport } from '@/lib/mat4'

export interface SpacePanel {
  key: string
  /** CSS px 고정 너비 (높이는 내용대로) */
  width: number
  className?: string
  attrs?: HTMLAttributes<HTMLDivElement>
  node: ReactNode
}

interface Props {
  /** 페이지 WebGL 예산 로그에 쓰는 이름 */
  label: string
  panels: SpacePanel[]
  /** 진행도·포인터·크기 → 카메라와 패널 놓임새 (모듈 수준 함수나 useCallback으로 고정) */
  scene: (input: SceneInput) => SceneFrame
  /** 지금 스크롤 진행도 0..1 (고정된 함수) */
  progressOf: (canvas: HTMLCanvasElement) => number
  /** 진행도가 바뀔 때 (캔버스 밖 2D 장식 조정용, 고정된 함수) */
  onProgress?: (progress: number) => void
  onFail: (reason: string) => void
  className?: string
}

const FIRST_PAINT_TIMEOUT_MS = 2500

/** 확인용 ?noveil — SpaceCanvas는 브라우저에서 3D가 켜진 뒤에만 그려지므로 window를 바로 읽어도 된다 */
const noVeil = () => {
  try {
    return new URLSearchParams(window.location.search).has('noveil')
  } catch {
    return false
  }
}

const PANEL_VS = `#version 300 es
in vec2 aPos;
uniform mat4 uMVP;
out vec2 vUv;
void main() {
  vUv = aPos;
  gl_Position = uMVP * vec4(aPos, 0.0, 1.0);
}`

const PANEL_FS = `#version 300 es
precision mediump float;
in vec2 vUv;
uniform sampler2D uTex;
out vec4 outColor;
void main() {
  outColor = texture(uTex, vUv);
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

// 설계도 바닥: 0.5 간격 잔 격자 + 2.5 간격 굵은 격자, 가운데서 멀수록 흐려짐. 시간 축 선(선택).
const FLOOR_FS = `#version 300 es
precision mediump float;
in vec2 vXZ;
uniform float uAlpha;
uniform vec2 uCenter;
uniform vec4 uLine; // x0, x1, z, 켜짐(0/1)
uniform vec3 uColor; // CSS --color-signal (어두운 테마 #3ee0d0)
uniform float uDetail; // 1: 잔 격자까지, 0: 굵은 격자만(화질 low)
out vec4 outColor;
float grid(vec2 p, float step) {
  vec2 g = abs(fract(p / step - 0.5) - 0.5) / fwidth(p / step);
  return 1.0 - min(min(g.x, g.y), 1.0);
}
void main() {
  float line = grid(vXZ, 2.5);
  if (uDetail > 0.5) line = max(grid(vXZ, 0.5) * 0.35, line);
  float dist = length((vXZ - uCenter) * vec2(0.5, 1.0));
  float fade = 1.0 - smoothstep(2.5, 12.0, dist);
  float a = line * fade * 0.3;
  vec3 teal = uColor;
  vec3 col = teal * a;
  if (uLine.w > 0.5) {
    float dz = abs(vXZ.y - uLine.z) / max(fwidth(vXZ.y), 1e-4);
    float inX = smoothstep(uLine.x, uLine.x + 1.5, vXZ.x) * (1.0 - smoothstep(uLine.y - 1.5, uLine.y, vXZ.x));
    float la = (1.0 - min(dz / 1.5, 1.0)) * inX * 0.9;
    col = max(col, teal * la);
    a = max(a, la);
  }
  outColor = vec4(col * uAlpha, a * uAlpha);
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
  /** 밉맵이 지금 0단계와 맞는지 */
  mipFresh: boolean
  /** 지금 밉맵 필터를 쓰는지 */
  mipOn: boolean
  geomKey: string
}

export default function SpaceCanvas({ label, panels, scene, progressOf, onProgress, onFail, className }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const veilRef = useRef<HTMLDivElement>(null)
  const panelRefs = useRef<(HTMLDivElement | null)[]>([])
  const widthsKey = panels.map((p) => p.width).join(',')

  // 화질 단계 (ProjectsGallery3D와 같은 방식). 이 컴포넌트는 브라우저에서만 그려진다
  const tier = useQualityTier()
  const settingsRef = useRef(tierSettings(tier))
  const onTierChangeRef = useRef<() => void>(() => {})
  const aa = tierSettings(tier).msaa && window.devicePixelRatio < 2
  useEffect(() => {
    settingsRef.current = tierSettings(tier)
    onTierChangeRef.current()
    if (tier === 'off') onFail('quality tier off')
  }, [tier, onFail])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const widths = widthsKey.split(',').map(Number)
    let disposed = false
    let failed = false
    let raf = 0
    const failOnce = (why: string) => {
      if (failed || disposed) return
      failed = true
      cancelAnimationFrame(raf)
      onFail(why)
    }

    // 페이지 예산(lib/glPool, 일하는 캔버스 최대 2개) 안에서만 그린다. 밀려나면 setup의 정리 함수가 GPU 자원을 모두 놓는다.
    let reportTo: GlLease | null = null
    const lease = leaseGl(canvas, {
      label,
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
      const panelProg = program(g, PANEL_VS, PANEL_FS)
      const floorProg = program(g, FLOOR_VS, FLOOR_FS)
      const uPanel = {
        mvp: g.getUniformLocation(panelProg, 'uMVP'),
        tex: g.getUniformLocation(panelProg, 'uTex'),
      }
      const uFloor = {
        vp: g.getUniformLocation(floorProg, 'uVP'),
        y: g.getUniformLocation(floorProg, 'uY'),
        alpha: g.getUniformLocation(floorProg, 'uAlpha'),
        center: g.getUniformLocation(floorProg, 'uCenter'),
        line: g.getUniformLocation(floorProg, 'uLine'),
        color: g.getUniformLocation(floorProg, 'uColor'),
        detail: g.getUniformLocation(floorProg, 'uDetail'),
      }
      let floorColor = readCanvasColor('--color-signal', SIGNAL_FALLBACK)
      let reuploadAll = false
      const quad = quadVao(g, [0, 0, 1, 0, 0, 1, 1, 1])
      const floor = quadVao(g, [-60, -40, 60, -40, -60, 14, 60, 14])

      // 비스듬히 선 패널의 글자가 뭉개지지 않게 (있으면)
      const aniso = g.getExtension('EXT_texture_filter_anisotropic')
      const maxAniso = aniso ? Math.min(8, g.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT) as number) : 0

      const texs: TexInfo[] = widths.map(() => {
        const tex = g.createTexture()!
        g.bindTexture(g.TEXTURE_2D, tex)
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR)
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR)
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE)
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE)
        if (aniso && maxAniso > 1) g.texParameterf(g.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, maxAniso)
        return { tex, w: 0, h: 0, ready: false, mipFresh: false, mipOn: false, geomKey: '' }
      })

      const st = {
        progress: progressOf(canvas),
        px: 0,
        py: 0,
        cx: 0,
        cy: 0,
        visible: false,
        dirty: true,
        running: false,
        everVisible: false,
      }
      onProgress?.(st.progress)

      // ── 크기 ─────────────────────────────────────────────────
      let cssW = canvas.clientWidth
      let cssH = canvas.clientHeight
      let scale = backingScale(window.devicePixelRatio, cssW, cssH, undefined, settingsRef.current.maxScale)
      const sizes = (): PanelSize[] =>
        widths.map((w, i) => {
          const el = panelRefs.current[i]
          return { w: el?.offsetWidth || w, h: el?.offsetHeight || 200 }
        })
      const resizeBacking = () => {
        scale = backingScale(window.devicePixelRatio, cssW, cssH, undefined, settingsRef.current.maxScale)
        const pw = Math.max(1, Math.round(cssW * scale))
        const ph = Math.max(1, Math.round(cssH * scale))
        if (canvas.width !== pw || canvas.height !== ph) {
          canvas.width = pw
          canvas.height = ph
        }
      }
      const ro = new ResizeObserver((entries) => {
        for (const entry of entries) {
          if (entry.target !== canvas) continue
          cssW = entry.contentRect.width
          cssH = entry.contentRect.height
          resizeBacking()
        }
        // 캔버스나 패널 크기가 바뀌면 다시 그린다
        st.dirty = true
        requestFrame()
      })
      ro.observe(canvas)
      panelRefs.current.forEach((el) => el && ro.observe(el))

      const upload = (i: number) => {
        const el = panelRefs.current[i]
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
        // 옛 밉맵과 섞이지 않게: 필요해지면 다시 만든다
        if (t.mipOn) {
          g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR)
          t.mipOn = false
        }
        t.mipFresh = false
        t.ready = true
      }

      const draw = () => {
        g.viewport(0, 0, canvas.width, canvas.height)
        g.clearColor(0, 0, 0, 0)
        g.clear(g.COLOR_BUFFER_BIT)
        g.enable(g.BLEND)
        g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA)

        const sz = sizes()
        const frame = scene({ progress: st.progress, px: st.cx, py: st.cy, cssW, cssH, sizes: sz })
        const aspect = cssW / Math.max(1, cssH)
        const proj = perspective(SPACE_FOV, aspect, 0.1, 200)
        const view = lookAt(frame.camera.eye, frame.camera.target, [0, 1, 0])
        const vp = mul(proj, view)
        const toCss = viewport(cssW, cssH)

        if (frame.floorAlpha > 0.003) {
          g.useProgram(floorProg)
          g.uniformMatrix4fv(uFloor.vp, false, vp)
          g.uniform1f(uFloor.y, FLOOR_Y)
          g.uniform1f(uFloor.alpha, frame.floorAlpha)
          g.uniform2f(uFloor.center, frame.camera.target[0], frame.camera.target[2])
          const l = frame.line
          g.uniform4f(uFloor.line, l ? l.x0 : 0, l ? l.x1 : 0, l ? l.z : 0, l ? 1 : 0)
          g.uniform3f(uFloor.color, floorColor[0], floorColor[1], floorColor[2])
          g.uniform1f(uFloor.detail, settingsRef.current.floorDetail ? 1 : 0)
          g.bindVertexArray(floor.vao)
          g.drawArrays(g.TRIANGLE_STRIP, 0, 4)
        }

        const order = farToNear(frame.poses, frame.camera.eye)
        g.useProgram(panelProg)
        g.uniform1i(uPanel.tex, 0)
        g.activeTexture(g.TEXTURE0)
        g.bindVertexArray(quad.vao)
        for (const i of order) {
          const t = texs[i]
          const el = panelRefs.current[i]
          if (!t.ready || !el) continue
          const model = panelModel(frame.poses[i], sz[i])
          const full = mul(toCss, vp, model)

          // 화면에서 많이 작아지면(텍스처 픽셀 > 화면 픽셀×1.4) 밉맵, 아니면 선명한 LINEAR
          const [ax, ay] = transformPoint(full, 0, 0, 0)
          const [bx, by] = transformPoint(full, sz[i].w, 0, 0)
          const screenPx = Math.hypot(bx - ax, by - ay) * scale
          const wantMip = screenPx > 0 && t.w / screenPx > 1.4
          g.bindTexture(g.TEXTURE_2D, t.tex)
          if (wantMip && !t.mipFresh) {
            g.generateMipmap(g.TEXTURE_2D)
            t.mipFresh = true
          }
          if (wantMip !== t.mipOn) {
            g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, wantMip ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR)
            t.mipOn = wantMip
          }

          g.uniformMatrix4fv(uPanel.mvp, false, mul(vp, model, scaling(sz[i].w, sz[i].h, 1)))
          g.drawArrays(g.TRIANGLE_STRIP, 0, 4)
        }
        g.bindVertexArray(null)

        // 클릭·포커스·화면 읽기용 위치. 먼 것부터 → 가까운 패널이 위. 같으면 다시 안 알림.
        for (const i of order) {
          const el = panelRefs.current[i]
          if (!el) continue
          const t = texs[i]
          const full = mul(toCss, vp, panelModel(frame.poses[i], sz[i]))
          const key = Array.from(full, (v) => v.toFixed(3)).join(',')
          if (key !== t.geomKey) {
            canvas.updateElementGeometry!(el, { canvasTransform: DOMMatrix.fromFloat32Array(full) })
            t.geomKey = key
          }
        }
      }

      // 안전망: paint 폭주(프레임당 여러 번)나 입력 없이 끝나지 않는 rAF 루프 → 2D로
      const paints = rateGuard(PAINT_STORM.max, PAINT_STORM.windowMs)
      const frames = frameGuard()
      let veilRaf = 0

      const onPaint = (ev: Event) => {
        if (!paints.hit(performance.now())) {
          failOnce('paint event storm')
          return
        }
        try {
          const changed = (ev as CanvasPaintEvent).changedElements ?? []
          if (reuploadAll || texs.some((t) => !t.ready)) {
            reuploadAll = false
            texs.forEach((_, i) => upload(i))
          } else {
            for (const el of changed) {
              const i = panelRefs.current.findIndex((c) => c === el || (c && c.contains(el)))
              if (i >= 0) upload(i)
            }
          }
          draw()
          // 막 걷기는 paint 처리 밖(다음 프레임)에서 한 번만 — 렌더링 단계 안에서 문서 스타일을 바꾸지 않게
          const veil = veilRef.current
          if (veil && !veilRaf && veil.style.opacity !== '0' && texs.every((t) => t.ready)) {
            veilRaf = requestAnimationFrame(() => {
              veil.style.opacity = '0'
            })
          }
          reportTo?.report(
            texs.map((t) => ({ w: t.w, h: t.h, mip: t.mipFresh })),
            { w: canvas.width, h: canvas.height, msaa: aa },
          )
        } catch (e) {
          failOnce(String(e))
        }
      }
      canvas.addEventListener('paint', onPaint)

      // ── 움직임: 보일 때, 바뀐 게 있을 때만 paint 요청 ──────────────
      // 화질: 움직이는 동안의 프레임 간격(rAF 사이)을 잰다. 루프가 멈추면 다시 센다
      const monitor = frameMonitor()
      const step = () => {
        raf = 0
        if (!st.visible || failed) {
          st.running = false
          frames.reset()
          monitor.reset()
          return
        }
        if (!frames.frame()) {
          st.running = false
          failOnce('frame loop did not settle')
          return
        }
        const slow = monitor.frame(performance.now())
        if (slow !== null) reportSlow(label, slow)
        let moving = false
        const p = progressOf(canvas)
        if (Math.abs(p - st.progress) > 1e-4) {
          st.progress = p
          st.dirty = true
          onProgress?.(p)
        }
        st.cx += (st.px - st.cx) * 0.08
        st.cy += (st.py - st.cy) * 0.08
        if (Math.abs(st.px - st.cx) > 0.001 || Math.abs(st.py - st.cy) > 0.001) moving = true
        else {
          st.cx = st.px
          st.cy = st.py
        }
        if (moving || st.dirty) {
          st.dirty = false
          try {
            canvas.requestPaint!()
          } catch (e) {
            failOnce(String(e))
            st.running = false
            return
          }
        }
        if (moving) raf = requestAnimationFrame(step)
        else {
          st.running = false
          frames.reset()
          monitor.reset()
        }
      }
      function requestFrame() {
        frames.progress() // 스크롤·포인터·크기 변화 = 진전
        if (st.running || failed || !st.visible) return
        st.running = true
        raf = requestAnimationFrame(step)
      }
      onTierChangeRef.current = () => {
        monitor.reset()
        resizeBacking()
        st.dirty = true
        requestFrame()
      }
      // 테마가 바뀌면: 격자 색을 다시 읽고 패널 모습(CSS 변수 색)도 모두 다시 올린다
      const unsubTheme = subscribeTheme(() => {
        floorColor = readCanvasColor('--color-signal', SIGNAL_FALLBACK)
        reuploadAll = true
        st.dirty = true
        requestFrame()
      })

      const onScroll = () => requestFrame()
      window.addEventListener('scroll', onScroll, { passive: true })

      const onPointerMove = (e: PointerEvent) => {
        if (e.pointerType !== 'mouse') return
        const rect = canvas.getBoundingClientRect()
        st.px = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2
        st.py = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * -2
        requestFrame()
      }
      const onPointerLeave = () => {
        st.px = 0
        st.py = 0
        requestFrame()
      }
      canvas.addEventListener('pointermove', onPointerMove)
      canvas.addEventListener('pointerleave', onPointerLeave)

      const onLost = (e: Event) => {
        e.preventDefault()
        failOnce('webgl context lost')
      }
      canvas.addEventListener('webglcontextlost', onLost)

      // 화면에 들어올 때만 그린다. 처음 보였는데 첫 그림이 안 나오면(브라우저 버그·API 변화) 2D로
      let watchdog = 0
      const io = new IntersectionObserver((entries) => {
        const vis = entries[entries.length - 1]?.isIntersecting ?? false
        st.visible = vis
        if (!vis) {
          cancelAnimationFrame(raf)
          raf = 0
          st.running = false
          return
        }
        st.dirty = true
        requestFrame()
        if (!st.everVisible) {
          st.everVisible = true
          watchdog = window.setTimeout(() => {
            if (!texs.every((t) => t.ready)) failOnce('no paint event within timeout')
          }, FIRST_PAINT_TIMEOUT_MS)
        }
      })
      io.observe(canvas)

      canvas.requestPaint!()

      return () => {
        cancelAnimationFrame(raf)
        cancelAnimationFrame(veilRaf)
        onTierChangeRef.current = () => {}
        unsubTheme()
        st.running = false
        st.visible = false
        clearTimeout(watchdog)
        io.disconnect()
        ro.disconnect()
        window.removeEventListener('scroll', onScroll)
        canvas.removeEventListener('pointermove', onPointerMove)
        canvas.removeEventListener('pointerleave', onPointerLeave)
        canvas.removeEventListener('paint', onPaint)
        canvas.removeEventListener('webglcontextlost', onLost)
        texs.forEach((t) => g.deleteTexture(t.tex))
        for (const q of [quad, floor]) {
          g.deleteBuffer(q.buf)
          g.deleteVertexArray(q.vao)
        }
        g.deleteProgram(panelProg)
        g.deleteProgram(floorProg)
        // 그리기 버퍼를 바로 놓아 준다(1×1 — 0×0 drawable 캔버스는 피한다). 다시 시작하면 새 ResizeObserver가 크기를 되돌린다
        canvas.width = 1
        canvas.height = 1
      }
    }
  }, [label, widthsKey, scene, progressOf, onProgress, onFail, aa])

  return (
    <>
    {/* MSAA를 끌 때(화질 high → medium) 새 캔버스 = 새 컨텍스트 */}
    <canvas key={aa ? 'aa' : 'plain'} ref={canvasRef} content="drawable" className={className}>
      {panels.map((p, i) => (
        <div
          key={p.key}
          ref={(el) => {
            panelRefs.current[i] = el
          }}
          drawable=""
          {...p.attrs}
          style={{ width: p.width, boxSizing: 'border-box' }}
          className={`absolute left-0 top-0 ${p.className ?? ''}`}
        >
          {p.node}
        </div>
      ))}
    </canvas>
    {/* 확인용 ?noveil: 막 없이(원래 시안 B와 같게) */}
    {!noVeil() && <div
      ref={veilRef}
      aria-hidden
      data-space-veil=""
      className="pointer-events-none absolute inset-0 bg-ink transition-opacity duration-500 ease-out motion-reduce:transition-none"
      style={{ opacity: 1 }}
    />}
    </>
  )
}
