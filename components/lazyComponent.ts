'use client'
/**
 * 3D 코드를 필요할 때만 받는다 (동적 import → 번들러가 따로 청크로 나눈다).
 *
 * React.lazy + Suspense 대신 쓰는 이유: Suspense 대체 화면은 새로 마운트되므로, 이미 보이던 2D 화면(히어로 등장 애니메이션,
 * 프로젝트 그리드)이 한 번 더 그려지며 번쩍인다. 여기서는 청크가 올 때까지 지금의 2D를 그대로 두었다가 다 오면 3D로 바꾼다.
 * 정적 HTML(서버)에서는 언제나 준비 안 됨 → 2D 마크업은 그대로다.
 *
 * 쓰는 법 (모듈 맨 위에서 한 번):
 *   const Gallery = lazyComponent(() => import('./ProjectsGallery3D'))
 *   const ready = Gallery.useReady(want3d, onFail)   // 컴포넌트 안
 *   {ready ? <Gallery.Component {...props} /> : <2D />}
 *
 * - enabled가 처음 true가 될 때 한 번만 받는다. 받은 모듈은 페이지 안에서 기억한다(다시 마운트돼도 바로).
 * - 받기에 실패하면(네트워크 등) onError → 부모가 2D로 남는다.
 */
import { createElement, useEffect, useState, type ComponentType } from 'react'

export interface LazyComponent<P> {
  /** 모듈 수준의 고정된 컴포넌트. 준비되기 전에는 아무것도 그리지 않는다 */
  Component: ComponentType<P>
  /** enabled면 받기 시작하고, 다 받았으면 true */
  useReady(enabled: boolean, onError: (reason: string) => void): boolean
}

export function lazyComponent<P extends object>(load: () => Promise<{ default: ComponentType<P> }>): LazyComponent<P> {
  let loaded: ComponentType<P> | null = null
  let pending: Promise<ComponentType<P>> | null = null
  const fetchOnce = () => {
    if (!pending) {
      pending = load().then((m) => (loaded = m.default))
      // 실패하면 다음 마운트에서 다시 시도할 수 있게
      pending.catch(() => {
        pending = null
      })
    }
    return pending
  }

  function Component(props: P) {
    // loaded는 한 번 정해지면 바뀌지 않는 모듈 값이라 매 렌더 같은 컴포넌트다
    return loaded ? createElement(loaded, props) : null
  }

  function useReady(enabled: boolean, onError: (reason: string) => void): boolean {
    const [ready, setReady] = useState(() => loaded !== null)
    useEffect(() => {
      if (!enabled || ready) return
      let alive = true
      fetchOnce().then(
        () => {
          if (alive) setReady(true)
        },
        (e: unknown) => {
          if (alive) onError(`3D chunk failed to load: ${String(e)}`)
        },
      )
      return () => {
        alive = false
      }
    }, [enabled, ready, onError])
    return enabled && ready
  }

  return { Component, useReady }
}
