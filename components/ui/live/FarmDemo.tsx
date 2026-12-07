'use client'
/**
 * 파머 버니 맛보기: 작은 방치형 밭. 상태 기계는 lib/idleFarm.ts.
 * 밭 시계(FARM_TICK_MS)는 animate(가운데 카드·화면에 보임·움직임 줄이기 꺼짐)이고 자라는 칸이 있을 때만 돈다.
 * 그 밖에는 '시간 넘기기' 단추로 한 칸씩 넘긴다(움직임 줄이기에서도 끝까지 해 볼 수 있다).
 */
import { useState } from 'react'
import { ACTION_TEXT, GROW_TICKS, demoFarm, isIdle, tapTile, tick, tileLabel, type Tile } from '@/lib/idleFarm'
import { FARM_TICK_MS } from '@/lib/liveProto'
import { BTN_QUIET, DemoHeader, NOTE, useInterval, type DemoProps } from './shared'

const SOIL = '#8a7a5c'
const LEAF = '#3ee0d0'
const CARROT = '#ffb64d'

function TileArt({ tile }: { tile: Tile }) {
  const furrows = (
    <g stroke={SOIL} strokeWidth={1.4} strokeLinecap="round" opacity={0.8}>
      <line x1={8} y1={14} x2={32} y2={14} />
      <line x1={8} y1={22} x2={32} y2={22} />
      <line x1={8} y1={30} x2={32} y2={30} />
    </g>
  )
  switch (tile.state) {
    case 'empty':
      return (
        <g fill={SOIL} opacity={0.45}>
          <circle cx={11} cy={13} r={1} />
          <circle cx={26} cy={10} r={0.9} />
          <circle cx={19} cy={24} r={1.1} />
          <circle cx={30} cy={29} r={0.9} />
          <circle cx={9} cy={31} r={0.8} />
        </g>
      )
    case 'tilled':
      return furrows
    case 'growing': {
      const h = 5 + tile.age * 4
      return (
        <>
          {furrows}
          <g fill={LEAF}>
            <ellipse cx={17} cy={26 - h / 2} rx={2.2} ry={h / 2} transform={`rotate(-25 17 ${26 - h / 2})`} />
            <ellipse cx={23} cy={26 - h / 2} rx={2.2} ry={h / 2} transform={`rotate(25 23 ${26 - h / 2})`} />
          </g>
          {tile.age >= GROW_TICKS - 1 && <path d="M17 27 L23 27 L20 31 Z" fill={CARROT} />}
        </>
      )
    }
    case 'ripe':
      return (
        <>
          {furrows}
          <g fill={LEAF}>
            <ellipse cx={16} cy={11} rx={2.4} ry={6} transform="rotate(-25 16 11)" />
            <ellipse cx={20} cy={9} rx={2.4} ry={7} />
            <ellipse cx={24} cy={11} rx={2.4} ry={6} transform="rotate(25 24 11)" />
          </g>
          <path d="M14 17 L26 17 L20 35 Z" fill={CARROT} />
        </>
      )
  }
}

function Rabbit() {
  return (
    <svg viewBox="0 0 20 22" width={18} height={20} aria-hidden className="absolute -top-1.5 -right-1 drop-shadow">
      <ellipse cx={7} cy={6} rx={2.2} ry={5.5} fill="#e7edf3" />
      <ellipse cx={13} cy={6} rx={2.2} ry={5.5} fill="#e7edf3" />
      <ellipse cx={7} cy={6.5} rx={0.9} ry={3.6} fill="#ff9bb0" />
      <ellipse cx={13} cy={6.5} rx={0.9} ry={3.6} fill="#ff9bb0" />
      <circle cx={10} cy={14.5} r={6} fill="#e7edf3" />
      <circle cx={8} cy={13.5} r={0.9} fill="#080b11" />
      <circle cx={12} cy={13.5} r={0.9} fill="#080b11" />
    </svg>
  )
}

export function FarmDemo({ animate, tabIndex }: Omit<DemoProps, 'project'>) {
  const [farm, setFarm] = useState(demoFarm)
  const [msg, setMsg] = useState('빈 땅을 눌러 갈고, 한 번 더 눌러 심어요.')
  const idle = isIdle(farm)
  useInterval(animate && !idle, FARM_TICK_MS, () => setFarm((f) => tick(f)))

  return (
    <>
      <DemoHeader title="토끼 일꾼의 당근 밭" sub="밭을 눌러 갈고 심으면, 토끼 일꾼이 다 자란 당근을 거둬요." />
      <div className="flex items-center justify-between mb-2">
        <p className="font-mono text-[13px] text-amber tabular-nums" aria-live="polite" aria-atomic="true">
          <span aria-hidden>🥕</span> 당근 {farm.carrots}
        </p>
        <button
          type="button"
          tabIndex={tabIndex}
          aria-disabled={idle}
          onClick={() => !idle && setFarm((f) => tick(f))}
          className={BTN_QUIET}
        >
          시간 넘기기 <span aria-hidden>⏩</span>
        </button>
      </div>
      <div role="group" aria-label="당근 밭 8칸" className="grid grid-cols-4 gap-1.5">
        {farm.tiles.map((t, i) => (
          <button
            key={i}
            type="button"
            tabIndex={tabIndex}
            aria-label={tileLabel(t, i) + (farm.worker === i ? ' (토끼 일꾼이 있음)' : '')}
            onClick={() => {
              const r = tapTile(farm, i)
              setFarm(r.farm)
              setMsg(ACTION_TEXT[r.action])
            }}
            className={`relative aspect-square rounded-sm border bg-[#120f0b] transition-colors hover:border-signal/50 focus-visible:border-signal ${
              t.state === 'ripe' ? 'border-amber/60' : 'border-line-2'
            }`}
          >
            <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden>
              <TileArt tile={t} />
            </svg>
            {farm.worker === i && <Rabbit />}
          </button>
        ))}
      </div>
      <p className="text-[11.5px] text-fg-dim leading-snug mt-2" aria-live="polite">
        {msg}
      </p>
      <p className={NOTE}>실제 파머 버니 게임이 아니라, 카드 안에서 도는 시연용 미니 밭입니다.</p>
    </>
  )
}
