/**
 * 페이지 전체의 WebGL 관리 (브라우저 전용). 규칙은 lib/glBudget.ts의 순수 함수가 정한다.
 *
 * 각 3D 캔버스(히어로·회랑·타임라인)는 leaseGl()로 등록한다. 예산(동시에 '일하는' 캔버스 최대 2개) 안에 들면
 * start()가 불리고(처음이면 그때 컨텍스트를 만든다), 밀려나면 start()가 준 정리 함수를 부른다:
 * 텍스처·프로그램·버퍼를 지우고 그리기 버퍼를 1×1로 줄이고 rAF·리스너를 모두 뗀다(= GPU 메모리·GPU 시간 0).
 * 다시 예산에 들면 같은 컨텍스트로 start()를 다시 부른다.
 *
 * WEBGL_lose_context(loseContext/restoreContext)는 쓰지 않는다. proto/combined 9da2ddc에서는 그것으로 컨텍스트를
 * 놓았는데, 크롬 158 배포 빌드에서 ?proto=space·both가 열리자마자 렌더러가 멈췄다. jsdom에서 실제 out/ 번들을 돌려 보면
 * JS는 루프 없이 가라앉고, 그 빌드만의 차이는 '열자마자 drawable 캔버스(타임라인)의 컨텍스트를 만들고 20ms 뒤 loseContext'
 * 였다(scripts/smoke-bundle.cjs). 그래서 (1) 컨텍스트를 잃게 하지 않고, (2) 보임 정보가 오기 전에는 아무 캔버스도
 * 시작하지 않아 열 때 만들었다 놓는 일이 없게 했다. 대신 컨텍스트 '객체'는 스크롤하며 셋까지 생길 수 있다(일하는 것은 둘).
 *
 * 화면에서 얼마나 가까운지는 IntersectionObserver 두 개(보임 / 위아래 한 화면 안)로 본다.
 * 안전망: 한 캔버스가 10초 안에 4번 넘게 다시 시작되면(주고받기 반복) 그 캔버스는 2D로 물러난다.
 */
import { MAX_LIVE_CONTEXTS, allocateContexts, estimateGpuBytes, formatMB, type TexSize } from '@/lib/glBudget'
import { rateGuard } from '@/lib/loopGuard'

/** 보임 정보가 이 시간 안에 안 오면(IntersectionObserver가 없거나 늦음) 등록 순서대로 시작 */
export const FIRST_VISIBILITY_TIMEOUT_MS = 300
const NEAR_MARGIN = '100% 0px'
const MAX_STARTS = { max: 4, windowMs: 10_000 }
const MAX_REBALANCE_PASSES = 8
const DEV = process.env.NODE_ENV === 'development'

/**
 * 확인용 끄기 스위치 ?nobudget: 예산·기다림 없이 등록 즉시 모두 시작(proto/blueprint-space 원래 동작과 같음).
 * 크롬에서 멈춤이 다시 보이면 이것을 붙여 예산 때문인지 가른다.
 */
const budgetOff = () => {
  try {
    return typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('nobudget')
  } catch {
    return false
  }
}

interface Entry {
  id: string
  label: string
  order: number
  visible: boolean
  near: boolean
  /** 보임 정보를 한 번이라도 받았는지(또는 기다림이 끝났는지). 그 전에는 시작하지 않는다 */
  known: boolean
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
    let passes = 0
    do {
      again = false
      const want = allocateContexts([...entries.values()], budgetOff() ? Infinity : MAX_LIVE_CONTEXTS)
      // 먼저 놓고 나서 준다 → 어느 순간에도 MAX_LIVE_CONTEXTS를 넘지 않는다
      for (const e of [...entries.values()]) {
        if (e.held && !want.has(e.id)) {
          e.held = false
          e.bytes = 0
          e.revoke()
        }
      }
      // 아직 보임을 모르는 캔버스가 있으면 새로 주지 않는다(많아야 FIRST_VISIBILITY_TIMEOUT_MS).
      // 그러지 않으면 먼저 알려진 먼 캔버스가 자리를 받았다가, 곧 알려진 보이는 캔버스에 밀려 '만들었다 놓기'가 된다.
      const pending = [...entries.values()].some((e) => !e.known)
      for (const e of pending ? [] : [...entries.values()]) {
        if (!e.held && want.has(e.id) && entries.has(e.id)) {
          e.held = true
          e.grant()
        }
      }
    } while (again && ++passes < MAX_REBALANCE_PASSES)
  } finally {
    rebalancing = false
    again = false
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

/** 테스트·디버그용: 지금 일하는(예산을 가진) 캔버스 이름 */
export function liveGlLabels(): string[] {
  return [...entries.values()].filter((e) => e.held).map((e) => e.label)
}

export interface GlLeaseOptions {
  /** 로그에 쓰는 이름 */
  label: string
  /** 처음 예산에 들 때 한 번 컨텍스트 만들기 */
  create: (canvas: HTMLCanvasElement) => WebGL2RenderingContext | null
  /** 컨텍스트로 장면을 세우고 정리 함수를 돌려준다(정리: GPU 자원 삭제, 그리기 버퍼 최소화, rAF·리스너 떼기). 예외 → onFail */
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
  let dead = false
  const starts = rateGuard(MAX_STARTS.max, MAX_STARTS.windowMs)

  const fail = (why: string) => {
    if (dead) return
    dead = true
    opts.onFail(why)
  }

  const grant = () => {
    if (dead) return
    if (!starts.hit(performance.now())) {
      fail('webgl budget thrash (too many restarts)')
      return
    }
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
    }
    try {
      cleanup = opts.start(gl)
    } catch (e) {
      cleanup = null
      fail(String(e))
    }
  }

  const stop = () => {
    if (!cleanup) return
    const c = cleanup
    cleanup = null
    try {
      c()
    } catch {
      /* 무시 */
    }
  }

  const entry: Entry = {
    id,
    label: opts.label,
    order: seq,
    visible: false,
    near: false,
    known: budgetOff(),
    held: false,
    bytes: 0,
    grant,
    revoke: stop,
  }

  let ioVisible: IntersectionObserver | null = null
  let ioNear: IntersectionObserver | null = null
  const seen = { visible: false, near: false }
  const timer = window.setTimeout(() => {
    if (entry.known) return
    entry.known = true
    rebalance()
  }, FIRST_VISIBILITY_TIMEOUT_MS)
  if (typeof IntersectionObserver !== 'undefined') {
    const update = (key: 'visible' | 'near') => (list: IntersectionObserverEntry[]) => {
      const v = list[list.length - 1]?.isIntersecting ?? false
      seen[key] = true
      const firstKnown = !entry.known && seen.visible && seen.near
      if (entry[key] === v && !firstKnown) return
      entry[key] = v
      if (firstKnown) entry.known = true
      if (entry.known) rebalance()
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
      clearTimeout(timer)
      ioVisible?.disconnect()
      ioNear?.disconnect()
      dead = true
      stop()
      entries.delete(id)
      rebalance()
    },
  }
}
