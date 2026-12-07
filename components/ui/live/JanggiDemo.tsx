'use client'
/**
 * 증강장기 맛보기: 표준 장기판에서 차·마를 누르면 갈 수 있는 곳을 보여 주고, 그 점을 누르면 옮긴다.
 * 행마 계산은 lib/janggiMoves.ts(증강·AI 없음). 판의 선은 SVG, 말과 점은 진짜 <button>이라 키보드로 다룰 수 있다.
 * 계속 움직이는 그림은 없다.
 */
import { useMemo, useState } from 'react'
import {
  FILES,
  KIND_NAME,
  MOVABLE,
  RANKS,
  SIDE_NAME,
  at,
  initialBoard,
  legalMoves,
  movePiece,
  posName,
  type Board,
  type Piece,
  type Pos,
} from '@/lib/janggiMoves'
import { BTN_QUIET, DemoHeader, NOTE, TAP_MIN, type DemoProps } from './shared'

// 줄 간격 = 누르는 자리 크기(24px): 말·점 단추가 서로 겹치지 않고 각각 24×24 (터치·WCAG 2.5.8)
const CELL = TAP_MIN
const M = 12
const W = CELL * (FILES - 1) + M * 2
const H = CELL * (RANKS - 1) + M * 2
const px = (i: number) => M + i * CELL
const COLOR = { han: '#ff7a6b', cho: '#3ee0d0' } as const

const GLYPH: Record<Piece['kind'], string> = {
  cha: '車',
  ma: '馬',
  sang: '象',
  sa: '士',
  gung: '',
  po: '包',
  byeong: '',
}
const glyph = (p: Piece) =>
  p.kind === 'gung' ? (p.side === 'han' ? '漢' : '楚') : p.kind === 'byeong' ? (p.side === 'han' ? '兵' : '卒') : GLYPH[p.kind]
const pieceName = (p: Piece) => `${SIDE_NAME[p.side]} ${KIND_NAME[p.kind]}`
/** 받침에 따라 을/를 */
const eulReul = (word: string) => {
  const c = word.charCodeAt(word.length - 1) - 0xac00
  return word + (c >= 0 && c < 11172 && c % 28 !== 0 ? '을' : '를')
}

const INITIAL = initialBoard()

