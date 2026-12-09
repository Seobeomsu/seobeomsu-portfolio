'use client'
/**
 * 별도리 맛보기: 끌어서 옮기는 작은 별지도 + 북두칠성 → 북극성 찾기 시나리오.
 * 투영·끌기 계산은 lib/starMap.ts, 시나리오(단계 데이터 + 작은 엔진)는 lib/starScenario.ts.
 *
 * - 끌기: 4px 넘게 움직여야 끌기로 본다(그 전에 떼면 별 누르기). 끌기 시작 시야 + 전체 이동량으로 계산한다.
 * - 키보드: 별지도(바깥 div)에 포커스 → 화살표로 하늘 옮기기, Enter/Space로 가운데 가장 가까운 별 이름, Home으로 단계 시야.
 *   처리한 키는 회랑으로 보내지 않는다(data-own-keys).
 * - 반짝임은 animate일 때만 DEMO_TICK_MS 간격(한 틱에 일부 별만 바뀜).
 */
import { useMemo, useRef, useState } from 'react'
import { SKY_H, SKY_W, backgroundStars, nearestStar, panBy, project, starRadius, type View } from '@/lib/starMap'
import { SCENARIO, STARS, VIEWS, clampStep, stateAt, twinkle } from '@/lib/starScenario'
import { DEMO_TICK_MS } from '@/lib/liveProto'
import { BTN_QUIET, BTN_SIGNAL, DemoHeader, NOTE, useTicker, type DemoProps } from './shared'

const BG_STARS = backgroundStars(70)
const starById = new Map(STARS.map((s) => [s.id, s]))
const KEY_STEP = 14

interface Drag {
  id: number
  x: number
  y: number
  view: View
  moved: boolean
}

