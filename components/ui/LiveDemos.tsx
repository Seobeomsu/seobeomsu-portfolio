'use client'
/**
 * 시안 A — 살아 있는 카드: 카드 안에서 실제로 동작하는 작은 맛보기들.
 * 3D 회랑에서는 이 HTML이 그대로 캔버스 텍스처로 그려지고, 입력·버튼은 3D 위치 그대로 동작한다.
 *
 * GPU 부담: 3D에서는 눈에 보이는 변화가 생길 때마다 카드 텍스처를 다시 올리고 다시 그린다.
 * 그래서 계속 움직이는 것은 별도리의 반짝임 하나뿐이고, animate가 true일 때(가운데 카드·맛보기 열림·
 * 화면에 보임·움직임 줄이기 꺼짐)만 DEMO_TICK_MS 간격으로 바꾼다. 그 밖에는 입력할 때만 바뀐다.
 */
import { useEffect, useId, useMemo, useState } from 'react'
import type { Project } from '@/data/projects'
import { charStats } from '@/lib/charCount'
import { SCENARIO, STARS, backgroundStars, clampStep, stateAt, twinkle } from '@/lib/starScenario'
import { DEMO_TICK_MS, type LiveDemoKind } from '@/lib/liveProto'

interface DemoProps {
  project: Project
  /** 계속 바뀌는 그림을 돌려도 되는지 */
  animate: boolean
  tabIndex?: number
}

function DemoHeader({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="mb-2 pr-24">
      <p className="font-mono text-[9px] tracking-widest text-signal mb-1">{'// LIVE DEMO'}</p>
      <h3 className="font-kr text-[15px] font-bold text-fg leading-snug">{title}</h3>
      <p className="text-[11px] text-muted leading-snug mt-0.5">{sub}</p>
    </div>
  )
}

const NOTE = 'text-[10px] text-muted leading-snug mt-auto pt-2'

// ── 1. 별토끼: 글자수 세기 ─────────────────────────────────────────
export function CharCountDemo({ tabIndex }: Omit<DemoProps, 'project' | 'animate'>) {
  const id = useId()
  const [text, setText] = useState('3D 카드 안에서 입력해 보세요 🐰')
  const s = charStats(text)
  const items: [string, number][] = [
    ['글자 수', s.chars],
    ['공백 제외', s.noSpace],
    ['바이트(UTF-8)', s.bytes],
  ]
  return (
    <>
      <DemoHeader title="글자수 세기" sub="캔버스에 그려진 진짜 입력창이에요. 바로 입력해 보세요." />
      <label htmlFor={`${id}-text`} className="font-mono text-[10px] text-fg-dim mb-1">
        셀 글
      </label>
      <textarea
        id={`${id}-text`}
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={2000}
        rows={5}
        tabIndex={tabIndex}
        spellCheck={false}
        className="w-full resize-none rounded-sm bg-ink border border-line-2 px-2.5 py-2 text-[13px] text-fg leading-relaxed outline-none focus-visible:border-signal/60"
      />
      <dl className="grid grid-cols-3 gap-1.5 mt-2" aria-live="polite" aria-atomic="true">
        {items.map(([label, value]) => (
          <div key={label} className="border border-line-2 bg-ink rounded-sm px-2 py-1.5">
            <dt className="font-mono text-[9px] text-muted whitespace-nowrap">{label}</dt>
            <dd className="font-mono text-[17px] text-amber tabular-nums">{value.toLocaleString('ko-KR')}</dd>
          </div>
        ))}
      </dl>
      <p className={NOTE}>별토끼 사이트의 도구를 옮긴 것이 아니라, 카드 안에서 도는 시연용 예시입니다.</p>
    </>
  )
}

// ── 2. 별도리: 데이터로 정의한 별자리 시나리오 ─────────────────────────
const BG_STARS = backgroundStars(22)
const starById = new Map(STARS.map((s) => [s.id, s]))

function useTicker(on: boolean) {
  const [tick, setTick] = useState(0)
  useEffect(() => {
    if (!on) return
    const t = window.setInterval(() => {
      if (document.hidden) return
      setTick((n) => n + 1)
    }, DEMO_TICK_MS)
    return () => window.clearInterval(t)
  }, [on])
  return tick
}

