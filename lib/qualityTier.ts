/**
 * 3D 화질 단계 (순수 함수 — 단위 테스트한다). 브라우저 쪽 연결은 lib/qualityTierClient.ts.
 *
 * 단계: high → medium → low → off. 한 번 내려가면 그 세션 동안 다시 올리지 않는다.
 *
 * | 단계   | 안티에일리어싱(MSAA) | 그리기 버퍼 배율 상한 | 바닥 반사 | 바닥 격자      | 옆 카드(회랑) |
 * |--------|-------------------|-------------------|----------|---------------|--------------|
 * | high   | 기기 픽셀 비율 < 2면 켬 | 2                 | 켬        | 잔 격자 + 굵은 격자 | 양쪽 3장      |
 * | medium | 끔                 | 1.25              | 끔        | 잔 격자 + 굵은 격자 | 양쪽 3장      |
 * | low    | 끔                 | 1                 | 끔        | 굵은 격자만      | 양쪽 2장(둘째는 흐리게) |
 * | off    | 3D를 끄고 기존 2D로 |                   |          |               |              |
 *
 * 처음 단계(initialTier): 값싼 신호만 본다 — devicePixelRatio, hardwareConcurrency, deviceMemory(있으면),
 * 그리고 컨텍스트를 만든 뒤 WEBGL_debug_renderer_info(있으면, 묻는 창 없음)의 렌더러 이름.
 * SwiftShader·llvmpipe 같은 소프트웨어 렌더러는 바로 off. 모르는 신호는 깎지 않는다.
 *
 * 실행 중(frameMonitor): 애니메이션이 도는 동안 프레임 간격을 모아 최근 1초의 90번째 백분위(p90)를 본다.
 * 1초 넘게 이어서 돈 창의 p90이 24ms를 넘으면 한 단계 내린다(약 42fps 아래로 1초 동안).
 */

export type QualityTier = 'high' | 'medium' | 'low' | 'off'

export const TIERS: readonly QualityTier[] = ['high', 'medium', 'low', 'off']

const rank = (t: QualityTier) => TIERS.indexOf(t)

/** 둘 중 낮은 단계 */
export const lowerTier = (a: QualityTier, b: QualityTier): QualityTier => (rank(a) >= rank(b) ? a : b)

/** 한 단계 아래 (off는 그대로) */
export function stepDown(t: QualityTier): QualityTier {
  return TIERS[Math.min(rank(t) + 1, TIERS.length - 1)]
}

export function parseTier(v: unknown): QualityTier | null {
  return typeof v === 'string' && (TIERS as readonly string[]).includes(v) ? (v as QualityTier) : null
}

export interface TierSettings {
  /** 컨텍스트를 만들 때 안티에일리어싱을 켤지 (기기 픽셀 비율 < 2일 때만 실제로 켠다) */
  msaa: boolean
  /** 그리기 버퍼 배율 상한 (lib/coverflow backingScale의 dpr 상한) */
  maxScale: number
  /** 회랑 바닥 반사 */
  reflections: boolean
  /** 바닥 잔 격자(0.5 간격)까지 그릴지. false면 굵은 격자만 */
  floorDetail: boolean
  /** 회랑에서 가운데로부터 이 거리(카드 수)까지 보인다 (lib/coverflow VISIBLE) */
  visibleSide: number
}

export const TIER_SETTINGS: Record<Exclude<QualityTier, 'off'>, TierSettings> = {
  high: { msaa: true, maxScale: 2, reflections: true, floorDetail: true, visibleSide: 3.6 },
  medium: { msaa: false, maxScale: 1.25, reflections: false, floorDetail: true, visibleSide: 3.6 },
  low: { msaa: false, maxScale: 1, reflections: false, floorDetail: false, visibleSide: 2.5 },
}

/** off는 그릴 일이 없지만, 꺼지는 사이 한 프레임이라도 그리면 가장 가벼운 설정으로 */
export function tierSettings(t: QualityTier): TierSettings {
  return TIER_SETTINGS[t === 'off' ? 'low' : t]
}

// ── 처음 단계 ────────────────────────────────────────────────

const SOFTWARE_RENDERERS = [/swiftshader/i, /llvmpipe/i, /softpipe/i, /software/i, /microsoft basic render/i, /lavapipe/i]

/** 렌더러 이름이 소프트웨어(CPU) 렌더러인지 */
export function isSoftwareRenderer(renderer: string | null | undefined): boolean {
  return typeof renderer === 'string' && SOFTWARE_RENDERERS.some((re) => re.test(renderer))
}

export interface TierSignals {
  /** window.devicePixelRatio */
  dpr?: number
  /** navigator.hardwareConcurrency */
  cores?: number
  /** navigator.deviceMemory (GB, 크롬 계열만. 0.25~8로 잘려 나온다) */
  memoryGb?: number
  /** WEBGL_debug_renderer_info의 UNMASKED_RENDERER_WEBGL (없으면 null) */
  renderer?: string | null
}