export function StarMapDemo({ animate, tabIndex }: Omit<DemoProps, 'project'>) {
  const [step, setStep] = useState(0)
  const [view, setView] = useState<View>(VIEWS.dipper)
  const [picked, setPicked] = useState<string | null>(null)
  const [hint, setHint] = useState('')
  const [focused, setFocused] = useState(false)
  const tick = useTicker(animate, DEMO_TICK_MS)
  const scene = useMemo(() => stateAt(SCENARIO, step), [step])
  const mapRef = useRef<HTMLDivElement>(null)
  const drag = useRef<Drag | null>(null)
  const justDragged = useRef(false)
  const last = SCENARIO.length - 1

  const go = (n: number) => {
    const s = clampStep(n, SCENARIO.length)
    setStep(s)
    const v = stateAt(SCENARIO, s).view
    if (v) setView(v)
  }
  const pick = (id: string | null) => {
    setPicked(id)
    setHint(id ? `고른 별: ${starById.get(id)!.name}` : '가운데 가까이에 이름 있는 별이 없어요.')
  }

  const pos = (p: { ra: number; dec: number }) => project(p, view)

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, view, moved: false }
    justDragged.current = false
  }
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    e.stopPropagation() // 하늘을 끄는 동안 회랑 시차(카메라)는 움직이지 않게
    const dx = e.clientX - d.x
    const dy = e.clientY - d.y
    if (!d.moved) {
      if (Math.hypot(dx, dy) < 4) return
      d.moved = true
      try {
        e.currentTarget.setPointerCapture(e.pointerId)
      } catch {
        /* 무시 */
      }
    }
    // 화면 px → 그림(viewBox) 단위. 3D에서는 카드가 비스듬히·작게 보일 수 있어 대략 맞춘다.
    const w = mapRef.current?.clientWidth || SKY_W
    const k = SKY_W / w
    setView(panBy(d.view, dx * k, dy * k))
  }
  const endDrag = () => {
    if (drag.current?.moved) justDragged.current = true
    drag.current = null
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const moves: Record<string, [number, number]> = {
      ArrowUp: [0, KEY_STEP],
      ArrowDown: [0, -KEY_STEP],
      ArrowLeft: [KEY_STEP, 0],
      ArrowRight: [-KEY_STEP, 0],
    }
    if (e.key in moves) {
      const [dx, dy] = moves[e.key]
      setView((v) => panBy(v, dx, dy))
    } else if (e.key === 'Enter' || e.key === ' ') {
      pick(nearestStar(STARS, view, SKY_W / 2, SKY_H / 2, 40))
    } else if (e.key === 'Home') {
      setView(scene.view ?? VIEWS.dipper)
    } else return
    e.preventDefault()
    e.stopPropagation()
  }

  const guideFrom = scene.guide ? starById.get(scene.guide[0]) : undefined
  const guideTo = scene.guide ? starById.get(scene.guide[1]) : undefined
  const gp = guideFrom && guideTo ? [pos(guideFrom), pos(guideTo)] : null
  const polarisPos = pos(starById.get('polaris')!)
  const polarisAbove = polarisPos && !polarisPos.inView && polarisPos.y < 0

  return (
    <>
      <DemoHeader title="북두칠성으로 북극성 찾기" sub="하늘을 끌어 옮기고, 별을 누르면 이름이 보여요." />
      {/*
        조작(포커스·키·끌기)과 접근성 이름은 바깥 div가 맡고, svg는 aria-hidden 그림으로만 둔다.
        role="application"을 svg에 직접 달면 별·원 수십 개가 접근성 트리에 들어가고 반짝임마다 바뀐다
        (이전 role="img" 도식은 자식이 트리에서 빠졌다). 배포 빌드에서 탭이 멈춘 문제의 후보 원인.
      */}
      <div
        ref={mapRef}
        tabIndex={tabIndex ?? 0}
        role="application"
        aria-roledescription="별지도"
        aria-label={`별지도. 화살표 키로 하늘을 옮기고 Enter로 가운데 별 이름을 봐요. ${scene.caption}`}
        data-own-keys=""
        onKeyDown={onKeyDown}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={endDrag}
        style={{ touchAction: 'pinch-zoom' }}
        className="rounded-sm border border-line-2 bg-[#05080d] overflow-hidden cursor-grab active:cursor-grabbing select-none outline-none focus-visible:border-signal/70"
      >
        <svg viewBox={`0 0 ${SKY_W} ${SKY_H}`} aria-hidden="true" focusable="false" className="block w-full h-auto">
          {BG_STARS.map((s, i) => {
            const p = pos(s)
            if (!p || !p.inView) return null
            return (
              <circle
                key={i}
                cx={p.x}
                cy={p.y}
                r={starRadius(s.mag)}
                fill="#9fb0c0"
                opacity={animate ? twinkle(i, tick) * 0.7 : 0.45}
              />
            )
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
            const isFocus = scene.focus.includes(s.id)
            const isPicked = picked === s.id
            const r = starRadius(s.mag)
            return (
              <g
                key={s.id}
                data-star={s.id}
                className="cursor-pointer"
                onClick={() => {
                  if (justDragged.current) {
                    justDragged.current = false
                    return
                  }
                  pick(s.id)
                }}
              >
                {/* 누르는 자리: 지름 24(그림 단위) — 카드 폭에서 24px 이상 */}
                <circle cx={p.x} cy={p.y} r={12} fill="transparent" />
                {isFocus && <circle cx={p.x} cy={p.y} r={r + 5} fill="none" stroke="#ffb64d" strokeWidth={1} />}
                {isPicked && <circle cx={p.x} cy={p.y} r={r + 4} fill="none" stroke="#3ee0d0" strokeWidth={1} />}
                <circle cx={p.x} cy={p.y} r={r} fill={lit ? '#e7edf3' : '#9fb0c0'} opacity={lit || isFocus || isPicked ? 1 : 0.55} />
                {(isFocus || isPicked || (lit && s.id === 'polaris')) && (
                  <text x={p.x + 7} y={p.y - 6} fontSize={9} fill={isPicked ? '#3ee0d0' : '#ffb64d'}>
                    {s.name}
                  </text>
                )}
              </g>
            )
          })}
          {polarisAbove && step >= 4 && (
            <text x={SKY_W / 2} y={10} fontSize={9} textAnchor="middle" fill="#ffb64d">
              ↑ 북극성은 위쪽 — 아래로 끌어 보세요
            </text>
          )}
          {focused && (
            <g stroke="#3ee0d0" strokeOpacity={0.6} strokeWidth={0.8}>
              <line x1={SKY_W / 2 - 6} y1={SKY_H / 2} x2={SKY_W / 2 + 6} y2={SKY_H / 2} />
              <line x1={SKY_W / 2} y1={SKY_H / 2 - 6} x2={SKY_W / 2} y2={SKY_H / 2 + 6} />
            </g>
          )}
        </svg>
      </div>
      <p className="text-[12px] text-fg-dim leading-snug mt-2 min-h-[2.5em]" aria-live="polite">
        {scene.caption}
      </p>
      <p className="sr-only" aria-live="polite">
        {hint}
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
      <p className={NOTE}>실제 별도리 별지도가 아닌, 데이터로 정의한 시나리오 구조를 보여 주는 시연용 도식입니다.</p>
    </>
  )
}
