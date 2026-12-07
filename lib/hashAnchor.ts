/**
 * 주소에 #projects·#experience·#contact 같은 해시를 달고 처음 열었을 때, 3D(회랑·시안 B 히어로·타임라인)가
 * 뒤늦게 2D를 갈아 끼우며 높이가 바뀌어 브라우저가 이미 맞춰 둔 자리에서 밀리는 문제를 바로잡는 규칙 (순수 함수).
 * 브라우저 쪽 실행은 lib/hashAnchorClient.ts.
 *
 * 다시 맞출지(shouldReanchor)는 아래를 모두 만족할 때만:
 * - 처음 주소에 해시가 있었고 그 요소가 있다
 * - 그 뒤 사용자가 스크롤·키·포인터·터치·해시 이동을 한 적이 없다 (사용자 스크롤과 싸우지 않는다)
 * - 페이지를 연 지 REANCHOR_MAX_AGE_MS 안이다
 * - 새로 연 페이지(navigate)이거나, 새로 고침·뒤로 가기(브라우저가 예전 스크롤을 되살린다)라면
 *   처음 잴 때 이미 해시 자리에 있었다 — 되살린 다른 자리를 덮어쓰지 않는다
 * - 지금 자리가 맞출 자리에서 REANCHOR_TOLERANCE_PX보다 멀다 (끝까지 내려가도 못 닿는 자리는 맨 끝으로 친다)
 */

export const REANCHOR_TOLERANCE_PX = 2
export const REANCHOR_MAX_AGE_MS = 30_000

/** '#projects' → 'projects'. 비었거나 이상한 값(공백·#:~:text 등)은 null */
export function hashTargetId(hash: string): string | null {
  const raw = hash.startsWith('#') ? hash.slice(1) : hash
  if (!raw) return null
  let id: string
  try {
    id = decodeURIComponent(raw)
  } catch {
    return null
  }
  return /^[A-Za-z][\w-]*$/.test(id) ? id : null
}

/**
 * 해시 요소가 맞춰질 스크롤 위치. targetOffset = 요소 위쪽(뷰포트 기준) − scroll-margin-top.
 * 페이지 끝을 넘을 수 없으므로 [0, maxScrollY]로 자른다(브라우저의 해시 이동과 같은 결과).
 */
export function desiredScrollY(scrollY: number, targetOffset: number, maxScrollY: number): number {
  return Math.min(Math.max(0, scrollY + targetOffset), Math.max(0, maxScrollY))
}

export type NavType = 'navigate' | 'reload' | 'back_forward' | 'prerender' | string | undefined

export interface ReanchorInput {
  /** 처음 주소의 해시 id (hashTargetId), 없으면 null */
  targetId: string | null
  /** 해시 요소 위쪽 − scroll-margin-top (뷰포트 기준 px). 요소가 없으면 null */
  targetOffset: number | null
  scrollY: number
  maxScrollY: number
  /** 처음 연 뒤 사용자가 스크롤·키·포인터·터치·해시 이동을 했는지 */
  userInteracted: boolean
  /** 처음 잰 뒤 지난 시간 */
  elapsedMs: number
  /** performance navigation 항목의 type */
  navType: NavType
  /** 처음(하이드레이션 때) 잴 때 해시 자리에 있었는지 */
  anchoredAtStart: boolean
}

export function shouldReanchor(i: ReanchorInput): boolean {
  if (!i.targetId || i.targetOffset === null || !Number.isFinite(i.targetOffset)) return false
  if (i.userInteracted) return false
  if (!(i.elapsedMs >= 0 && i.elapsedMs <= REANCHOR_MAX_AGE_MS)) return false
  // 새로 고침·뒤로 가기는 브라우저가 예전 스크롤 자리를 되살린다 — 처음부터 해시 자리였을 때만 따라간다
  const restoring = i.navType === 'reload' || i.navType === 'back_forward'
  if (restoring && !i.anchoredAtStart) return false
  const want = desiredScrollY(i.scrollY, i.targetOffset, i.maxScrollY)
  return Math.abs(want - i.scrollY) > REANCHOR_TOLERANCE_PX
}

/** 처음 잴 때 해시 자리에 있었는지 (끝까지 내려가 못 닿는 자리 포함) */
export function isAnchored(scrollY: number, targetOffset: number | null, maxScrollY: number): boolean {
  if (targetOffset === null || !Number.isFinite(targetOffset)) return false
  return Math.abs(desiredScrollY(scrollY, targetOffset, maxScrollY) - scrollY) <= REANCHOR_TOLERANCE_PX
}