const known = (v: number | undefined): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0

/**
 * 값싼 신호로 처음 단계를 고른다.
 * - 소프트웨어 렌더러 → off
 * - 메모리 ≤ 2GB 또는 코어 ≤ 2 → low
 * - 메모리 ≤ 4GB 또는 코어 ≤ 4 또는 기기 픽셀 비율 ≥ 3(그릴 픽셀이 많은 휴대폰·고배율 화면) → medium
 * - 그 밖(모르는 신호 포함) → high
 */
export function initialTier(s: TierSignals): QualityTier {
  if (isSoftwareRenderer(s.renderer)) return 'off'
  if ((known(s.memoryGb) && s.memoryGb <= 2) || (known(s.cores) && s.cores <= 2)) return 'low'
  if ((known(s.memoryGb) && s.memoryGb <= 4) || (known(s.cores) && s.cores <= 4) || (known(s.dpr) && s.dpr >= 3)) {
    return 'medium'
  }
  return 'high'
}

// ── 실행 중 측정 ──────────────────────────────────────────────

export const FRAME_BUDGET_MS = 24
export const SUSTAIN_MS = 1000
/** 이보다 긴 간격은 프레임이 아니라 끊김(탭 전환·루프 멈춤)으로 보고 창을 비운다 */
export const GAP_MS = 250
/** 창 안 프레임이 이보다 적으면 판단하지 않는다 */
export const MIN_SAMPLES = 10

/** 90번째 백분위 (가장 가까운 순위 방식). 빈 배열은 0 */
export function p90(values: readonly number[]): number {
  if (values.length === 0) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const idx = Math.min(sorted.length - 1, Math.ceil(0.9 * sorted.length) - 1)
  return sorted[Math.max(0, idx)]
}

export interface FrameMonitor {
  /**
   * rAF 한 번(now: performance.now()). 앞 프레임과의 간격을 창에 넣는다.
   * 최근 SUSTAIN_MS 동안 이어서 돌았고 그 p90이 예산을 넘으면 그 p90(ms)을 돌려준다(= 한 단계 내릴 때) — 그러면 창을 비운다. 아니면 null.
   */
  frame(now: number): number | null
  /** 루프가 멈췄다 / 단계가 바뀌었다 → 처음부터 다시 잰다 */
  reset(): void
  /** 테스트·로그용: 지금 창의 p90 (ms) */
  readonly p90: number
}

export function frameMonitor(budgetMs = FRAME_BUDGET_MS, sustainMs = SUSTAIN_MS): FrameMonitor {
  let last = -1
  let samples: { t: number; dt: number }[] = []
  let since = -1 // 이어서 돌기 시작한 시각(첫 간격의 시작)
  const reset = () => {
    last = -1
    samples = []
    since = -1
  }
  return {
    frame(now: number): number | null {
      if (last < 0) {
        last = now
        since = now
        return null
      }
      const dt = now - last
      last = now
      if (!(dt >= 0) || dt > GAP_MS) {
        // 끊김: 여기서부터 새로 잰다
        samples = []
        since = now
        return null
      }
      samples.push({ t: now, dt })
      while (samples.length && now - samples[0].t > sustainMs) samples.shift()
      if (now - since < sustainMs || samples.length < MIN_SAMPLES) return null
      const q = p90(samples.map((s) => s.dt))
      if (q > budgetMs) {
        samples = []
        since = now
        return q
      }
      return null
    },
    reset,
    get p90() {
      return p90(samples.map((s) => s.dt))
    },
  }
}

// ── 페이지 전체 단계 (캔버스 여럿이 함께 쓴다) ─────────────────────

/** 한 번 내린 뒤 이 시간 안의 내림 요청은 무시 (두 캔버스가 같은 느림을 동시에 알려 두 단계 내려가지 않게) */
export const STEP_COOLDOWN_MS = 1500

export interface TierController {
  readonly tier: QualityTier
  /** 느림을 알렸다. 실제로 내려갔으면 새 단계, 아니면 null */
  requestStepDown(now: number): QualityTier | null
  /** 새 신호(예: 렌더러 이름)로 단계를 낮춘다. 올리지는 않는다. 바뀌었으면 새 단계, 아니면 null */
  cap(t: QualityTier): QualityTier | null
}

export function tierController(start: QualityTier, cooldownMs = STEP_COOLDOWN_MS): TierController {
  let tier = start
  let lastStep = -Infinity
  return {
    get tier() {
      return tier
    },
    requestStepDown(now: number) {
      if (tier === 'off' || now - lastStep < cooldownMs) return null
      tier = stepDown(tier)
      lastStep = now
      return tier
    },
    cap(t: QualityTier) {
      const next = lowerTier(tier, t)
      if (next === tier) return null
      tier = next
      return tier
    },
  }
}
