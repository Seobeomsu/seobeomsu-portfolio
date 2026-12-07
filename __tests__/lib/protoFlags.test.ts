import { BUILD_3D_MODE, parseProtoFlags, parseThreeDMode, protoOverrideAllowed, readProtoFlags } from '@/lib/protoFlags'

const F = (gallery: boolean, live: boolean, space: boolean, starmap = live) => ({ gallery, live, space, starmap })

const ENV_KEYS = ['NEXT_PUBLIC_ALLOW_PROTO', 'NEXT_PUBLIC_SHOW_DRAFTS'] as const
const savedEnv = Object.fromEntries(ENV_KEYS.map((k) => [k, process.env[k]]))
function restoreEnv() {
  for (const k of ENV_KEYS) {
    if (savedEnv[k] === undefined) delete process.env[k]
    else process.env[k] = savedEnv[k]
  }
}

describe('?proto= 를 듣는 조건 (배포 빌드에서는 무시)', () => {
  beforeEach(() => ENV_KEYS.forEach((k) => delete process.env[k]))
  afterEach(() => {
    restoreEnv()
    window.history.replaceState({}, '', '/')
  })

  it('기본(배포 빌드): 듣지 않는다', () => {
    expect(protoOverrideAllowed()).toBe(false)
  })

  it('NEXT_PUBLIC_SHOW_DRAFTS=1 또는 NEXT_PUBLIC_ALLOW_PROTO=1 이면 듣는다', () => {
    process.env.NEXT_PUBLIC_SHOW_DRAFTS = '1'
    expect(protoOverrideAllowed()).toBe(true)
    delete process.env.NEXT_PUBLIC_SHOW_DRAFTS
    process.env.NEXT_PUBLIC_ALLOW_PROTO = '1'
    expect(protoOverrideAllowed()).toBe(true)
    process.env.NEXT_PUBLIC_ALLOW_PROTO = '0'
    expect(protoOverrideAllowed()).toBe(false)
  })

  it('배포 빌드에서는 ?proto= 가 빌드 모드(NEXT_PUBLIC_3D_MODE)를 못 바꾼다', () => {
    expect(parseProtoFlags('?proto=both')).toEqual(F(true, false, false))
    expect(parseProtoFlags('?proto=off')).toEqual(F(true, false, false))
    expect(parseProtoFlags('?proto=gallery', 'both')).toEqual(F(true, true, true))
    expect(parseProtoFlags('?proto=live,steps', 'live')).toEqual(F(true, true, false, true))
    expect(parseProtoFlags('?proto=both', 'gallery', false)).toEqual(F(true, false, false))
  })

  it('?no3d 는 배포 빌드에서도 언제나 3D를 끈다', () => {
    expect(parseProtoFlags('?no3d')).toEqual(F(false, false, false))
    expect(parseProtoFlags('?no3d', 'both')).toEqual(F(false, true, false))
    expect(parseProtoFlags('?proto=both&no3d')).toEqual(F(false, false, false))
  })

  it('브라우저 주소에서 읽을 때도 같다', () => {
    window.history.replaceState({}, '', '/?proto=both')
    expect(readProtoFlags()).toEqual(F(true, false, false))
    process.env.NEXT_PUBLIC_ALLOW_PROTO = '1'
    expect(readProtoFlags()).toEqual(F(true, true, true))
  })
})

describe('3D 모드 (NEXT_PUBLIC_3D_MODE · ?proto=, 미리보기 빌드)', () => {
  beforeEach(() => {
    process.env.NEXT_PUBLIC_ALLOW_PROTO = '1'
  })
  afterEach(restoreEnv)

  afterEach(() => window.history.replaceState({}, '', '/'))

  it('빌드 기본값: 환경변수가 없으면 gallery(지금 회랑만)', () => {
    expect(BUILD_3D_MODE).toBe('gallery')
    expect(parseProtoFlags('')).toEqual(F(true, false, false))
  })

  it('모드 이름 읽기: 대소문자·빈칸 무시, 모르는 값은 null', () => {
    expect(parseThreeDMode(' Both ')).toBe('both')
    expect(parseThreeDMode('OFF')).toBe('off')
    expect(parseThreeDMode('')).toBeNull()
    expect(parseThreeDMode(undefined)).toBeNull()
    expect(parseThreeDMode('3d')).toBeNull()
  })

  it.each([
    ['gallery', F(true, false, false)],
    ['live', F(true, true, false)],
    ['space', F(true, false, true)],
    ['both', F(true, true, true)],
    ['off', F(false, false, false)],
  ] as const)('빌드 모드 %s (주소에 ?proto= 없음)', (mode, flags) => {
    expect(parseProtoFlags('', mode)).toEqual(flags)
    expect(parseProtoFlags('?ref=x', mode)).toEqual(flags)
  })

  it('?proto= 가 빌드 모드를 덮어쓴다 (미리보기)', () => {
    expect(parseProtoFlags('?proto=live')).toEqual(F(true, true, false))
    expect(parseProtoFlags('?proto=space')).toEqual(F(true, false, true))
    expect(parseProtoFlags('?proto=both')).toEqual(F(true, true, true))
    expect(parseProtoFlags('?proto=live,space')).toEqual(F(true, true, true))
    expect(parseProtoFlags('?proto=gallery', 'both')).toEqual(F(true, false, false))
    expect(parseProtoFlags('?proto=off', 'both')).toEqual(F(false, false, false))
    expect(parseProtoFlags('?proto=live', 'off')).toEqual(F(true, true, false))
    // 주소창에서 쉼표가 %2C로 바뀌어도, proto를 두 번 써도 같다
    expect(parseProtoFlags('?proto=live%2Cspace')).toEqual(F(true, true, true))
    expect(parseProtoFlags('?proto=live&proto=space')).toEqual(F(true, true, true))
  })

  it('모르는 ?proto= 값만 있으면 빌드 모드 그대로, 대소문자·빈칸 무시', () => {
    expect(parseProtoFlags('?proto=other', 'space')).toEqual(F(true, false, true))
    expect(parseProtoFlags('?proto= Live , Space ')).toEqual(F(true, true, true))
  })

  it('?no3d 는 언제나 3D(회랑·시안 B)를 끈다 — 시안 A 맛보기는 2D 카드에 남는다', () => {
    expect(parseProtoFlags('?no3d')).toEqual(F(false, false, false))
    expect(parseProtoFlags('?proto=both&no3d')).toEqual(F(false, true, false))
    expect(parseProtoFlags('?no3d', 'both')).toEqual(F(false, true, false))
  })

  it('별도리 맛보기는 끌기 별지도가 기본, ?proto=…,steps 면 단계 도식', () => {
    expect(parseProtoFlags('?proto=live').starmap).toBe(true)
    expect(parseProtoFlags('', 'both').starmap).toBe(true)
    expect(parseProtoFlags('?proto=live,steps').starmap).toBe(false)
    expect(parseProtoFlags('?proto=steps', 'live')).toEqual(F(true, true, false, false))
    expect(parseProtoFlags('?proto=space').starmap).toBe(false)
  })

  it('브라우저 주소에서 읽고, 같은 주소면 같은 객체 (미리보기 빌드)', () => {
    window.history.replaceState({}, '', '/?proto=both')
    const a = readProtoFlags()
    expect(a.space).toBe(true)
    expect(readProtoFlags()).toBe(a)
    window.history.replaceState({}, '', '/?proto=live')
    expect(readProtoFlags().space).toBe(false)
  })
})
