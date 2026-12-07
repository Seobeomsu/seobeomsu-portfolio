import {
  FRAME_BUDGET_MS,
  GAP_MS,
  STEP_COOLDOWN_MS,
  TIER_SETTINGS,
  frameMonitor,
  initialTier,
  isSoftwareRenderer,
  lowerTier,
  p90,
  parseTier,
  stepDown,
  tierController,
  tierSettings,
} from '@/lib/qualityTier'
import { VISIBLE, backingScale, placement } from '@/lib/coverflow'

describe('단계 순서', () => {
  it('high → medium → low → off, off에서 더 내려가지 않는다', () => {
    expect(stepDown('high')).toBe('medium')
    expect(stepDown('medium')).toBe('low')
    expect(stepDown('low')).toBe('off')
    expect(stepDown('off')).toBe('off')
  })
  it('lowerTier는 둘 중 낮은 쪽', () => {
    expect(lowerTier('high', 'low')).toBe('low')
    expect(lowerTier('off', 'medium')).toBe('off')
    expect(lowerTier('medium', 'medium')).toBe('medium')
  })
  it('parseTier는 아는 값만', () => {
    expect(parseTier('low')).toBe('low')
    expect(parseTier('ultra')).toBeNull()
    expect(parseTier(null)).toBeNull()
  })
})

describe('단계별 설정', () => {
  it('high: 지금 회랑과 같다 (MSAA·배율 2·반사·잔 격자·옆 카드 VISIBLE)', () => {
    expect(TIER_SETTINGS.high).toEqual({ msaa: true, maxScale: 2, reflections: true, floorDetail: true, visibleSide: VISIBLE })
  })
  it('medium: MSAA 끔, 배율 ≤ 1.25, 반사 끔', () => {
    const m = TIER_SETTINGS.medium
    expect(m.msaa).toBe(false)
    expect(m.maxScale).toBeLessThanOrEqual(1.25)
    expect(m.reflections).toBe(false)
  })
  it('low: 배율 1, 굵은 격자만, 옆 카드가 더 적다', () => {
    const l = TIER_SETTINGS.low
    expect(l.maxScale).toBe(1)
    expect(l.floorDetail).toBe(false)
    expect(l.visibleSide).toBeLessThan(VISIBLE)
    // 세 장째 옆 카드는 안 보인다 (high에서는 보인다)
    expect(placement(3, l.visibleSide).alpha).toBe(0)
    expect(placement(3, TIER_SETTINGS.high.visibleSide).alpha).toBeGreaterThan(0)
    // 첫 옆 카드는 그대로 보인다
    expect(placement(1, l.visibleSide).alpha).toBe(1)
  })
  it('off에서 한 프레임 그려도 가장 가벼운 설정', () => {
    expect(tierSettings('off')).toEqual(TIER_SETTINGS.low)
  })
  it('backingScale은 단계의 배율 상한을 따른다', () => {
    expect(backingScale(2, 1000, 600)).toBe(2)
    expect(backingScale(2, 1000, 600, undefined, TIER_SETTINGS.medium.maxScale)).toBe(1.25)
    expect(backingScale(3, 1000, 600, undefined, TIER_SETTINGS.low.maxScale)).toBe(1)
    // 기기 비율이 더 낮으면 그대로
    expect(backingScale(1, 1000, 600, undefined, 1.25)).toBe(1)
  })
})

describe('처음 단계 (값싼 신호)', () => {
  it('소프트웨어 렌더러는 off', () => {
    for (const r of [
      'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)',
      'llvmpipe (LLVM 15.0.7, 256 bits)',
      'Mesa softpipe',
      'ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11 vs_5_0 ps_5_0)',
    ]) {
      expect(isSoftwareRenderer(r)).toBe(true)
      expect(initialTier({ dpr: 1, cores: 16, memoryGb: 8, renderer: r })).toBe('off')
    }
  })
  it('진짜 GPU 이름은 소프트웨어가 아니다', () => {
    expect(isSoftwareRenderer('ANGLE (NVIDIA, NVIDIA GeForce RTX 4060 Direct3D11 vs_5_0 ps_5_0, D3D11)')).toBe(false)
    expect(isSoftwareRenderer('Apple M2')).toBe(false)
    expect(isSoftwareRenderer(null)).toBe(false)
  })
  it('메모리 ≤ 2GB 또는 코어 ≤ 2 → low', () => {
    expect(initialTier({ memoryGb: 2, cores: 8 })).toBe('low')
    expect(initialTier({ memoryGb: 8, cores: 2 })).toBe('low')
  })
  it('메모리 ≤ 4GB, 코어 ≤ 4, 기기 픽셀 비율 ≥ 3 → medium', () => {
    expect(initialTier({ memoryGb: 4, cores: 8 })).toBe('medium')
    expect(initialTier({ memoryGb: 8, cores: 4 })).toBe('medium')
    expect(initialTier({ memoryGb: 8, cores: 8, dpr: 3 })).toBe('medium')
  })
  it('넉넉한 기기와 모르는 신호는 high (모르는 값으로 깎지 않는다)', () => {
    expect(initialTier({ memoryGb: 8, cores: 8, dpr: 2 })).toBe('high')
    expect(initialTier({})).toBe('high')
    expect(initialTier({ cores: 0, memoryGb: NaN, dpr: undefined })).toBe('high')
  })
})

