import { parseProtoFlags, readProtoFlags } from '@/lib/protoFlags'

describe('시안 스위치 (?proto=)', () => {
  afterEach(() => window.history.replaceState({}, '', '/'))

  it('live / space / both', () => {
    expect(parseProtoFlags('')).toEqual({ live: false, space: false, starmap: false })
    expect(parseProtoFlags('?proto=live')).toEqual({ live: true, space: false, starmap: false })
    expect(parseProtoFlags('?proto=space')).toEqual({ live: false, space: true, starmap: false })
    expect(parseProtoFlags('?proto=both')).toEqual({ live: true, space: true, starmap: false })
  })

  it('별지도는 starmap을 따로 붙여야 하고, 시안 A가 켜져 있을 때만', () => {
    expect(parseProtoFlags('?proto=live,starmap').starmap).toBe(true)
    expect(parseProtoFlags('?proto=both,starmap')).toEqual({ live: true, space: true, starmap: true })
    expect(parseProtoFlags('?proto=starmap')).toEqual({ live: false, space: false, starmap: false })
    expect(parseProtoFlags('?proto=space,starmap').starmap).toBe(false)
    // 주소창에서 쉼표가 %2C로 바뀌어도, proto를 두 번 써도 같다
    expect(parseProtoFlags('?proto=live%2Cstarmap').starmap).toBe(true)
    expect(parseProtoFlags('?proto=live&proto=starmap').starmap).toBe(true)
  })

  it('?no3d 는 3D 시안(B)만 끈다', () => {
    expect(parseProtoFlags('?proto=both&no3d')).toEqual({ live: true, space: false, starmap: false })
  })

  it('모르는 값·대소문자·빈칸', () => {
    expect(parseProtoFlags('?proto=other')).toEqual({ live: false, space: false, starmap: false })
    expect(parseProtoFlags('?proto= Live , StarMap ').starmap).toBe(true)
  })

  it('브라우저 주소에서 읽고, 같은 주소면 같은 객체', () => {
    window.history.replaceState({}, '', '/?proto=both')
    const a = readProtoFlags()
    expect(a.space).toBe(true)
    expect(readProtoFlags()).toBe(a)
    window.history.replaceState({}, '', '/?proto=live')
    expect(readProtoFlags().space).toBe(false)
  })
})
