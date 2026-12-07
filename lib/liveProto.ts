/**
 * 시안 A(살아 있는 카드) 켜기 스위치. 주소에 ?proto=live(또는 both)가 있을 때만 카드 안 맛보기가 보인다.
 * 같은 빌드에서 켠 화면과 끈 화면을 비교하기 위한 것이다. 서버·정적 HTML에서는 언제나 꺼져 있다.
 * 스위치 읽기는 lib/protoFlags.ts.
 */
import { readProtoFlags } from '@/lib/protoFlags'

export function readLiveProto(): boolean {
  return readProtoFlags().live
}

/** 별도리 끌기 별지도(?proto=live,starmap). 꺼져 있으면 단계 도식만. */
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
