/**
 * 시안 A(살아 있는 카드) 켜기 스위치. 3D 모드가 live·both 일 때만 카드 안 맛보기가 보인다
 * (빌드 기본값 NEXT_PUBLIC_3D_MODE, 미리보기에서는 ?proto=live 로 덮어씀). 서버·정적 HTML에서는 언제나 꺼져 있다.
 * 설정 읽기는 lib/protoFlags.ts.
 */
import type { Locale } from '@/lib/content'
import { readProtoFlags } from '@/lib/protoFlags'

/**
 * 맛보기를 보여 줄 언어. 맛보기 안의 글(별 이름·안내·단추)이 아직 한국어뿐이라 영어판(/en/)에서는 끈다.
 * 영어 맛보기 글을 만들면 여기에 'en'을 더한다.
 */
export const LIVE_DEMO_LOCALES: readonly Locale[] = ['ko']

export function liveDemosIn(locale: Locale): boolean {
  return LIVE_DEMO_LOCALES.includes(locale)
}

export function readLiveProto(): boolean {
  return readProtoFlags().live
}

/** 별도리 끌기 별지도(시안 A의 기본). ?proto=live,steps 면 단계 도식. */
export function readStarMapProto(): boolean {
  return readProtoFlags().starmap
}

/** 맛보기가 있는 프로젝트 id → 종류. 행운토끼·바이엇은 맛보기 없음. */
export const LIVE_DEMOS = {
  'rabbit-farmer': 'idle-farm',
  byeoldori: 'star-map',
  byeoltokki: 'mini-tools',
  'augment-janggi': 'janggi-moves',
  raildock: 'data-path',
  'club-homepage': 'anon-post',
} as const

export type LiveDemoKind = (typeof LIVE_DEMOS)[keyof typeof LIVE_DEMOS]

export function liveDemoKind(projectId: string): LiveDemoKind | null {
  return Object.prototype.hasOwnProperty.call(LIVE_DEMOS, projectId)
    ? (LIVE_DEMOS as Record<string, LiveDemoKind>)[projectId]
    : null
}

/** 카드의 맛보기 단추 글자. 직접 해 보는 것은 '미리 해보기', 비교 도식은 그에 맞는 말 */
export const DEMO_OPEN_LABEL: Record<LiveDemoKind, string> = {
  'idle-farm': '미리 해보기',
  'star-map': '미리 해보기',
  'mini-tools': '미리 해보기',
  'janggi-moves': '미리 해보기',
  'data-path': '구조 보기',
  'anon-post': '비교해 보기',
}

/** 맛보기의 반짝임 등 계속 바뀌는 그림의 간격(ms). 바뀔 때마다 3D에서는 텍스처를 다시 올리므로 넉넉히 둔다. */
export const DEMO_TICK_MS = 250

/** 파머 버니 맛보기의 밭 시계(ms). 자라는 칸이 있을 때만 돈다. */
export const FARM_TICK_MS = 1000