export function JanggiDemo({ project, tabIndex }: Omit<DemoProps, 'animate'>) {
  const [board, setBoard] = useState<Board>(INITIAL)
  const [sel, setSel] = useState<Pos | null>(null)
  const [msg, setMsg] = useState('차(車)나 마(馬)를 눌러 보세요.')
  const moves = useMemo(() => (sel ? (legalMoves(board, sel[0], sel[1]) ?? []) : []), [board, sel])
  const isTarget = (x: number, y: number) => moves.some(([mx, my]) => mx === x && my === y)

  const select = (pos: Pos) => {
    const p = at(board, pos[0], pos[1])!
    if (sel && sel[0] === pos[0] && sel[1] === pos[1]) {
      setSel(null)
      setMsg('선택을 풀었어요.')
      return
    }
    const n = legalMoves(board, pos[0], pos[1])?.length ?? 0
    setSel(pos)
    setMsg(n ? `${pieceName(p)}: 갈 수 있는 곳 ${n}곳` : `${pieceName(p)}: 지금은 갈 수 있는 곳이 없어요.`)
  }
  const moveTo = (to: Pos) => {
    if (!sel) return
    const me = at(board, sel[0], sel[1])!
    const taken = at(board, to[0], to[1])
    setBoard(movePiece(board, sel, to))
    setSel(null)
    setMsg(`${eulReul(pieceName(me))} 옮겼어요.${taken ? ` ${eulReul(pieceName(taken))} 잡았어요.` : ''}`)
  }

  const cells: React.ReactNode[] = []
  for (let y = 0; y < RANKS; y++) {
    for (let x = 0; x < FILES; x++) {
      const p = at(board, x, y)
      const target = isTarget(x, y)
      const style = { left: px(x), top: px(y) }
      const isSel = sel?.[0] === x && sel?.[1] === y
      const big = p?.kind === 'gung'
      const disc = p && (
        <span
          aria-hidden
          className={`flex items-center justify-center rounded-full bg-[#0c1119] border leading-none ${big ? 'w-[21px] h-[21px] text-[11px]' : 'w-[18px] h-[18px] text-[10px]'}`}
          style={{ borderColor: COLOR[p.side], color: COLOR[p.side] }}
        >
          {glyph(p)}
        </span>
      )
      const at0 = 'absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center'
      if (target) {
        cells.push(
          <button
            key={`${x},${y}`}
            type="button"
            tabIndex={tabIndex}
            aria-label={p ? `잡기: ${pieceName(p)} (${posName([x, y])})` : `여기로 옮기기: ${posName([x, y])}`}
            onClick={() => moveTo([x, y])}
            style={style}
            className={`${at0} w-6 h-6 rounded-full ${p ? 'ring-2 ring-amber' : ''} focus-visible:ring-2 focus-visible:ring-signal`}
          >
            {disc ?? <span aria-hidden className="w-[8px] h-[8px] rounded-full bg-amber/90" />}
          </button>,
        )
      } else if (p && MOVABLE.includes(p.kind)) {
        cells.push(
          <button
            key={`${x},${y}`}
            type="button"
            tabIndex={tabIndex}
            aria-pressed={isSel}
            aria-label={`${pieceName(p)} (${posName([x, y])})`}
            onClick={() => select([x, y])}
            style={style}
            className={`${at0} w-6 h-6 rounded-full ${isSel ? 'ring-2 ring-amber bg-amber/20' : 'ring-1 ring-signal/25 hover:ring-signal/60'} focus-visible:ring-2 focus-visible:ring-signal`}
          >
            {disc}
          </button>,
        )
      } else if (p) {
        cells.push(
          <span key={`${x},${y}`} style={style} className={`${at0} opacity-80`}>
            {disc}
          </span>,
        )
      }
    }
  }

  return (
    <>
      <DemoHeader title="차·마 행마 보기" sub="차나 마를 누르면 갈 수 있는 곳이 점으로 보여요. 점을 누르면 옮겨요." />
      {/* 좁은 카드(휴대폰 2D)에서는 설명·단추가 판 아래로 내려간다 */}
      <div className="flex flex-wrap gap-2 items-start">
        <div role="group" aria-label="장기판 (차·마만 움직일 수 있어요)" className="relative shrink-0" style={{ width: W, height: H }}>
          <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} aria-hidden className="absolute inset-0">
            <rect x={0} y={0} width={W} height={H} rx={3} fill="#1a1712" />
            <g stroke="#8a7a5c" strokeWidth={0.8}>
              {Array.from({ length: FILES }, (_, i) => (
                <line key={`v${i}`} x1={px(i)} y1={px(0)} x2={px(i)} y2={px(RANKS - 1)} />
              ))}
              {Array.from({ length: RANKS }, (_, j) => (
                <line key={`h${j}`} x1={px(0)} y1={px(j)} x2={px(FILES - 1)} y2={px(j)} />
              ))}
              {[0, 7].map((top) => (
                <g key={top}>
                  <line x1={px(3)} y1={px(top)} x2={px(5)} y2={px(top + 2)} />
                  <line x1={px(5)} y1={px(top)} x2={px(3)} y2={px(top + 2)} />
                </g>
              ))}
            </g>
          </svg>
          {cells}
        </div>
        <div className="flex flex-col gap-2 min-w-[72px] flex-1 pt-0.5">
          <p className="text-[11px] text-fg-dim leading-snug min-h-[4.5em]" aria-live="polite">
            {msg}
          </p>
          <button
            type="button"
            tabIndex={tabIndex}
            aria-disabled={board === INITIAL}
            onClick={() => {
              setBoard(INITIAL)
              setSel(null)
              setMsg('처음 배치로 돌렸어요.')
            }}
            className={`${BTN_QUIET} self-start`}
          >
            처음 배치로
          </button>
          {project.liveUrl && (
            <a
              href={project.liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              tabIndex={tabIndex}
              aria-label={`${project.title} 사이트에서 두기 (새 창)`}
              className="self-start font-mono text-[11px] text-signal border border-signal/30 px-2.5 py-1 rounded-sm hover:bg-signal/10 focus-visible:bg-signal/10 transition-colors"
            >
              사이트에서 두기 <span aria-hidden>↗</span>
            </a>
          )}
        </div>
      </div>
      <p className={NOTE}>증강·AI 없이 표준 장기의 차·마 행마만 보여 주는 시연용 판입니다(장군 규칙은 생략).</p>
    </>
  )
}
