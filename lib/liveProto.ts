/**
 * 시안 A(살아 있는 카드) 켜기 스위치. 주소에 ?proto=live 가 있을 때만 카드 안 맛보기가 보인다.
 * 같은 빌드에서 켠 화면과 끈 화면을 비교하기 위한 것이다. 서버·정적 HTML에서는 언제나 꺼져 있다.
 */
export function readLiveProto(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return new URLSearchParams(window.location.search).get('proto') === 'live'
  } catch {
    return false
  }
}

/** 맛보기가 있는 프로젝트 id → 종류 */
export const LIVE_DEMOS = {
  byeoltokki: 'char-count',
  byeoldori: 'star-scenario',
  'augment-janggi': 'janggi-board',
} as const

export type LiveDemoKind = (typeof LIVE_DEMOS)[keyof typeof LIVE_DEMOS]

export function liveDemoKind(projectId: string): LiveDemoKind | null {
  return Object.prototype.hasOwnProperty.call(LIVE_DEMOS, projectId)
    ? (LIVE_DEMOS as Record<string, LiveDemoKind>)[projectId]
    : null
}

/** 맛보기의 반짝임 등 계속 바뀌는 그림의 간격(ms). 바뀔 때마다 3D에서는 텍스처를 다시 올리므로 넉넉히 둔다. */
export const DEMO_TICK_MS = 250
