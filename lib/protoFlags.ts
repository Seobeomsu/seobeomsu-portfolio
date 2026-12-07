/**
 * 시안 스위치 읽기. 주소의 ?proto= 값(쉼표로 여러 개)으로 시안을 켠다. 서버·정적 HTML에서는 모두 꺼져 있다.
 *
 * | ?proto=        | 시안 A 살아 있는 카드 | 시안 B 설계도 공간 | 별도리 별지도 맛보기 |
 * |----------------|------------------|----------------|------------------|
 * | live           | 켬               |                | (단계 도식)        |
 * | space          |                  | 켬             |                  |
 * | both           | 켬               | 켬             | (단계 도식)        |
 * | live,starmap   | 켬               |                | 켬               |
 * | both,starmap   | 켬               | 켬             | 켬               |
 *
 * 별도리 별지도(StarMapDemo)는 배포 빌드에서 그리기가 멈추는 문제가 알려져 있어(fix/starmap-freeze에서 고치는 중)
 * 'starmap'을 따로 붙여야만 나온다. 기본은 끌기 없는 단계 도식(StarStepsDemo).
 * ?no3d 는 3D만 끈다(시안 B는 3D만 있으므로 꺼지고, 시안 A는 2D 카드에서 그대로 보인다).
 */
export interface ProtoFlags {
  /** 시안 A: 카드 안 맛보기 */
  live: boolean
  /** 시안 B: 3D 히어로·경력 타임라인 */
  space: boolean
  /** 별도리 끌기 별지도 맛보기(알려진 멈춤 문제 때문에 따로 켬) */
  starmap: boolean
}

export const NO_FLAGS: ProtoFlags = { live: false, space: false, starmap: false }

export function parseProtoFlags(search: string): ProtoFlags {
  let q: URLSearchParams
  try {
    q = new URLSearchParams(search)
  } catch {
    return NO_FLAGS
  }
  const tokens = new Set(
    q
      .getAll('proto')
      .flatMap((v) => v.split(','))
      .map((v) => v.trim().toLowerCase())
      .filter(Boolean),
  )
  const both = tokens.has('both')
  const live = both || tokens.has('live')
  return {
    live,
    space: (both || tokens.has('space')) && !q.has('no3d'),
    // 별지도는 맛보기 안의 것이라 시안 A가 켜져 있을 때만 뜻이 있다
    starmap: live && tokens.has('starmap'),
  }
}

let cache: { search: string; flags: ProtoFlags } | null = null

/** 브라우저에서 지금 주소의 스위치. 같은 주소면 같은 객체(useSyncExternalStore용). */
export function readProtoFlags(): ProtoFlags {
  if (typeof window === 'undefined') return NO_FLAGS
  const search = window.location.search
  if (!cache || cache.search !== search) cache = { search, flags: parseProtoFlags(search) }
  return cache.flags
}
