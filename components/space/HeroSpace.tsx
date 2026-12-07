'use client'
/**
 * 시안 B — 히어로를 3D 설계도 공간으로 (?proto=space 에서만).
 * 히어로 내용(이름·스택·성과)이 설계도 바닥 위에 선 패널 3장이 된다.
 * 스크롤하면 카메라가 앞·아래로 다가가며 패널이 한 판으로 평평해지고(CSS 1px = 화면 1px),
 * 붙박이 구간이 끝나면 그대로 아래 섹션으로 이어진다.
 */
import { useCallback, useMemo, useRef } from 'react'
import SpaceCanvas, { type SpacePanel } from '@/components/space/SpaceCanvas'
import {
  AnnotationLine,
  CornerMark,
  CtaLinks,
  Eyebrow,
  Headline,
  MetricCells,
  MetricsHeading,
  StackChips,
  StatusBadge,
  SubCopy,
} from '@/components/sections/heroParts'
import {
  HERO_MAIN_W,
  HERO_METRICS_W,
  HERO_STACK_W,
  HERO_TRACK_EXTRA,
  heroBackdropAlpha,
  heroScene,
  stickyProgress,
} from '@/lib/blueprintSpace'

/** 붙박이 구간 길이: 화면 높이 + 이만큼 스크롤하는 동안 카메라가 움직인다 (장면 계산과 같은 값) */
const TRACK_EXTRA_VH = HERO_TRACK_EXTRA * 100

const panelFrame = 'rounded-md border border-line-2 bg-ink-2 shadow-[0_0_0_1px_rgba(62,224,208,0.06)]'

function SheetLabel({ children }: { children: string }) {
  return (
    <div className="flex items-center gap-2 font-mono text-[10px] tracking-[0.25em] text-muted mb-5" aria-hidden>
      <span className="w-1.5 h-1.5 bg-signal rotate-45" />
      {children}
      <span className="flex-1 h-px bg-line-2" />
    </div>
  )
}

export default function HeroSpace({ onFail }: { onFail: (reason: string) => void }) {
  const backdropRef = useRef<HTMLDivElement>(null)

  const progressOf = useCallback((canvas: HTMLCanvasElement) => {
    const track = canvas.closest('section')
    if (!track) return 0
    const r = track.getBoundingClientRect()
    return stickyProgress(r.top, r.height, window.innerHeight)
  }, [])

  // 거의 평평해지면 3D 바닥 대신 원래 2D 설계도 격자가 다시 깔린다 → 아래 섹션과 자연스럽게 이어짐
  const onProgress = useCallback((p: number) => {
    const el = backdropRef.current
    if (el) el.style.opacity = String(0.6 * heroBackdropAlpha(p))
  }, [])

  const panels = useMemo<SpacePanel[]>(
    () => [
      {
        key: 'main',
        width: HERO_MAIN_W,
        className: `${panelFrame} p-9`,
        node: (
          <>
            <div className="flex items-center justify-between font-mono text-[11px] text-muted mb-8 border-b border-line-2 pb-3">
              <AnnotationLine still />
            </div>
            <div className="inline-flex items-center gap-2.5 font-mono text-[12px] mb-7">
              <StatusBadge still />
            </div>
            <p className="font-mono text-[12px] tracking-[0.25em] text-amber mb-4"><Eyebrow /></p>
            <Headline still className="font-kr font-bold text-fg leading-[1.08] tracking-tight text-[58px]" />
            <div className="mt-6 font-mono text-[13.5px] leading-relaxed text-fg-dim space-y-1.5">
              <SubCopy />
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <CtaLinks />
            </div>
          </>
        ),
      },
      {
        key: 'stack',
        width: HERO_STACK_W,
        className: `${panelFrame} p-6`,
        node: (
          <>
            <SheetLabel>SHEET 02 / STACK</SheetLabel>
            <div className="flex flex-wrap gap-2 font-mono text-[12px]">
              <StackChips />
            </div>
          </>
        ),
      },
      {
        key: 'metrics',
        width: HERO_METRICS_W,
        className: `${panelFrame} p-5`,
        node: (
          <>
            <div className="flex items-center gap-3 font-mono text-[11px] text-muted mb-3">
              <MetricsHeading />
            </div>
            <div className="grid grid-cols-3 gap-px bg-line-2 border border-line-2 rounded-md overflow-hidden">
              <MetricCells />
            </div>
          </>
        ),
      },
    ],
    [],
  )

  return (
    <section id="hero" className="relative bg-ink" style={{ height: `calc(100vh + ${TRACK_EXTRA_VH}vh)` }}>
      <div className="sticky top-0 h-screen overflow-hidden">
        {/* 평평해질 때 다시 보이는 2D 설계도 격자 (처음에는 0) */}
        <div ref={backdropRef} className="absolute inset-0" style={{ opacity: 0 }} aria-hidden>
          <div className="blueprint-grid absolute inset-0" />
        </div>
        <div
          className="absolute inset-0"
          style={{ backgroundImage: 'radial-gradient(700px 420px at 55% 40%, rgba(62,224,208,0.09), transparent 70%), radial-gradient(500px 360px at 22% 78%, rgba(255,182,77,0.05), transparent 70%)' }}
          aria-hidden
        />
        <CornerMark pos="tl" /><CornerMark pos="tr" /><CornerMark pos="bl" /><CornerMark pos="br" />

        <SpaceCanvas
          label="hero"
          panels={panels}
          scene={heroScene}
          progressOf={progressOf}
          onProgress={onProgress}
          onFail={onFail}
          className="absolute inset-0 block w-full h-full"
        />

        <div className="pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 font-mono text-[10px] text-muted" aria-hidden>
          <span className="tracking-[0.3em]">SCROLL</span>
          <span className="w-px h-8 bg-gradient-to-b from-signal/60 to-transparent" />
        </div>
      </div>
    </section>
  )
}
