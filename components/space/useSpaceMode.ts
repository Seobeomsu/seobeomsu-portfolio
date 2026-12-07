'use client'
/**
 * 시안 B(설계도 공간)를 켤지 정한다. 모두 만족해야 3D:
 * - 3D 모드가 space·both (NEXT_PUBLIC_3D_MODE 빌드 기본값, 미리보기는 ?proto=space). ?no3d 면 끔
 * - HTML-in-Canvas + WebGL2 지원 (Projects와 같은 감지)
 * - 가로 768px·세로 500px 이상, 움직임 줄이기 꺼짐
 * 서버 스냅샷(정적 HTML)은 언제나 false → 2D.
 */
import { Component, useSyncExternalStore, type ReactNode } from 'react'
import { prefersReducedMotion, supportsHtmlInCanvas } from '@/lib/htmlInCanvas'
import { spaceProtoEnabled } from '@/lib/blueprintSpace'

const REDUCE_Q = '(prefers-reduced-motion: reduce)'
const WIDE_Q = '(min-width: 768px) and (min-height: 500px)'

const noopSubscribe = () => () => {}
const serverFalse = () => false
const hasMatchMedia = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function'
const isWide = () => hasMatchMedia() && window.matchMedia(WIDE_Q).matches

let canUseCache: boolean | null = null
const canUseSpaceHere = () => {
  if (canUseCache === null) {
    canUseCache = spaceProtoEnabled(window.location.search) && supportsHtmlInCanvas()
  }
  return canUseCache
}

const mediaSubscribers = new Map<string, (cb: () => void) => () => void>()
function subscribeMedia(query: string) {
  let sub = mediaSubscribers.get(query)
  if (!sub) {
    sub = (cb: () => void) => {
      if (!hasMatchMedia()) return () => {}
      const mq = window.matchMedia(query)
      mq.addEventListener('change', cb)
      return () => mq.removeEventListener('change', cb)
    }
    mediaSubscribers.set(query, sub)
  }
  return sub
}

export function useSpaceMode(): boolean {
  const can = useSyncExternalStore(noopSubscribe, canUseSpaceHere, serverFalse)
  const reduced = useSyncExternalStore(subscribeMedia(REDUCE_Q), prefersReducedMotion, serverFalse)
  const wide = useSyncExternalStore(subscribeMedia(WIDE_Q), isWide, serverFalse)
  return can && wide && !reduced
}

/** 3D 렌더 중 예외가 나도 페이지 전체가 내려가지 않고 원래 2D로 바뀌게 */
export class SpaceBoundary extends Component<{ onError: (reason: string) => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(error: unknown) {
    this.props.onError(String(error))
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}
