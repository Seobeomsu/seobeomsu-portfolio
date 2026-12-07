/**
 * 손으로 그린 설계도(SVG)용 작은 부품들.
 * - 색은 currentColor와 CSS 변수(--color-*)만 쓴다 → 사이트 테마 토큰을 바꾸면 그림도 따라 바뀐다.
 * - 휴대폰에서 읽히도록 가로 360 단위의 세로형 그림을 기본으로 한다. 폭 640px 미만에서는 그림이 본문 좌우 여백(16px)까지
 *   차지해(-mx-4) 360px 화면에서 1단위 = 1px이 된다 → 글자는 모두 MIN_FONT(12) 단위 이상이면 12px 이상으로 보인다.
 *   (__tests__/components/ProjectDiagrams.test.tsx가 글자 크기와, 대략의 글자 폭으로 상자·그림 밖으로 넘치지 않는지 확인한다)
 * - 접근성: <svg role="img">에 <title>·<desc>를 붙이고 aria-labelledby로 잇는다.
 * 서버 컴포넌트에서도 쓰이므로 훅·컨텍스트를 쓰지 않는다(id는 호출하는 쪽이 넘긴다).
 */
import type { ReactNode } from 'react'

export const W = 360

/** 그림 안 가장 작은 글자 크기(단위). 360px 화면에서 12px. */
export const MIN_FONT = 12

type Tone = 'base' | 'signal' | 'amber' | 'muted'

const STROKE: Record<Tone, string> = {
  base: 'var(--color-line-2)',
  signal: 'var(--color-signal)',
  amber: 'var(--color-amber)',
  muted: 'var(--color-line-2)',
}

interface DiagramProps {
  /** 페이지 안에서 유일한 id (title·desc·화살촉 id의 접두사) */
  id: string
  title: string
  desc: string
  height: number
  width?: number
  children: ReactNode
}

export function Diagram({ id, title, desc, height, width = W, children }: DiagramProps) {
  return (
    <figure className="my-8 -mx-4 sm:mx-0">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-labelledby={`${id}-title ${id}-desc`}
        data-diagram={id}
        className="block w-full max-w-[520px] h-auto mx-auto text-fg-dim"
      >
        <title id={`${id}-title`}>{title}</title>
        <desc id={`${id}-desc`}>{desc}</desc>
        <defs>
          <marker
            id={`${id}-arrow`}
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto-start-reverse"
          >
            <path d="M0,0 L10,5 L0,10 z" fill="currentColor" />
          </marker>
        </defs>
        {children}
      </svg>
      <figcaption aria-hidden className="mt-2 px-4 sm:px-0 text-center font-mono text-[12px] text-muted">
        {title}
      </figcaption>
    </figure>
  )
}

interface BoxProps {
  x: number
  y: number
  w: number
  h: number
  label: string
  /** 아래 작은 글씨 줄들 */
  sub?: string[]
  tone?: Tone
  dashed?: boolean
}

export function Box({ x, y, w, h, label, sub = [], tone = 'base', dashed }: BoxProps) {
  const lines = 1 + sub.length
  const lineH = 15
  const top = y + h / 2 - ((lines - 1) * lineH) / 2
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={4}
        fill="var(--color-ink-2)"
        stroke={STROKE[tone]}
        strokeWidth={tone === 'base' || tone === 'muted' ? 1 : 1.4}
        strokeDasharray={dashed ? '4 3' : undefined}
      />
      <text
        x={x + w / 2}
        y={top}
        textAnchor="middle"
        dominantBaseline="middle"
        fontSize={13}
        fontWeight={600}
        fill={tone === 'amber' ? 'var(--color-amber)' : tone === 'signal' ? 'var(--color-signal)' : 'var(--color-fg)'}
      >
        {label}
      </text>
      {sub.map((s, i) => (
        <text
          key={s}
          x={x + w / 2}
          y={top + (i + 1) * lineH}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize={MIN_FONT}
          fill="var(--color-fg-dim)"
        >
          {s}
        </text>
      ))}
    </g>
  )
}

interface ArrowProps {
  /** Diagram id (화살촉 marker를 찾는 데 쓴다) */
  d: string
  x1: number
  y1: number
  x2: number
  y2: number
  label?: string
  /** 라벨 위치 보정 */
  lx?: number
  ly?: number
  dashed?: boolean
  both?: boolean
}

export function Arrow({ d, x1, y1, x2, y2, label, lx = 6, ly = 0, dashed, both }: ArrowProps) {
  return (
    <g>
      <line
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        stroke="currentColor"
        strokeWidth={1.2}
        strokeDasharray={dashed ? '4 3' : undefined}
        markerEnd={`url(#${d}-arrow)`}
        markerStart={both ? `url(#${d}-arrow)` : undefined}
      />
      {label && (
        <text
          x={(x1 + x2) / 2 + lx}
          y={(y1 + y2) / 2 + ly}
          fontSize={MIN_FONT}
          fill="var(--color-muted)"
          dominantBaseline="middle"
        >
          {label}
        </text>
      )}
    </g>
  )
}

/** 점선 테두리 묶음(영역) + 왼쪽 위 이름표 */
export function Group({ x, y, w, h, label }: { x: number; y: number; w: number; h: number; label: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={6} fill="none" stroke="var(--color-line-2)" strokeDasharray="3 4" />
      <text x={x + 8} y={y + 14} fontSize={MIN_FONT} fill="var(--color-muted)" fontFamily="var(--font-mono)">
        {label}
      </text>
    </g>
  )
}

/** 그림 안 짧은 주석 한 줄 */
export function Note({ x, y, children, anchor = 'start', tone = 'muted' }: { x: number; y: number; children: string; anchor?: 'start' | 'middle' | 'end'; tone?: Tone }) {
  return (
    <text
      x={x}
      y={y}
      fontSize={MIN_FONT}
      textAnchor={anchor}
      dominantBaseline="middle"
      fill={tone === 'amber' ? 'var(--color-amber)' : tone === 'signal' ? 'var(--color-signal)' : 'var(--color-muted)'}
    >
      {children}
    </text>
  )
}