export function StarScenarioDemo({ animate, tabIndex }: Omit<DemoProps, 'project'>) {
  const [step, setStep] = useState(0)
  const tick = useTicker(animate)
  const scene = useMemo(() => stateAt(SCENARIO, step), [step])
  const last = SCENARIO.length - 1
  const go = (n: number) => setStep(clampStep(n, SCENARIO.length))
  const guideFrom = scene.guide ? starById.get(scene.guide[0]) : undefined
  const guideTo = scene.guide ? starById.get(scene.guide[1]) : undefined

  const btn =
    'font-mono text-[11px] border px-2.5 py-1 rounded-sm transition-colors aria-disabled:opacity-30 aria-disabled:pointer-events-none'
  return (
    <>
      <DemoHeader title="북두칠성으로 북극성 찾기" sub="단계 데이터를 작은 실행 엔진이 차례로 적용해요." />
      <svg
        viewBox="0 0 280 150"
        role="img"
        aria-label={`북두칠성 도식. ${scene.caption}`}
        className="w-full h-auto rounded-sm border border-line-2 bg-[#05080d]"
      >
        {BG_STARS.map((s, i) => (
          <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#9fb0c0" opacity={animate ? twinkle(i, tick) * 0.7 : 0.45} />
        ))}
        {scene.links.map(([a, b]) => {
          const p = starById.get(a)!
          const q = starById.get(b)!
          return <line key={`${a}-${b}`} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke="#3ee0d0" strokeOpacity={0.55} strokeWidth={1} />
        })}
        {guideFrom && guideTo && (
          <line
            x1={guideFrom.x}
            y1={guideFrom.y}
            x2={guideTo.x}
            y2={guideTo.y}
            stroke="#ffb64d"
            strokeWidth={1}
            strokeDasharray="3 3"
          />
        )}
        {STARS.map((s) => {
          const lit = scene.lit.includes(s.id)
          const focused = scene.focus.includes(s.id)
          return (
            <g key={s.id}>
              {focused && <circle cx={s.x} cy={s.y} r={s.r + 5} fill="none" stroke="#ffb64d" strokeWidth={1} />}
              <circle cx={s.x} cy={s.y} r={s.r} fill={lit ? '#e7edf3' : '#7a8a9b'} opacity={lit || focused ? 1 : 0.4} />
              {(focused || (lit && s.id === 'polaris')) && (
                <text x={s.x + 7} y={s.y - 6} fontSize={9} fill="#ffb64d">
                  {s.name}
                </text>
              )}
            </g>
          )
        })}
      </svg>
      <p className="text-[12px] text-fg-dim leading-snug mt-2 min-h-[2.5em]" aria-live="polite">
        {scene.caption}
      </p>
      <div className="flex items-center gap-2 mt-1">
        <button
          type="button"
          tabIndex={tabIndex}
          aria-disabled={step === 0}
          onClick={() => step > 0 && go(step - 1)}
          className={`${btn} text-fg-dim border-line-2 hover:border-signal/40 hover:text-signal`}
        >
          <span aria-hidden>◀</span> 이전
        </button>
        <span className="font-mono text-[11px] text-muted tabular-nums">
          {step + 1} / {last + 1}
        </span>
        <button
          type="button"
          tabIndex={tabIndex}
          aria-disabled={step === last}
          onClick={() => step < last && go(step + 1)}
          className={`${btn} text-signal border-signal/30 hover:bg-signal/10`}
        >
          다음 <span aria-hidden>▶</span>
        </button>
        {step === last && (
          <button
            type="button"
            tabIndex={tabIndex}
            onClick={() => go(0)}
            className={`${btn} text-fg-dim border-line-2 hover:border-signal/40 hover:text-signal ml-auto`}
          >
            처음으로
          </button>
        )}
      </div>
      <p className={NOTE}>실제 별도리 콘텐츠가 아닌, 데이터 기반 시나리오 구조를 보여 주는 예시입니다.</p>
    </>
  )
}

