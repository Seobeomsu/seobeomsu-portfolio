'use client'
/**
 * 별토끼 맛보기: 카드 안에서 바꿔 쓰는 도구 두 가지(글자수 세기 · 더치페이). 계산은 lib/charCount.ts·lib/dutchPay.ts.
 * 계속 움직이는 그림은 없다(입력할 때만 바뀜). 탭 목록의 ← →는 도구 바꾸기라 회랑으로 보내지 않는다.
 */
import { useId, useRef, useState } from 'react'
import { charStats } from '@/lib/charCount'
import { DUTCH_UNITS, MAX_PEOPLE, clampPeople, parseWon, splitBill, type DutchUnit } from '@/lib/dutchPay'
import { BTN_QUIET, DemoHeader, NOTE } from './shared'

type Tool = 'count' | 'dutch'
const TOOLS: { id: Tool; label: string }[] = [
  { id: 'count', label: '글자수 세기' },
  { id: 'dutch', label: '더치페이' },
]

const FIELD =
  'rounded-sm bg-ink border border-line-2 px-2.5 py-1.5 text-[13px] text-fg outline-none focus-visible:border-signal/60'

function Stats({ items }: { items: [string, string][] }) {
  return (
    <dl className="grid grid-cols-3 gap-1.5 mt-2" aria-live="polite" aria-atomic="true">
      {items.map(([label, value]) => (
        <div key={label} className="border border-line-2 bg-ink rounded-sm px-2 py-1.5 min-w-0">
          <dt className="font-mono text-[9px] text-muted whitespace-nowrap">{label}</dt>
          <dd className="font-mono text-[15px] text-amber tabular-nums truncate">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

function CharCountPanel({ tabIndex }: { tabIndex?: number }) {
  const id = useId()
  const [text, setText] = useState('3D 카드 안에서 입력해 보세요 🐰')
  const s = charStats(text)
  return (
    <>
      <label htmlFor={`${id}-text`} className="font-mono text-[10px] text-fg-dim mb-1 block">
        셀 글
      </label>
      <textarea
        id={`${id}-text`}
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={2000}
        rows={4}
        tabIndex={tabIndex}
        spellCheck={false}
        className={`${FIELD} w-full resize-none leading-relaxed`}
      />
      <Stats
        items={[
          ['글자 수', s.chars.toLocaleString('ko-KR')],
          ['공백 제외', s.noSpace.toLocaleString('ko-KR')],
          ['바이트(UTF-8)', s.bytes.toLocaleString('ko-KR')],
        ]}
      />
    </>
  )
}

const won = (n: number) => `${n.toLocaleString('ko-KR')}원`

function DutchPanel({ tabIndex }: { tabIndex?: number }) {
  const id = useId()
  const [total, setTotal] = useState('50,000')
  const [people, setPeople] = useState(3)
  const [unit, setUnit] = useState<DutchUnit>(100)
  const amount = parseWon(total)
  const split = amount === null ? null : splitBill(amount, people, unit)
  return (
    <>
      <div className="grid grid-cols-[auto_1fr] items-center gap-x-2 gap-y-1.5">
        <label htmlFor={`${id}-total`} className="font-mono text-[10px] text-fg-dim">
          총액(원)
        </label>
        <input
          id={`${id}-total`}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={total}
          onChange={(e) => setTotal(e.target.value)}
          maxLength={14}
          tabIndex={tabIndex}
          className={`${FIELD} w-full tabular-nums`}
        />
        <span id={`${id}-people-label`} className="font-mono text-[10px] text-fg-dim">
          인원
        </span>
        <div role="group" aria-labelledby={`${id}-people-label`} className="flex items-center gap-2">
          <button
            type="button"
            tabIndex={tabIndex}
            aria-label="인원 줄이기"
            aria-disabled={people <= 1}
            onClick={() => setPeople((n) => clampPeople(n - 1))}
            className={BTN_QUIET}
          >
            −
          </button>
          <output aria-live="polite" className="font-mono text-[13px] text-fg tabular-nums min-w-[3ch] text-center">
            {people}명
          </output>
          <button
            type="button"
            tabIndex={tabIndex}
            aria-label="인원 늘리기"
            aria-disabled={people >= MAX_PEOPLE}
            onClick={() => setPeople((n) => clampPeople(n + 1))}
            className={BTN_QUIET}
          >
            +
          </button>
        </div>
        <label htmlFor={`${id}-unit`} className="font-mono text-[10px] text-fg-dim">
          올림 단위
        </label>
        <select
          id={`${id}-unit`}
          value={unit}
          tabIndex={tabIndex}
          onChange={(e) => setUnit(Number(e.target.value) as DutchUnit)}
          className={`${FIELD} w-fit py-1`}
        >
          {DUTCH_UNITS.map((u) => (
            <option key={u} value={u}>
              {u.toLocaleString('ko-KR')}원
            </option>
          ))}
        </select>
      </div>
      {split ? (
        <Stats items={[['1인당', won(split.perPerson)], ['걷는 돈', won(split.collected)], ['남는 돈', won(split.leftover)]]} />
      ) : (
        <p className="text-[11.5px] text-amber mt-2" role="status">
          총액을 숫자로 입력해 주세요(1억 원까지).
        </p>
      )}
    </>
  )
}

export function MiniToolsDemo({ tabIndex }: { tabIndex?: number }) {
  const id = useId()
  const [tool, setTool] = useState<Tool>('count')
  const tabRefs = useRef<Record<Tool, HTMLButtonElement | null>>({ count: null, dutch: null })

  const onTabKey = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' && e.key !== 'Home' && e.key !== 'End') return
    e.preventDefault()
    e.stopPropagation()
    const i = TOOLS.findIndex((t) => t.id === tool)
    const n =
      e.key === 'Home' ? 0 : e.key === 'End' ? TOOLS.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + TOOLS.length) % TOOLS.length
    setTool(TOOLS[n].id)
    tabRefs.current[TOOLS[n].id]?.focus({ preventScroll: true })
  }

  return (
    <>
      <DemoHeader title="별토끼 도구 두 가지" sub="캔버스에 그려진 진짜 입력창이에요. 바로 써 보세요." />
      <div role="tablist" aria-label="도구 고르기" data-own-keys="" onKeyDown={onTabKey} className="flex gap-1 mb-2">
        {TOOLS.map((t) => (
          <button
            key={t.id}
            ref={(el) => {
              tabRefs.current[t.id] = el
            }}
            type="button"
            role="tab"
            id={`${id}-tab-${t.id}`}
            aria-selected={tool === t.id}
            aria-controls={`${id}-panel`}
            tabIndex={tool === t.id ? tabIndex : -1}
            onClick={() => setTool(t.id)}
            className={`min-h-6 font-mono text-[11px] px-2.5 py-1 rounded-sm border transition-colors ${
              tool === t.id ? 'text-signal border-signal/40 bg-signal/10' : 'text-fg-dim border-line-2 hover:text-signal'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-tab-${tool}`}>
        {tool === 'count' ? <CharCountPanel tabIndex={tabIndex} /> : <DutchPanel tabIndex={tabIndex} />}
      </div>
      <p className={NOTE}>별토끼 사이트의 도구를 옮긴 것이 아니라, 카드 안에서 도는 시연용 예시입니다.</p>
    </>
  )
}
