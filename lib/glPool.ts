/**
 * 페이지 전체의 WebGL 컨텍스트 관리 (브라우저 전용). 규칙은 lib/glBudget.ts의 순수 함수가 정한다.
 *
 * 각 3D 캔버스(히어로·회랑·타임라인)는 leaseGl()로 등록한다. 예산(최대 2개) 안에 들면 start()가 불리고,
 * 밀려나면 정리 함수를 부른 뒤 WEBGL_lose_context.loseContext()로 컨텍스트를 놓는다(그리기 버퍼·텍스처 해제).
 * 다시 예산에 들면 restoreContext() → 'webglcontextrestored' → start()를 다시 부른다.
 * 일부러 놓은 손실은 실패로 치지 않는다. 진짜 손실(드라이버 재시작 등)은 start() 안의 리스너가 실패로 처리한다.
 *
 * 화면에서 얼마나 가까운지는 IntersectionObserver 두 개(보임 / 위아래 한 화면 안)로 본다.
 */
import { MAX_LIVE_CONTEXTS, allocateContexts, estimateGpuBytes, formatMB, type TexSize } from '@/lib/glBudget'

const RESTORE_TIMEOUT_MS = 2500
const NEAR_MARGIN = '100% 0px'
const DEV = process.env.NODE_ENV === 'development'

interface Entry {
  id: string
  label: string
  order: number
  visible: boolean
  near: boolean
  held: boolean
  bytes: number
  grant: () => void
  revoke: () => void
}

const entries = new Map<string, Entry>()
let seq = 0
let rebalancing = false
let again = false
let lastLog = ''

function rebalance() {
  if (rebalancing) {
    again = true
    return
  }
  rebalancing = true
  try {
    do {
      again = false
      const want = allocateContexts([...entries.values()], MAX_LIVE_CONTEXTS)
      // 먼저 놓고 나서 준다 → 어느 순간에도 MAX_LIVE_CONTEXTS를 넘지 않는다
      for (const e of [...entries.values()]) {
        if (e.held && !want.has(e.id)) {
          e.held = false
          e.bytes = 0
          e.revoke()
        }
      }
      for (const e of [...entries.values()]) {
        if (!e.held && want.has(e.id) && entries.has(e.id)) {
          e.held = true
          e.grant()
        }
      }
    } while (again)
  } finally {
    rebalancing = false
  }
  devLog()
}

function devLog() {
  if (!DEV) return
  const live = [...entries.values()].filter((e) => e.held)
  const total = live.reduce((s, e) => s + e.bytes, 0)
  const line = `live ${live.length}/${MAX_LIVE_CONTEXTS}: ${live.map((e) => `${e.label} ~${formatMB(e.bytes)}`).join(', ') || '없음'} · 합계 ~${formatMB(total)}`
  if (line === lastLog) return
  lastLog = line
  console.info(`[gl-budget] ${line}`)
}

/** 테스트·디버그용: 지금 컨텍스트를 가진 캔버스 이름 */
export function liveGlLabels(): string[] {
  return [...entries.values()].filter((e) => e.held).map((e) => e.label)
}

export interface GlLeaseOptions {
  /** 로그에 쓰는 이름 */
  label: string
  /** 처음 한 번 컨텍스트 만들기 */
  create: (canvas: HTMLCanvasElement) => WebGL2RenderingContext | null
  /** 컨텍스트로 장면을 세우고 정리 함수를 돌려준다. 예외 → onFail */
  start: (gl: WebGL2RenderingContext) => () => void
  onFail: (reason: string) => void
}

export interface GlLease {
  /** 개발 모드 메모리 로그용: 지금 텍스처·그리기 버퍼 크기 */
  report: (textures: TexSize[], backing: { w: number; h: number; msaa?: boolean }) => void
  /** 언마운트 */
  dispose: () => void
}