// ── 3. 증강장기: 장기판 첫 배치(정지 화면) ──────────────────────────────
const CELL = 22
const M = 12
const HAN = '#ff7a6b'
const CHO = '#3ee0d0'
// [줄(0~8), 칸(0~9), 글자, 진영] — 표준 장기 첫 배치. 위 한(漢)은 마상상마, 아래 초(楚)는 상마상마.
const PIECES: [number, number, string, 'han' | 'cho'][] = [
  ...(['車', '馬', '象', '士', '', '士', '象', '馬', '車'] as const).flatMap((c, x) =>
    c ? [[x, 0, c, 'han'] as [number, number, string, 'han']] : [],
  ),
  [4, 1, '漢', 'han'],
  [1, 2, '包', 'han'],
  [7, 2, '包', 'han'],
  ...[0, 2, 4, 6, 8].map((x) => [x, 3, '兵', 'han'] as [number, number, string, 'han']),
  ...[0, 2, 4, 6, 8].map((x) => [x, 6, '卒', 'cho'] as [number, number, string, 'cho']),
  [1, 7, '包', 'cho'],
  [7, 7, '包', 'cho'],
  [4, 8, '楚', 'cho'],
  ...(['車', '象', '馬', '士', '', '士', '象', '馬', '車'] as const).flatMap((c, x) =>
    c ? [[x, 9, c, 'cho'] as [number, number, string, 'cho']] : [],
  ),
]

export function JanggiBoardDemo({ project, tabIndex }: Omit<DemoProps, 'animate'>) {
  const W = CELL * 8 + M * 2
  const H = CELL * 9 + M * 2
  const px = (i: number) => M + i * CELL
  return (
    <>
      <DemoHeader title="장기판 첫 배치" sub="움직이지 않는 맛보기 판이에요. 대국은 사이트에서." />
      <div className="flex gap-3 items-start">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="표준 장기 첫 배치 도식" className="w-[190px] h-auto shrink-0">
          <rect x={0} y={0} width={W} height={H} rx={3} fill="#1a1712" />
          <g stroke="#8a7a5c" strokeWidth={0.8}>
            {Array.from({ length: 9 }, (_, i) => (
              <line key={`v${i}`} x1={px(i)} y1={px(0)} x2={px(i)} y2={px(9)} />
            ))}
            {Array.from({ length: 10 }, (_, j) => (
              <line key={`h${j}`} x1={px(0)} y1={px(j)} x2={px(8)} y2={px(j)} />
            ))}
            {/* 궁성 대각선 */}
            {[0, 7].map((top) => (
              <g key={top}>
                <line x1={px(3)} y1={px(top)} x2={px(5)} y2={px(top + 2)} />
                <line x1={px(5)} y1={px(top)} x2={px(3)} y2={px(top + 2)} />
              </g>
            ))}
          </g>
          {PIECES.map(([x, y, c, side]) => {
            const big = c === '漢' || c === '楚'
            const color = side === 'han' ? HAN : CHO
            return (
              <g key={`${x}-${y}`}>
                <circle cx={px(x)} cy={px(y)} r={big ? 9.5 : 8} fill="#0c1119" stroke={color} strokeWidth={1} />
                <text
                  x={px(x)}
                  y={px(y) + 3.4}
                  textAnchor="middle"
                  fontSize={big ? 10 : 9}
                  fill={color}
                >
                  {c}
                </text>
              </g>
            )
          })}
        </svg>
        <ul className="text-[11px] text-fg-dim leading-relaxed space-y-1.5 pt-1">
          <li>
            <span className="text-amber font-mono">20</span>종 증강 카드
            <br />
            <span className="text-muted">(3티어)</span>
          </li>
          <li>
            상차림 <span className="text-amber font-mono">4</span>종
          </li>
          <li>AI 대국</li>
        </ul>
      </div>
      {project.liveUrl && (
        <a
          href={project.liveUrl}
          target="_blank"
          rel="noopener noreferrer"
          tabIndex={tabIndex}
          aria-label={`${project.title} 사이트에서 두기 (새 창)`}
          className="self-start mt-2 font-mono text-[11px] text-signal border border-signal/30 px-3 py-1.5 rounded-sm hover:bg-signal/10 focus-visible:bg-signal/10 transition-colors"
        >
          사이트에서 두기 <span aria-hidden>↗</span>
        </a>
      )}
      <p className={NOTE}>규칙·증강이 없는 정지 화면입니다.</p>
    </>
  )
}

export function LiveDemo({ kind, ...props }: DemoProps & { kind: LiveDemoKind }) {
  switch (kind) {
    case 'char-count':
      return <CharCountDemo tabIndex={props.tabIndex} />
    case 'star-scenario':
      return <StarScenarioDemo animate={props.animate} tabIndex={props.tabIndex} />
    case 'janggi-board':
      return <JanggiBoardDemo project={props.project} tabIndex={props.tabIndex} />
  }
}
