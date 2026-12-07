import { MAX_LIVE_CONTEXTS, allocateContexts, estimateGpuBytes, glRank, type GlCandidate } from '@/lib/glBudget'

const c = (id: string, order: number, over: Partial<GlCandidate> = {}): GlCandidate => ({
  id,
  order,
  visible: false,
  near: false,
  held: false,
  ...over,
})

describe('WebGL 예산 — 컨텍스트 나누기', () => {
  it('한 페이지에 최대 2개', () => {
    expect(MAX_LIVE_CONTEXTS).toBe(2)
    expect(allocateContexts([c('a', 1), c('b', 2), c('c', 3)]).size).toBe(2)
  })

  it('둘 이하면 모두 갖는다 (?proto=live·?proto=space에서는 아무것도 놓지 않음)', () => {
    expect([...allocateContexts([c('gallery', 1)])]).toEqual(['gallery'])
    expect(allocateContexts([c('hero', 1), c('timeline', 2)])).toEqual(new Set(['hero', 'timeline']))
  })

  it('보이는 것 > 가까운 것 > 먼 것', () => {
    const got = allocateContexts([
      c('hero', 1, { held: true }),
      c('gallery', 2, { visible: true, near: true, held: true }),
      c('timeline', 3, { near: true }),
    ])
    expect(got).toEqual(new Set(['gallery', 'timeline']))
  })

  it('맨 위(히어로가 보임): 히어로 + 다음으로 위쪽(회랑)', () => {
    const got = allocateContexts([c('hero', 1, { visible: true, near: true }), c('gallery', 2), c('timeline', 3)])
    expect(got).toEqual(new Set(['hero', 'gallery']))
  })

  it('같은 순위면 이미 가진 쪽을 남긴다 (스크롤 중 왔다 갔다 하지 않게)', () => {
    const got = allocateContexts([c('hero', 1), c('gallery', 2, { visible: true }), c('timeline', 3, { held: true })])
    expect(got).toEqual(new Set(['gallery', 'timeline']))
  })

  it('순위 값', () => {
    expect(glRank({ visible: true, near: true })).toBe(0)
    expect(glRank({ visible: false, near: true })).toBe(1)
    expect(glRank({ visible: false, near: false })).toBe(2)
  })

  it('수렴: 나눈 결과를 held로 반영해 다시 나눠도 같다(모든 보임 조합)', () => {
    const states: [boolean, boolean][] = [
      [false, false],
      [false, true],
      [true, true],
    ]
    for (const a of states)
      for (const b of states)
        for (const d of states)
          for (const heldMask of [0, 1, 2, 3, 4, 5, 6, 7]) {
            const cs = [a, b, d].map(([visible, near], i) =>
              c(`c${i}`, i, { visible, near, held: ((heldMask >> i) & 1) === 1 }),
            )
            const first = allocateContexts(cs)
            expect(first.size).toBeLessThanOrEqual(MAX_LIVE_CONTEXTS)
            const again = allocateContexts(cs.map((x) => ({ ...x, held: first.has(x.id) })))
            expect(again).toEqual(first)
            // 보이는 것이 둘 이하면 보이는 것은 모두 갖는다
            const vis = cs.filter((x) => x.visible)
            if (vis.length <= MAX_LIVE_CONTEXTS) vis.forEach((x) => expect(first.has(x.id)).toBe(true))
          }
  })

  it('max가 0이면 아무도 못 갖는다', () => {
    expect(allocateContexts([c('a', 1, { visible: true })], 0).size).toBe(0)
  })
})

describe('GPU 메모리 어림값', () => {
  it('RGBA8 텍스처 + 앞뒤 그리기 버퍼', () => {
    expect(estimateGpuBytes([{ w: 100, h: 100 }], { w: 10, h: 10 })).toBe(100 * 100 * 4 + 10 * 10 * 4 * 2)
  })
  it('밉맵은 1/3 더, 안티에일리어싱은 멀티샘플 버퍼 더', () => {
    const base = estimateGpuBytes([{ w: 300, h: 300 }], { w: 0, h: 0 })
    expect(estimateGpuBytes([{ w: 300, h: 300, mip: true }], { w: 0, h: 0 })).toBe(Math.round((base * 4) / 3))
    expect(estimateGpuBytes([], { w: 10, h: 10, msaa: true })).toBe(10 * 10 * 4 * 6)
  })
  it('회랑 8장(카드 680×860 @2x) + 4백만 픽셀 버퍼는 수십 MB 수준', () => {
    const cards = Array.from({ length: 8 }, () => ({ w: 680, h: 860, mip: true }))
    const mb = estimateGpuBytes(cards, { w: 2000, h: 2000 }) / (1024 * 1024)
    expect(mb).toBeGreaterThan(20)
    expect(mb).toBeLessThan(80)
  })
})
