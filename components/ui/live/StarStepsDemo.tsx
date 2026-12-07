'use client'
/**
 * 별도리 맛보기(기본): 북두칠성 → 북극성 찾기 시나리오를 단계 단추로만 따라가는 도식.
 * proto/live-cards의 StarScenarioDemo 방식(끌기 없음)으로 되돌린 것이다.
 *
 * 왜: 끌어서 옮기는 별지도(StarMapDemo)가 배포 빌드에서 렌더러를 멈추게 하는 문제가 알려져 있다
 * (fix/starmap-freeze에서 고치는 중). 그래서 별지도는 ?proto=live,starmap 에서만 쓰고, 기본은 이 도식이다.
 *
 * - 데이터·엔진은 별지도와 같은 lib/starScenario(SCENARIO·stateAt), 화면 위치는 lib/starMap의 project로
 *   단계가 정한 시야(VIEWS)에 고정해서 그린다. 포인터·키 처리 없음, 반짝임 없음 → 단추를 누를 때만 바뀐다(3D에서 GPU 0).
 */
import { useMemo, useState } from 'react'
import { SKY_H, SKY_W, backgroundStars, project, starRadius } from '@/lib/starMap'
import { SCENARIO, STARS, VIEWS, clampStep, stateAt } from '@/lib/starScenario'
import { BTN_QUIET, BTN_SIGNAL, DemoHeader, NOTE, type DemoProps } from './shared'

const BG_STARS = backgroundStars(40)
const starById = new Map(STARS.map((s) => [s.id, s]))

export function StarStepsDemo({ tabIndex }: Omit<DemoProps, 'project' | 'animate'>) {
  const [step, setStep] = useState(0)
  const scene = useMemo(() => stateAt(SCENARIO, step), [step])
  const view = scene.view ?? VIEWS.dipper
  const last = SCENARIO.length - 1
  const go = (n: number) => setStep(clampStep(n, SCENARIO.length))
  const pos = (p: { ra: number; dec: number }) => project(p, view)

  const guideFrom = scene.guide ? starById.get(scene.guide[0]) : undefined
  const guideTo = scene.guide ? starById.get(scene.guide[1]) : undefined
  const gp = guideFrom && guideTo ? [pos(guideFrom), pos(guideTo)] : null

  return (
    <>
      <DemoHeader title="북두칠성으로 북극성 찾기" sub="단계 데이터를 작은 실행 엔진이 차례로 적용해요." />
      <svg
        viewBox={`0 0 ${SKY_W} ${SKY_H}`}
        role="img"
        aria-label={`북두칠성 도식. ${scene.caption}`}
        className="w-full h-auto rounded-sm border border-line-2 bg-[#05080d]"
      >
        {BG_STARS.map((s, i) => {
          const p = pos(s)
          if (!p || !p.inView) return null
          return <circle key={i} cx={p.x} cy={p.y} r={starRadius(s.mag)} fill="#9fb0c0" opacity={0.45} />
        })}
        {scene.links.map(([a, b]) => {
          const p = pos(starById.get(a)!)
          const q = pos(starById.get(b)!)
          if (!p || !q) return null
          return <line key={`${a}-${b}`} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke="#3ee0d0" strokeOpacity={0.55} strokeWidth={1} />
        })}
        {gp?.[0] && gp[1] && (
          <line x1={gp[0].x} y1={gp[0].y} x2={gp[1].x} y2={gp[1].y} stroke="#ffb64d" strokeWidth={1} strokeDasharray="3 3" />
        )}
        {STARS.map((s) => {
          const p = pos(s)
          if (!p) return null
          const lit = scene.lit.includes(s.id)
          const focused = scene.focus.includes(s.id)
          const r = starRadius(s.mag)
          return (
            <g key={s.id} data-star={s.id}>
              {focused && <circle cx={p.x} cy={p.y} r={r + 5} fill="none" stroke="#ffb64d" strokeWidth={1} />}
              <circle cx={p.x} cy={p.y} r={r} fill={lit ? '#e7edf3' : '#7a8a9b'} opacity={lit || focused ? 1 : 0.4} />
              {(focused || (lit && s.id === 'polaris')) && (
                <text x={p.x + 7} y={p.y - 6} fontSize={9} fill="#ffb64d">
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
          className={BTN_QUIET}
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
          className={BTN_SIGNAL}
        >
          다음 <span aria-hidden>▶</span>
        </button>
        {step === last && (
          <button type="button" tabIndex={tabIndex} onClick={() => go(0)} className={`${BTN_QUIET} ml-auto`}>
            처음으로
          </button>
        )}
      </div>
      <p className={NOTE}>실제 별도리 콘텐츠가 아닌, 데이터 기반 시나리오 구조를 보여 주는 예시입니다.</p>
    </>
  )
}
