'use client'
/**
 * 맛보기 공용 조각. 3D 회랑에서는 카드 모습이 바뀔 때마다 텍스처를 다시 올리므로,
 * 시계(useInterval)는 부르는 쪽이 on=false로 끌 수 있게 하고 탭이 숨으면 건너뛴다.
 */
import { useEffect, useRef, useState } from 'react'
import type { Project } from '@/data/projects'

export interface DemoProps {
  project: Project
  /** 계속 바뀌는 그림(반짝임·밭 시계)을 돌려도 되는지 */
  animate: boolean
  /** 3D 회랑의 가운데가 아닌 카드에서는 -1 */
  tabIndex?: number
}

export function DemoHeader({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="mb-2 pr-24">
      <p className="font-mono text-[9px] tracking-widest text-signal mb-1">{'// LIVE DEMO · 시연용'}</p>
      <h3 className="font-kr text-[15px] font-bold text-fg leading-snug">{title}</h3>
      <p className="text-[11px] text-muted leading-snug mt-0.5">{sub}</p>
    </div>
  )
}

export const NOTE = 'text-[10px] text-muted leading-snug mt-auto pt-2'

/** 맛보기 안 누르는 대상의 최소 크기(CSS px). 터치·WCAG 2.5.8 기준 — 단추는 min-h-6(24px)으로 맞춘다 */
export const TAP_MIN = 24

export const BTN =
  'inline-flex items-center justify-center gap-1 min-h-6 min-w-6 font-mono text-[11px] border px-2.5 py-1 rounded-sm transition-colors aria-disabled:opacity-30 aria-disabled:pointer-events-none'
export const BTN_QUIET = `${BTN} text-fg-dim border-line-2 hover:border-signal/40 hover:text-signal`
export const BTN_SIGNAL = `${BTN} text-signal border-signal/30 hover:bg-signal/10`

/** on일 때만 ms 간격으로 fn을 부른다. 탭이 숨으면 건너뛴다. */
export function useInterval(on: boolean, ms: number, fn: () => void) {
  const fnRef = useRef(fn)
  useEffect(() => {
    fnRef.current = fn
  })
  useEffect(() => {
    if (!on) return
    const t = window.setInterval(() => {
      if (document.hidden) return
      fnRef.current()
    }, ms)
    return () => window.clearInterval(t)
  }, [on, ms])
}

/** on일 때만 1씩 오르는 틱 */
export function useTicker(on: boolean, ms: number) {
  const [tick, setTick] = useState(0)
  useInterval(on, ms, () => setTick((n) => n + 1))
  return tick
}

/** 두 가지 중 하나를 고르는 단추 묶음(aria-pressed). 레일독·동아리 비교 도식이 쓴다. */
export function Toggle<T extends string>({
  label,
  value,
  options,
  onChange,
  tabIndex,
}: {
  label: string
  value: T
  options: readonly { value: T; label: string }[]
  onChange: (v: T) => void
  tabIndex?: number
}) {
  return (
    <div role="group" aria-label={label} className="flex border border-line-2 rounded-sm overflow-hidden w-fit mb-2">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          tabIndex={tabIndex}
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={`min-h-6 font-mono text-[11px] px-2.5 py-1 transition-colors ${
            value === o.value ? 'bg-signal/15 text-signal' : 'text-fg-dim hover:text-signal'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
