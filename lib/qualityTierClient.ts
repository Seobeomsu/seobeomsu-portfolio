/**
 * 3D 화질 단계 — 브라우저 쪽 (페이지 전체가 한 단계를 같이 쓴다). 규칙은 lib/qualityTier.ts의 순수 함수.
 *
 * - 처음 단계: navigator 신호(기기 픽셀 비율·코어 수·메모리)로 고른다. 이 세션에서 이미 내려간 적이 있으면
 *   (sessionStorage) 그보다 높게 시작하지 않는다 — '세션 동안 다시 올리지 않음'이 새로 고침에도 지켜지게.
 * - 컨텍스트를 만든 뒤 noteRenderer(gl)로 렌더러 이름을 보고 소프트웨어 렌더러면 off.
 * - 각 캔버스는 rAF마다 frameMonitor에 시각을 넣고, 느리면 reportSlow() → 한 단계 내림(쿨다운 안의 겹친 요청은 무시).
 * - off가 되면 각 캔버스가 기존 실패 경로(onFail)로 2D가 된다. 다음 마운트(새로 고침 포함)부터는 3D를 시도하지 않는다.
 * - 개발 모드(next dev)에서만 콘솔에 단계 변화를 찍고 window.__quality로 지금 단계를 볼 수 있다.
 */
import { useSyncExternalStore } from 'react'
import {
  type QualityTier,
  type TierController,
  initialTier,
  isSoftwareRenderer,
  lowerTier,
  parseTier,
  tierController,
} from '@/lib/qualityTier'

const SESSION_KEY = 'seobeomsu-portfolio:quality-tier'
const DEV = process.env.NODE_ENV === 'development'

let ctl: TierController | null = null
let rendererSeen: string | null = null
const listeners = new Set<() => void>()

function readSession(): QualityTier | null {
  try {
    return parseTier(window.sessionStorage.getItem(SESSION_KEY))
  } catch {
    return null
  }
}

function writeSession(t: QualityTier) {
  try {
    window.sessionStorage.setItem(SESSION_KEY, t)
  } catch {
    /* 저장 못 해도 이번 페이지에서는 그대로 */
  }
}

function signals() {
  const nav = (typeof navigator !== 'undefined' ? navigator : {}) as Navigator & { deviceMemory?: number }
  return {
    dpr: typeof window !== 'undefined' ? window.devicePixelRatio : undefined,
    cores: nav.hardwareConcurrency,
    memoryGb: nav.deviceMemory,
  }
}

function controller(): TierController {
  if (!ctl) {
    const fromSignals = initialTier(signals())
    const stored = typeof window !== 'undefined' ? readSession() : null
    const start = stored ? lowerTier(fromSignals, stored) : fromSignals
    ctl = tierController(start)
    devLog(`start ${start}`, { ...signals(), session: stored })
    exposeDev()
  }
  return ctl
}

function changed(t: QualityTier, why: string) {
  writeSession(t)
  devLog(`→ ${t} (${why})`)
  for (const cb of [...listeners]) cb()
}

/** 지금 단계 (서버·정적 HTML에서는 쓰지 않는다 — 3D는 브라우저에서만) */
export function currentTier(): QualityTier {
  return controller().tier
}

export const serverTier = (): QualityTier => 'high'

export function subscribeTier(cb: () => void): () => void {
  listeners.add(cb)
  return () => listeners.delete(cb)
}

/** 3D 컴포넌트용: 지금 단계(바뀌면 다시 그린다) */
export function useQualityTier(): QualityTier {
  return useSyncExternalStore(subscribeTier, currentTier, serverTier)
}

/** 캔버스가 '최근 1초 p90 > 24ms'를 알렸다 → 한 단계 내림(쿨다운 안이면 무시) */
export function reportSlow(label: string, p90ms: number) {
  const next = controller().requestStepDown(performance.now())
  if (next) changed(next, `${label} p90 ${p90ms.toFixed(1)}ms`)
}

/**
 * 컨텍스트를 만든 뒤 한 번: WEBGL_debug_renderer_info가 있으면(묻는 창 없음) 렌더러 이름을 보고
 * 소프트웨어 렌더러면 off로 낮춘다. 없거나 막혀 있으면 아무것도 하지 않는다.
 */
export function noteRenderer(gl: WebGL2RenderingContext) {
  let name: string | null = null
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info') as { UNMASKED_RENDERER_WEBGL: number } | null
    const v = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : null
    name = typeof v === 'string' ? v : null
  } catch {
    name = null
  }
  if (!name || name === rendererSeen) return
  rendererSeen = name
  devLog(`renderer ${name}`)
  if (isSoftwareRenderer(name)) {
    const next = controller().cap('off')
    if (next) changed(next, 'software renderer')
  }
}

function devLog(msg: string, extra?: unknown) {
  if (!DEV) return
  if (extra === undefined) console.info(`[quality] ${msg}`)
  else console.info(`[quality] ${msg}`, extra)
}

function exposeDev() {
  if (!DEV || typeof window === 'undefined') return
  Object.defineProperty(window, '__quality', {
    configurable: true,
    get: () => ({ tier: ctl?.tier, renderer: rendererSeen }),
  })
}

/** 테스트 전용: 모듈 상태를 비운다 */
export function __resetQualityTierForTests() {
  ctl = null
  rendererSeen = null
  listeners.clear()
  try {
    window.sessionStorage.removeItem(SESSION_KEY)
  } catch {
    /* 무시 */
  }
}
