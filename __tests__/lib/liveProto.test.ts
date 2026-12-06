import { liveDemoKind, readLiveProto } from '@/lib/liveProto'

describe('시안 A 스위치', () => {
  afterEach(() => window.history.replaceState({}, '', '/'))

  it('주소에 ?proto=live 가 있을 때만 켜진다', () => {
    expect(readLiveProto()).toBe(false)
    window.history.replaceState({}, '', '/?proto=live')
    expect(readLiveProto()).toBe(true)
    window.history.replaceState({}, '', '/?proto=other')
    expect(readLiveProto()).toBe(false)
    window.history.replaceState({}, '', '/?no3d&proto=live#projects')
    expect(readLiveProto()).toBe(true)
  })

  it('맛보기는 별토끼·별도리·증강장기에만', () => {
    expect(liveDemoKind('byeoltokki')).toBe('char-count')
    expect(liveDemoKind('byeoldori')).toBe('star-scenario')
    expect(liveDemoKind('augment-janggi')).toBe('janggi-board')
    expect(liveDemoKind('raildock')).toBeNull()
    expect(liveDemoKind('toString')).toBeNull()
  })
})
