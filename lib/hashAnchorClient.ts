'use client'
/**
 * 해시(#projects 등)로 연 페이지가 3D로 바뀐 뒤에도 해시 자리에 있게 — 브라우저 쪽. 규칙은 lib/hashAnchor.ts.
 *
 * - 하이드레이션 때(첫 레이아웃 효과) 한 번: 주소의 해시, 지금 해시 자리에 있는지, 탐색 종류를 적고,
 *   사용자 입력(휠·터치·키·포인터·해시 이동)을 한 번이라도 보면 그 뒤로는 절대 스크롤하지 않는다.
 * - 2D → 3D로 바꾸는 곳(회랑·시안 B 히어로·타임라인)이 바꾼 직후 reanchorOnce(이름)을 부른다. 이름마다 한 번만.
 * - 다시 맞출 때는 언제나 즉시(behavior: 'instant') — html의 scroll-behavior: smooth를 덮어쓴다.
 *   그리기 전에 맞추므로 사용자는 밀린 화면을 보지 않는다(움직임 줄이기에서도 움직임 없음).
 */
import { useLayoutEffect } from 'react'
import { type NavType, desiredScrollY, hashTargetId, isAnchored, shouldReanchor } from '@/lib/hashAnchor'

interface State {
  targetId: string | null
  start: number
  navType: NavType
  anchoredAtStart: boolean
  interacted: boolean
  done: Set<string>
}

let state: State | null = null

/** 사용자가 스크롤하거나 페이지를 만지려는 신호. 우리 scrollTo가 내는 scroll 이벤트와 섞이지 않게 scroll은 듣지 않는다 */
const INTENT_EVENTS = ['wheel', 'touchstart', 'keydown', 'pointerdown', 'mousedown'] as const
const LISTEN = { capture: true, passive: true } as const

function targetOffset(id: string): number | null {
  const el = document.getElementById(id)
  if (!el) return null
  const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0
  return el.getBoundingClientRect().top - margin
}

function maxScrollY(): number {
  const root = document.scrollingElement ?? document.documentElement
  return root.scrollHeight - window.innerHeight
}

function readNavType(): NavType {
  try {
    const entry = performance.getEntriesByType?.('navigation')?.[0] as PerformanceNavigationTiming | undefined
    return entry?.type
  } catch {
    return undefined
  }
}

/** 처음 한 번만 잰다. 해시가 없으면 아무것도 듣지 않는다 */
export function initHashAnchor(): void {
  if (state || typeof window === 'undefined') return
  const s: State = {
    targetId: hashTargetId(window.location.hash),
    start: performance.now(),
    navType: readNavType(),
    anchoredAtStart: false,
    interacted: false,
    done: new Set(),
  }
  state = s
  if (!s.targetId) return
  s.anchoredAtStart = isAnchored(window.scrollY, targetOffset(s.targetId), maxScrollY())
  const stop = () => {
    s.interacted = true
    for (const t of INTENT_EVENTS) window.removeEventListener(t, stop, LISTEN)
    window.removeEventListener('hashchange', stop)
  }
  for (const t of INTENT_EVENTS) window.addEventListener(t, stop, LISTEN)
  window.addEventListener('hashchange', stop)
}

/** trigger마다 한 번: 규칙(shouldReanchor)이 허락하면 해시 자리로 즉시 다시 맞춘다. 맞췄으면 true */
export function reanchorOnce(trigger: string): boolean {
  initHashAnchor()
  const s = state
  if (!s || !s.targetId || s.done.has(trigger)) return false
  s.done.add(trigger)
  const offset = targetOffset(s.targetId)
  const scrollY = window.scrollY
  const max = maxScrollY()
  const go = shouldReanchor({
    targetId: s.targetId,
    targetOffset: offset,
    scrollY,
    maxScrollY: max,
    userInteracted: s.interacted,
    elapsedMs: performance.now() - s.start,
    navType: s.navType,
    anchoredAtStart: s.anchoredAtStart,
  })
  if (!go || offset === null) return false
  window.scrollTo({ top: desiredScrollY(scrollY, offset, max), behavior: 'instant' })
  return true
}

/**
 * 하이드레이션 때 처음 상태를 재고, swapped가 true가 되는 커밋 직후(그리기 전)에 한 번 다시 맞춘다.
 * 정적 HTML·서버에서는 아무것도 하지 않는다.
 */
export function useReanchorAfterSwap(trigger: string, swapped: boolean): void {
  useLayoutEffect(() => {
    initHashAnchor()
  }, [])
  useLayoutEffect(() => {
    if (swapped) reanchorOnce(trigger)
  }, [trigger, swapped])
}

/** 테스트 전용: 모듈 상태를 지운다 */
export function __resetHashAnchorForTests(): void {
  state = null
}
