'use client'
import { useCallback, useEffect, useState } from 'react'
import { track } from '@vercel/analytics'
import { extractRefParam, buildTrackingPayload } from '@/lib/analytics'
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
import { SpaceBoundary, useSpaceMode } from '@/components/space/useSpaceMode'
import { lazyComponent } from '@/components/lazyComponent'
import { useReanchorAfterSwap } from '@/lib/hashAnchorClient'

/** 시안 B 3D 히어로 코드는 켤 때만 받는다 (2D 방문자·첫 화면은 받지 않는다) */
const HeroSpace = lazyComponent(() => import('@/components/space/HeroSpace'))

/**
 * ?ref= 방문 기록. useSearchParams를 쓰면 Next가 가장 가까운 Suspense까지를 브라우저에서만 그려
 * 정적 HTML에서 첫 화면(h1)이 빠지므로, 마운트 뒤 location.search를 직접 읽는다(Suspense도 필요 없음).
 */
function VisitTracker() {
  useEffect(() => {
    const ref = extractRefParam(window.location.search)
    if (ref) {
      track('portfolio_visit', buildTrackingPayload(ref))
    }
  }, [])

  return null
}

export default function Hero() {
  return (
    <>
      <VisitTracker />
      <HeroView />
    </>
  )
}

function HeroView() {
  // 시안 B(?proto=space): 지원하는 브라우저에서만 3D 설계도 공간. 정적 HTML·그 밖의 경우는 아래 2D 그대로.
  const space = useSpaceMode()
  const [spaceFailed, setSpaceFailed] = useState(false)
  const onSpaceFail = useCallback((reason: string) => {
    console.warn('[proto-space] 히어로 3D를 끄고 2D로 보여 줍니다:', reason)
    setSpaceFailed(true)
  }, [])
  // 청크가 올 때까지는 2D 히어로를 그대로 둔다
  const spaceReady = HeroSpace.useReady(space && !spaceFailed, onSpaceFail)
  // 3D 히어로는 2D보다 높다(스크롤 트랙) — 해시로 연 페이지면 바꾼 직후(그리기 전) 해시 자리로 다시 맞춘다
  useReanchorAfterSwap('hero-space', spaceReady)

  if (spaceReady) {
    return (
      <SpaceBoundary onError={onSpaceFail}>
        <HeroSpace.Component onFail={onSpaceFail} />
      </SpaceBoundary>
    )
  }

  return (
    <section
      id="hero"
      className="relative min-h-screen overflow-hidden bg-ink flex items-center"
    >
      {/* 배경 레이어: 설계도 그리드 + 글로우 + 스캔라인 */}
      <div
        className="blueprint-grid absolute inset-0 opacity-60"
        style={{ maskImage: 'radial-gradient(ellipse 80% 70% at 35% 45%, #000 55%, transparent 100%)', WebkitMaskImage: 'radial-gradient(ellipse 80% 70% at 35% 45%, #000 55%, transparent 100%)' }}
        aria-hidden
      />
      <div className="blueprint-grid-major absolute inset-0 opacity-40" aria-hidden />
      <div
        className="absolute inset-0"
        style={{ backgroundImage: 'radial-gradient(600px 400px at 68% 42%, rgba(62,224,208,0.10), transparent 70%), radial-gradient(500px 360px at 22% 78%, rgba(255,182,77,0.06), transparent 70%)' }}
        aria-hidden
      />
      <div className="scanlines absolute inset-0 opacity-40" aria-hidden />

      {/* 모서리 등록 마크 */}
      <CornerMark pos="tl" /><CornerMark pos="tr" /><CornerMark pos="bl" /><CornerMark pos="br" />

      {/* 좌측 세로 계측 라벨 */}
      <div className="absolute left-6 top-1/2 -translate-y-1/2 hidden lg:flex flex-col items-center gap-3" aria-hidden>
        <span className="font-mono text-[10px] tracking-[0.3em] text-muted [writing-mode:vertical-rl] rotate-180">
          SECTION.00 / HERO
        </span>
        <span className="w-px h-24 bg-line-2" />
      </div>

      {/* 콘텐츠 */}
      <div className="relative z-10 w-full max-w-6xl mx-auto px-6 sm:px-10 lg:px-20 py-28">
        {/* 상단 주석 라인 */}
        <div className="reveal flex items-center justify-between font-mono text-[11px] text-muted mb-10 border-b border-line-2 pb-3" style={{ ['--d' as string]: '0s' }}>
          <AnnotationLine />
        </div>

        {/* 상태 배지 */}
        <div className="reveal inline-flex items-center gap-2.5 font-mono text-[12px] mb-8" style={{ ['--d' as string]: '0.06s' }}>
          <StatusBadge />
        </div>

        {/* 헤드라인 */}
        <p className="reveal font-mono text-[12px] tracking-[0.25em] text-amber mb-4" style={{ ['--d' as string]: '0.12s' }}>
          <Eyebrow />
        </p>
        <Headline reveal className="font-kr font-bold text-fg leading-[1.08] tracking-tight text-[clamp(2.4rem,6.5vw,4.75rem)]" />

        {/* 서브카피 */}
        <div className="reveal mt-7 font-mono text-[13.5px] leading-relaxed text-fg-dim max-w-xl space-y-1.5" style={{ ['--d' as string]: '0.34s' }}>
          <SubCopy />
        </div>

        {/* 스택 토큰 */}
        <div className="reveal mt-8 flex flex-wrap gap-2 font-mono text-[12px]" style={{ ['--d' as string]: '0.42s' }}>
          <StackChips />
        </div>

        {/* 계측 패널 — 측정된 성과 */}
        <div className="reveal mt-12" style={{ ['--d' as string]: '0.5s' }}>
          <div className="flex items-center gap-3 font-mono text-[11px] text-muted mb-3">
            <MetricsHeading />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-px bg-line-2 border border-line-2 rounded-md overflow-hidden">
            <MetricCells />
          </div>
        </div>

        {/* CTA */}
        <div className="reveal mt-11 flex flex-wrap items-center gap-3" style={{ ['--d' as string]: '0.58s' }}>
          <CtaLinks />
        </div>
      </div>

      {/* 하단 스크롤 인디케이터 */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 font-mono text-[10px] text-muted" aria-hidden>
        <span className="tracking-[0.3em]">SCROLL</span>
        <span className="w-px h-8 bg-gradient-to-b from-signal/60 to-transparent" />
      </div>
    </section>
  )
}