export function leaseGl(canvas: HTMLCanvasElement, opts: GlLeaseOptions): GlLease {
  const id = `gl${++seq}`
  let gl: WebGL2RenderingContext | null = null
  let cleanup: (() => void) | null = null
  let lostByUs = false
  let restoring = false
  let restoreTimer = 0
  let dead = false

  const fail = (why: string) => {
    if (dead) return
    dead = true
    opts.onFail(why)
  }

  const run = () => {
    if (dead || !gl) return
    try {
      cleanup = opts.start(gl)
    } catch (e) {
      cleanup = null
      fail(String(e))
    }
  }

  const grant = () => {
    if (dead) return
    if (!gl) {
      try {
        gl = opts.create(canvas)
      } catch {
        gl = null
      }
      if (!gl || typeof gl.texElementSubImage2D !== 'function') {
        fail('webgl2 or texElementSubImage2D unavailable')
        return
      }
      run()
      return
    }
    if (lostByUs) {
      const ext = gl.getExtension('WEBGL_lose_context')
      if (!ext) {
        lostByUs = false
        run()
        return
      }
      restoring = true
      restoreTimer = window.setTimeout(() => {
        if (restoring) fail('webgl context restore timeout')
      }, RESTORE_TIMEOUT_MS)
      try {
        ext.restoreContext()
      } catch (e) {
        fail(String(e))
      }
      return
    }
    run()
  }

  const revoke = () => {
    if (restoring) {
      restoring = false
      clearTimeout(restoreTimer)
    }
    if (cleanup) {
      const c = cleanup
      cleanup = null
      try {
        c() // 텍스처·프로그램을 지우고 그리기 버퍼를 0으로 (컨텍스트가 살아 있을 때 지워야 바로 풀린다)
      } catch {
        /* 무시 */
      }
    }
    if (!gl || dead) return
    const ext = gl.getExtension('WEBGL_lose_context')
    if (ext && !gl.isContextLost()) {
      lostByUs = true
      ext.loseContext()
    }
  }

  const onLost = (e: Event) => {
    // 일부러 놓은 것: 되살릴 수 있게 기본 동작을 막는다. 진짜 손실은 start() 안의 리스너가 처리한다.
    if (lostByUs) e.preventDefault()
  }
  const onRestored = () => {
    if (!restoring) return
    restoring = false
    lostByUs = false
    clearTimeout(restoreTimer)
    run()
  }
  canvas.addEventListener('webglcontextlost', onLost)
  canvas.addEventListener('webglcontextrestored', onRestored)

  const entry: Entry = {
    id,
    label: opts.label,
    order: seq,
    visible: false,
    near: false,
    held: false,
    bytes: 0,
    grant,
    revoke,
  }

  let ioVisible: IntersectionObserver | null = null
  let ioNear: IntersectionObserver | null = null
  if (typeof IntersectionObserver !== 'undefined') {
    const update = (key: 'visible' | 'near') => (list: IntersectionObserverEntry[]) => {
      const v = list[list.length - 1]?.isIntersecting ?? false
      if (entry[key] === v) return
      entry[key] = v
      rebalance()
    }
    ioVisible = new IntersectionObserver(update('visible'))
    ioNear = new IntersectionObserver(update('near'), { rootMargin: NEAR_MARGIN })
    ioVisible.observe(canvas)
    ioNear.observe(canvas)
  }

  entries.set(id, entry)
  rebalance()

  return {
    report(textures, backing) {
      if (!DEV || !entry.held) return
      entry.bytes = estimateGpuBytes(textures, backing)
      devLog()
    },
    dispose() {
      ioVisible?.disconnect()
      ioNear?.disconnect()
      canvas.removeEventListener('webglcontextlost', onLost)
      canvas.removeEventListener('webglcontextrestored', onRestored)
      clearTimeout(restoreTimer)
      restoring = false
      dead = true
      if (cleanup) {
        const c = cleanup
        cleanup = null
        c()
      }
      entries.delete(id)
      rebalance()
    },
  }
}
