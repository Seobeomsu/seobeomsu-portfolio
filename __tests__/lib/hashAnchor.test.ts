import {
  REANCHOR_MAX_AGE_MS,
  REANCHOR_TOLERANCE_PX,
  type ReanchorInput,
  desiredScrollY,
  hashTargetId,
  isAnchored,
  shouldReanchor,
} from '@/lib/hashAnchor'

// #projects로 연 페이지에서 3D 회랑이 들어와 해시 요소가 뷰포트 위쪽에서 400px 아래로 밀린 상황
const base: ReanchorInput = {
  targetId: 'projects',
  targetOffset: 400,
  scrollY: 2000,
  maxScrollY: 5000,
  userInteracted: false,
  elapsedMs: 1200,
  navType: 'navigate',
  anchoredAtStart: true,
}

describe('hashTargetId', () => {
  it.each([
    ['#projects', 'projects'],
    ['#experience', 'experience'],
    ['#contact', 'contact'],
    ['projects', 'projects'],
    ['#my-id_2', 'my-id_2'],
  ])('%s → %s', (hash, id) => {
    expect(hashTargetId(hash)).toBe(id)
  })

  it.each(['', '#', '#1abc', '#a b', '#%E0%A4%A', '#a.b', '#:~:text=x', '#"><img'])('%j → null', (hash) => {
    expect(hashTargetId(hash)).toBeNull()
  })
})

describe('desiredScrollY', () => {
  it('지금 자리 + 요소까지 거리', () => {
    expect(desiredScrollY(2000, 400, 5000)).toBe(2400)
    expect(desiredScrollY(2000, -300, 5000)).toBe(1700)
  })
  it('페이지 끝·처음을 넘지 않는다', () => {
    expect(desiredScrollY(4800, 900, 5000)).toBe(5000)
    expect(desiredScrollY(100, -300, 5000)).toBe(0)
    expect(desiredScrollY(0, 300, -10)).toBe(0)
  })
})

describe('isAnchored', () => {
  it('요소가 맞춘 자리(허용 오차 안)', () => {
    expect(isAnchored(2000, 0, 5000)).toBe(true)
    expect(isAnchored(2000, REANCHOR_TOLERANCE_PX, 5000)).toBe(true)
    expect(isAnchored(2000, REANCHOR_TOLERANCE_PX + 1, 5000)).toBe(false)
  })
  it('끝까지 내려가 못 닿는 #contact도 자리에 있는 것으로 친다', () => {
    expect(isAnchored(5000, 300, 5000)).toBe(true)
  })
  it('요소가 없으면 false', () => {
    expect(isAnchored(0, null, 5000)).toBe(false)
  })
})

describe('shouldReanchor', () => {
  it('해시로 새로 연 페이지, 사용자 입력 없음, 밀림 → 다시 맞춘다', () => {
    expect(shouldReanchor(base)).toBe(true)
    expect(shouldReanchor({ ...base, targetOffset: -400 })).toBe(true)
  })

  it('해시가 없거나 요소가 없으면 하지 않는다', () => {
    expect(shouldReanchor({ ...base, targetId: null })).toBe(false)
    expect(shouldReanchor({ ...base, targetOffset: null })).toBe(false)
    expect(shouldReanchor({ ...base, targetOffset: Number.NaN })).toBe(false)
  })

  it('사용자가 한 번이라도 스크롤·입력했으면 절대 하지 않는다', () => {
    expect(shouldReanchor({ ...base, userInteracted: true })).toBe(false)
  })

  it('이미 자리에 있으면(허용 오차 안) 하지 않는다', () => {
    expect(shouldReanchor({ ...base, targetOffset: 0 })).toBe(false)
    expect(shouldReanchor({ ...base, targetOffset: REANCHOR_TOLERANCE_PX })).toBe(false)
    expect(shouldReanchor({ ...base, targetOffset: -REANCHOR_TOLERANCE_PX })).toBe(false)
  })

  it('페이지 끝이라 더 못 가는 자리(#contact)면 하지 않는다', () => {
    expect(shouldReanchor({ ...base, scrollY: 5000, targetOffset: 250 })).toBe(false)
    // 끝이 아닌데 밀렸으면 끝까지는 맞춘다
    expect(shouldReanchor({ ...base, scrollY: 4600, targetOffset: 250 })).toBe(true)
  })

  it('너무 늦으면(최대 시간 넘김) 하지 않는다', () => {
    expect(shouldReanchor({ ...base, elapsedMs: REANCHOR_MAX_AGE_MS })).toBe(true)
    expect(shouldReanchor({ ...base, elapsedMs: REANCHOR_MAX_AGE_MS + 1 })).toBe(false)
    expect(shouldReanchor({ ...base, elapsedMs: -1 })).toBe(false)
  })

  it('새로 고침·뒤로 가기: 처음부터 해시 자리였을 때만 (브라우저가 되살린 다른 자리는 덮어쓰지 않는다)', () => {
    for (const navType of ['reload', 'back_forward'] as const) {
      expect(shouldReanchor({ ...base, navType, anchoredAtStart: true })).toBe(true)
      expect(shouldReanchor({ ...base, navType, anchoredAtStart: false })).toBe(false)
    }
  })

  it('새로 연 페이지는 처음 잴 때 자리가 아니었어도(부드러운 스크롤 도중 등) 맞춘다', () => {
    expect(shouldReanchor({ ...base, anchoredAtStart: false })).toBe(true)
    expect(shouldReanchor({ ...base, navType: undefined, anchoredAtStart: false })).toBe(true)
  })
})
