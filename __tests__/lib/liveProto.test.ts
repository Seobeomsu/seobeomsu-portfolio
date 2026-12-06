import { allProjects } from '@/data/projects'
import { DEMO_OPEN_LABEL, LIVE_DEMOS, liveDemoKind, readLiveProto } from '@/lib/liveProto'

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

  it('행운토끼·바이엇을 뺀 여섯 카드에 맛보기가 하나씩', () => {
    expect(liveDemoKind('rabbit-farmer')).toBe('idle-farm')
    expect(liveDemoKind('byeoldori')).toBe('star-map')
    expect(liveDemoKind('byeoltokki')).toBe('mini-tools')
    expect(liveDemoKind('augment-janggi')).toBe('janggi-moves')
    expect(liveDemoKind('raildock')).toBe('data-path')
    expect(liveDemoKind('club-homepage')).toBe('anon-post')
    expect(liveDemoKind('lucky-rabbit')).toBeNull()
    expect(liveDemoKind('byaht')).toBeNull()
    expect(liveDemoKind('toString')).toBeNull()
  })

  it('맛보기가 있는 id는 모두 실제 프로젝트이고, 종류마다 단추 글자가 있다', () => {
    const ids = new Set(allProjects.map((p) => p.id))
    for (const [id, kind] of Object.entries(LIVE_DEMOS)) {
      expect(ids.has(id)).toBe(true)
      expect(DEMO_OPEN_LABEL[kind]).toBeTruthy()
    }
  })
})