describe('p90', () => {
  it('가장 가까운 순위', () => {
    expect(p90([])).toBe(0)
    expect(p90([5])).toBe(5)
    expect(p90([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])).toBe(9)
    expect(p90([10, 1, 9, 2, 8, 3, 7, 4, 6, 5])).toBe(9)
  })
})

/** dt 간격으로 n프레임 돌린다. 내려야 할 때 돌려준 p90 목록 */
function run(m: ReturnType<typeof frameMonitor>, start: number, dts: number[]) {
  let t = start
  const hits: number[] = []
  m.frame(t)
  for (const dt of dts) {
    t += dt
    const r = m.frame(t)
    if (r !== null) hits.push(r)
  }
  return { t, hits }
}

describe('frameMonitor (최근 1초 p90 > 24ms)', () => {
  it('60fps(16.7ms)는 아무리 오래 돌아도 내리지 않는다', () => {
    const m = frameMonitor()
    expect(run(m, 0, Array(600).fill(16.7)).hits).toEqual([])
  })
  it('30fps(33ms)가 1초 넘게 이어지면 한 번 내린다', () => {
    const m = frameMonitor()
    const { hits } = run(m, 0, Array(40).fill(33))
    expect(hits).toHaveLength(1)
    expect(hits[0]).toBeGreaterThan(FRAME_BUDGET_MS)
  })
  it('1초가 안 되면 아직 내리지 않는다', () => {
    const m = frameMonitor()
    expect(run(m, 0, Array(25).fill(33)).hits).toEqual([]) // 825ms
  })
  it('가끔 튀는 프레임(약 7%)은 p90을 넘기지 않는다', () => {
    const m = frameMonitor()
    const dts = Array.from({ length: 300 }, (_, i) => (i % 15 === 0 ? 60 : 16.7))
    expect(run(m, 0, dts).hits).toEqual([])
  })
  it('내린 뒤에는 창을 비우고 다시 1초를 잰다', () => {
    const m = frameMonitor()
    const { hits } = run(m, 0, Array(70).fill(33)) // 2.3초
    expect(hits).toHaveLength(2)
  })
  it('긴 끊김(탭 전환·루프 멈춤)은 프레임으로 세지 않고 새로 잰다', () => {
    const m = frameMonitor()
    // 0.8초 느림 → 끊김 → 0.8초 느림: 이어진 1초가 없으므로 내리지 않는다
    const dts = [...Array(24).fill(33), GAP_MS + 1, ...Array(24).fill(33)]
    expect(run(m, 0, dts).hits).toEqual([])
  })
  it('reset()은 처음부터 다시 잰다 (루프가 멈췄다 다시 돌 때)', () => {
    const m = frameMonitor()
    run(m, 0, Array(25).fill(33))
    m.reset()
    expect(m.p90).toBe(0)
    expect(run(m, 5000, Array(25).fill(33)).hits).toEqual([])
  })
})

describe('tierController (페이지 전체 단계)', () => {
  it('느림 알림마다 한 단계, 쿨다운 안의 겹친 알림은 무시', () => {
    const c = tierController('high')
    expect(c.requestStepDown(1000)).toBe('medium')
    expect(c.requestStepDown(1000 + STEP_COOLDOWN_MS - 1)).toBeNull() // 다른 캔버스의 같은 느림
    expect(c.tier).toBe('medium')
    expect(c.requestStepDown(1000 + STEP_COOLDOWN_MS)).toBe('low')
    expect(c.requestStepDown(1000 + 2 * STEP_COOLDOWN_MS)).toBe('off')
    expect(c.requestStepDown(1000 + 3 * STEP_COOLDOWN_MS)).toBeNull()
  })
  it('cap은 낮추기만 한다 (세션 동안 다시 올리지 않음)', () => {
    const c = tierController('medium')
    expect(c.cap('high')).toBeNull()
    expect(c.tier).toBe('medium')
    expect(c.cap('off')).toBe('off')
  })
})
