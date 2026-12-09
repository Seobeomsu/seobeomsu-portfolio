/**
 * 3D 보기 설정. 기본값은 빌드 때 정하고(NEXT_PUBLIC_3D_MODE), 주소의 ?proto= 로 미리보기에서 덮어쓸 수 있다.
 * 서버·정적 HTML에서는 언제나 모두 꺼져 있다(2D). 브라우저에서 기능 감지를 통과해야 실제로 3D가 뜬다.
 *
 * | 모드 (NEXT_PUBLIC_3D_MODE 또는 ?proto=) | 3D 회랑 | 시안 A 살아 있는 카드(맛보기) | 시안 B 설계도 공간(3D 히어로·타임라인) |
 * |---------------------------------------|--------|---------------------------|----------------------------------|
 * | gallery (기본)                          | 켬     |                           |                                  |
 * | live                                  | 켬     | 켬                        |                                  |
 * | space                                 | 켬     |                           | 켬                               |
 * | both                                  | 켬     | 켬                        | 켬                               |
 * | off                                   |        |                           |                                  |
 *
 * - ?proto= 는 미리보기 빌드에서만 듣는다: 빌드 때 NEXT_PUBLIC_SHOW_DRAFTS=1 또는 NEXT_PUBLIC_ALLOW_PROTO=1.
 *   배포 빌드(기본)에서는 무시하고 NEXT_PUBLIC_3D_MODE만 따른다 — 방문자가 주소로 시안을 켤 수 없게.
 * - ?proto= 는 쉼표로 여러 개를 쓸 수 있다(live,space = both). 모르는 값만 있으면 빌드 기본값 그대로.
 * - ?no3d 는 언제나 3D(회랑·시안 B)를 끈다. 시안 A 맛보기는 2D 카드에서 그대로 보인다.
 * - 별도리 맛보기는 끌기 별지도(StarMapDemo, fix/starmap-freeze로 고침)가 기본이다.
 *   ?proto=live,steps 처럼 steps를 붙이면 끌기 없는 단계 도식(StarStepsDemo)으로 바꿔 볼 수 있다.
 */
export type ThreeDMode = 'gallery' | 'live' | 'space' | 'both' | 'off'

export const THREE_D_MODES: readonly ThreeDMode[] = ['gallery', 'live', 'space', 'both', 'off']

export const DEFAULT_3D_MODE: ThreeDMode = 'gallery'

/** 모드 이름 읽기(대소문자·빈칸 무시). 모르는 값은 null. */
export function parseThreeDMode(value: string | undefined | null): ThreeDMode | null {
  const v = (value ?? '').trim().toLowerCase()
  return (THREE_D_MODES as readonly string[]).includes(v) ? (v as ThreeDMode) : null
}

/**
 * 빌드 때 정한 기본 모드. NEXT_PUBLIC_ 변수는 빌드 때 번들에 글자 그대로 박힌다(정적 내보내기라 배포 뒤에는 못 바꾼다).
 * 비었거나 모르는 값이면 gallery.
 */
export const BUILD_3D_MODE: ThreeDMode = parseThreeDMode(process.env.NEXT_PUBLIC_3D_MODE) ?? DEFAULT_3D_MODE

/**
 * 주소의 ?proto= 덮어쓰기를 들을지. 미리보기 빌드(NEXT_PUBLIC_SHOW_DRAFTS=1 또는 NEXT_PUBLIC_ALLOW_PROTO=1)에서만 true.
 * 함수로 두는 이유: 테스트에서 process.env를 바꿔 두 경우를 보려고. 번들에는 빌드 때 값이 글자 그대로 박힌다.
 * ?no3d 는 이 설정과 상관없이 언제나 듣는다.
 */
export function protoOverrideAllowed(): boolean {
  return process.env.NEXT_PUBLIC_SHOW_DRAFTS === '1' || process.env.NEXT_PUBLIC_ALLOW_PROTO === '1'
}

export interface ProtoFlags {
  /** 3D 회랑(프로젝트 커버플로) — 기능 감지를 통과한 브라우저에서만 실제로 뜬다 */
  gallery: boolean
  /** 시안 A: 카드 안 맛보기 */
  live: boolean
  /** 시안 B: 3D 히어로·경력 타임라인 */
  space: boolean
  /** 별도리 맛보기를 끌기 별지도로(기본). false면 단계 도식 */
  starmap: boolean
}

export const NO_FLAGS: ProtoFlags = { gallery: false, live: false, space: false, starmap: false }

/** 주소의 ?proto= 값에서 모드 고르기. 모드를 가리키는 값이 없으면 null(빌드 기본값을 쓴다). */
function modeFromTokens(tokens: Set<string>): ThreeDMode | null {
  if (tokens.has('off')) return 'off'
  const both = tokens.has('both') || (tokens.has('live') && tokens.has('space'))
  if (both) return 'both'
  if (tokens.has('live')) return 'live'
  if (tokens.has('space')) return 'space'
  if (tokens.has('gallery')) return 'gallery'
  return null
}

export function parseProtoFlags(
  search: string,
  buildMode: ThreeDMode = BUILD_3D_MODE,
  allowProto: boolean = protoOverrideAllowed(),
): ProtoFlags {
  let q: URLSearchParams
  try {
    q = new URLSearchParams(search)
  } catch {
    q = new URLSearchParams()
  }
  // 배포 빌드에서는 ?proto= 를 통째로 무시한다(steps 포함)
  const tokens = new Set(
    allowProto
      ? q
          .getAll('proto')
          .flatMap((v) => v.split(','))
          .map((v) => v.trim().toLowerCase())
          .filter(Boolean)
      : [],
  )
  const mode = modeFromTokens(tokens) ?? buildMode
  const no3d = q.has('no3d')
  const live = mode === 'live' || mode === 'both'
  return {
    gallery: mode !== 'off' && !no3d,
    live,
    space: (mode === 'space' || mode === 'both') && !no3d,
    // 별지도는 맛보기 안의 것이라 시안 A가 켜져 있을 때만 뜻이 있다
    starmap: live && !tokens.has('steps'),
  }
}

let cache: { search: string; allow: boolean; flags: ProtoFlags } | null = null

/** 브라우저에서 지금 주소의 설정. 같은 주소면 같은 객체(useSyncExternalStore용). */
export function readProtoFlags(): ProtoFlags {
  if (typeof window === 'undefined') return NO_FLAGS
  const search = window.location.search
  const allow = protoOverrideAllowed()
  if (!cache || cache.search !== search || cache.allow !== allow) {
    cache = { search, allow, flags: parseProtoFlags(search, BUILD_3D_MODE, allow) }
  }
  return cache.flags
}
