'use client'
/**
 * 히어로 내용 조각. 2D 히어로(Hero.tsx)와 시안 B 3D 히어로(HeroSpace.tsx)가 같은 글을 쓰도록 나눠 둔다.
 * still: 3D 패널 안에서는 끝없이 도는 애니메이션(깜빡이는 커서·핑)을 끈다 —
 * HTML-in-Canvas는 내용이 바뀔 때마다 텍스처를 다시 올리므로, 멈춰 있을 때 GPU를 안 쓰게.
 * 글은 언어별 data/ui.tsx(ui.hero)에서 — 한국어 / 영어(/en/)가 같은 조각을 쓴다.
 */
import { useEffect, useState } from 'react'
import { useContent } from '@/lib/locale'

export const STACKS = [
  { label: 'Java', main: true },
  { label: 'Spring Boot', main: true },
  { label: 'JPA / MySQL', main: true },
  { label: 'AWS · GCP', main: false },
  { label: 'Docker', main: false },
  { label: 'Redis', main: false },
]

/** 수치 카운트업 — 기본값은 최종값이라 JS가 안 돌아도 정확한 숫자가 보인다 */
export function CountUp({ target }: { target: number }) {
  const [n, setN] = useState(target)
  useEffect(() => {
    let raf = 0
    const start = performance.now()
    const dur = 1300
    const ease = (p: number) => 1 - Math.pow(1 - p, 3)
    setN(0)
    const tick = (t: number) => {
      const p = Math.min((t - start) / dur, 1)
      setN(Math.round(target * ease(p)))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target])
  return <>{n}</>
}

/** 모서리 등록 마크 (설계도 정합 마크) */
export function CornerMark({ pos }: { pos: 'tl' | 'tr' | 'bl' | 'br' }) {
  const base = 'absolute w-3 h-3 border-signal/50'
  const map = {
    tl: 'top-6 left-6 border-t border-l',
    tr: 'top-6 right-6 border-t border-r',
    bl: 'bottom-6 left-6 border-b border-l',
    br: 'bottom-6 right-6 border-b border-r',
  }
  return <span className={`${base} ${map[pos]}`} aria-hidden />
}

/** 상단 주석 라인 안쪽 */
export function AnnotationLine({ still }: { still?: boolean }) {
  return (
    <>
      <span className="text-fg-dim">SBS<span className="text-signal">:</span>~/portfolio<span className={still ? 'text-signal' : 'cursor-blink text-signal'}>▊</span></span>
      <span className="hidden sm:inline">seobeomsu.github.io · build 2026</span>
    </>
  )
}

/** 상태 배지 안쪽 */
export function StatusBadge({ still }: { still?: boolean }) {
  return (
    <>
      <span className="inline-flex items-center gap-2 rounded-sm border border-signal/30 bg-signal/[0.07] px-2.5 py-1.5 text-signal">
        <span className="relative flex w-1.5 h-1.5">
          {!still && <span className="absolute inline-flex w-full h-full rounded-full bg-signal opacity-60 animate-ping" />}
          <span className="relative inline-flex w-1.5 h-1.5 rounded-full bg-signal" />
        </span>
        OPEN TO WORK
      </span>
      <span className="text-muted">{useContent().ui.hero.status}</span>
    </>
  )
}

/** 헤드라인 위 한 줄 (01 — 문제를 구조로.) */
export function Eyebrow() {
  return <>{useContent().ui.hero.tagline}</>
}

/** 헤드라인(h1). reveal이면 줄마다 나타나는 애니메이션 */
export function Headline({ className, reveal, still }: { className: string; reveal?: boolean; still?: boolean }) {
  const h = useContent().ui.hero.headline
  const line = (d: string) =>
    reveal ? { className: 'reveal block', style: { ['--d' as string]: d } } : { className: 'block' }
  return (
    <h1 className={className}>
      <span {...line('0.18s')}>{h.line1}</span>
      <span {...line('0.26s')}>
        {h.before}
        {/* 대괄호 대비 /60 — WCAG AA (50b3782) */}
        <span className="relative whitespace-nowrap text-signal">
          <span className="text-signal/60 font-mono font-normal">[</span>
          {h.bracket}
          <span className="text-signal/60 font-mono font-normal">]</span>
        </span>
        {h.after}
        <span className={still ? 'text-signal font-normal ml-1' : 'cursor-blink text-signal font-normal ml-1'}>▊</span>
      </span>
    </h1>
  )
}

/** 서브카피 안쪽 */
export function SubCopy() {
  return (
    <>
      {useContent().ui.hero.subcopy.map((line) => (
        <p key={line}><span className="text-signal/70 select-none">$ </span>{line}</p>
      ))}
    </>
  )
}

/** 스택 토큰들 */
export function StackChips() {
  return (
    <>
      {STACKS.map(({ label, main }) => (
        <span
          key={label}
          className={`px-2.5 py-1 rounded-sm border transition-colors ${
            main
              ? 'border-signal/30 bg-signal/[0.06] text-signal'
              : 'border-line-2 bg-ink-2 text-fg-dim'
          }`}
        >
          {label}
        </span>
      ))}
    </>
  )
}

/** 계측 패널 제목 줄 안쪽 */
export function MetricsHeading() {
  return (
    <>
      <span className="text-amber">// PROVEN</span>
      <span>{useContent().ui.hero.provenLabel}</span>
      <span className="flex-1 h-px bg-line-2" />
    </>
  )
}

/** 계측 칸들 */
export function MetricCells() {
  const metrics = useContent().ui.hero.metrics
  return (
    <>
      {metrics.map((m) => (
        <div key={m.label} className="group relative bg-ink-2 p-5 transition-colors hover:bg-[#0f1621]">
          <span className="absolute top-2 right-2 font-mono text-[9px] tracking-wider text-muted">{m.ctx}</span>
          <div className="font-mono font-semibold text-amber leading-none text-[clamp(2rem,4.5vw,2.9rem)] tabular-nums">
            <span className="text-amber/50 text-[0.7em]">{m.prefix}</span>
            <CountUp target={m.value} />
            <span className="text-amber/60 text-[0.6em]">{m.suffix}</span>
          </div>
          <p className="mt-2.5 font-kr text-[13px] text-fg">{m.label}</p>
          <p className="mt-0.5 font-mono text-[10.5px] text-muted">{m.dir}</p>
          {/* 하단 인디케이터 바 */}
          <span className="absolute left-0 bottom-0 h-[2px] w-0 bg-amber/70 transition-all duration-500 group-hover:w-full" />
        </div>
      ))}
    </>
  )
}

/** CTA 링크들 */
export function CtaLinks() {
  const t = useContent().ui.hero
  return (
    <>
      <a
        href="#projects"
        className="group inline-flex items-center gap-2 font-mono text-[13px] font-medium bg-signal text-ink px-5 py-3 rounded-sm transition-all hover:shadow-[0_0_28px_-6px_rgba(62,224,208,0.6)]"
      >
        <span className="text-ink/70">▸</span> {t.ctaProjects}
        <span className="transition-transform group-hover:translate-x-0.5">→</span>
      </a>
      <a
        href="https://github.com/Seobeomsu"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 font-mono text-[13px] text-fg-dim px-5 py-3 rounded-sm border border-line-2 transition-colors hover:border-signal/40 hover:text-signal"
      >
        github <span className="text-muted">↗</span>
      </a>
    </>
  )
}
