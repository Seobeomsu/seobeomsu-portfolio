'use client'
/**
 * 레일독·동아리 홈페이지 맛보기: 단추로 바꿔 보는 작은 비교 도식. 데이터는 lib/explainers.ts.
 * 카드에 이미 적힌 사실만 쓰고(레일독 80%, 동아리 3배), 계속 움직이는 그림은 없다.
 */
import { useId, useState } from 'react'
import {
  DELIVERY_TEXT,
  MOCK_POSTS,
  NODE_LABEL,
  deliveryPath,
  displayAuthor,
  type DeliveryMode,
  type NodeId,
} from '@/lib/explainers'
import { DemoHeader, NOTE, Toggle } from './shared'

// ── 레일독 ─────────────────────────────────────────────────────────
const BOX: Record<NodeId, { x: number; y: number }> = {
  s3: { x: 4, y: 58 },
  server: { x: 100, y: 8 },
  cdn: { x: 100, y: 108 },
  user: { x: 196, y: 58 },
}
const BW = 80
const BH = 34
// 노드 사이 선(꺾은선). 같은 두 노드 사이에 파일·데이터가 함께 가면 살짝 비켜 그린다.
const ROUTE: Record<string, string> = {
  's3>server': 'M84 70 H92 V25 H100',
  's3>cdn': 'M84 80 H92 V125 H100',
  'server>user:file': 'M180 21 H188 V70 H196',
  'server>user:data': 'M180 31 H184 V75 H196',
  'cdn>user': 'M180 125 H188 V82 H196',
}
const FILE = '#ffb64d'
const DATA = '#3ee0d0'

function pathSummary(mode: DeliveryMode) {
  const files = deliveryPath(mode).filter((e) => e.carries === 'file')
  const chain = [files[0].from, ...files.map((e) => e.to)].map((n) => NODE_LABEL[n]).join(' → ')
  return `이미지·영상 파일: ${chain}. 데이터: 백엔드 서버 → 사용자.`
}

export function DataPathDemo({ tabIndex }: { tabIndex?: number }) {
  const [mode, setMode] = useState<DeliveryMode>('server')
  // 같은 맛보기가 카드와 상세 창에 함께 있어도 화살촉 id가 겹치지 않게
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const edges = deliveryPath(mode)
  const active = new Set(edges.map((e) => (e.from === 'server' && e.to === 'user' ? `server>user:${e.carries}` : `${e.from}>${e.to}`)))
  const hot = (n: NodeId) => edges.some((e) => e.carries === 'file' && (e.from === n || e.to === n))
  const text = DELIVERY_TEXT[mode]

  return (
    <>
      <DemoHeader title="AI 결과물 전달 구조" sub="단추를 바꿔 파일이 어디로 지나가는지 비교해 보세요." />
      <Toggle
        label="전달 방식"
        value={mode}
        onChange={setMode}
        tabIndex={tabIndex}
        options={[
          { value: 'server', label: DELIVERY_TEXT.server.title },
          { value: 'direct', label: 'S3 + CloudFront' },
        ]}
      />
      <svg viewBox="0 0 280 150" role="img" aria-label={`${text.title}. ${pathSummary(mode)}`} className="w-full h-auto rounded-sm border border-line-2 bg-ink">
        <defs>
          {(['file', 'data'] as const).map((k) => (
            <marker key={k} id={`rd-${uid}-${k}`} viewBox="0 0 6 6" refX={5} refY={3} markerWidth={5} markerHeight={5} orient="auto">
              <path d="M0 0 L6 3 L0 6 Z" fill={k === 'file' ? FILE : DATA} />
            </marker>
          ))}
        </defs>
        {Object.entries(ROUTE).map(([key, d]) => {
          const on = active.has(key)
          const isFile = !key.endsWith(':data')
          if (!on) return <path key={key} d={d} fill="none" stroke="#223142" strokeWidth={1} strokeDasharray="2 3" />
          return (
            <path
              key={key}
              d={d}
              fill="none"
              stroke={isFile ? FILE : DATA}
              strokeWidth={isFile ? 3 : 1.2}
              markerEnd={`url(#rd-${uid}-${isFile ? 'file' : 'data'})`}
            />
          )
        })}
        {(Object.keys(BOX) as NodeId[]).map((n) => {
          const b = BOX[n]
          const dim = n === 'cdn' && mode === 'server'
          const busy = n === 'server' && hot('server')
          return (
            <g key={n} opacity={dim ? 0.35 : 1}>
              <rect
                x={b.x}
                y={b.y}
                width={BW}
                height={BH}
                rx={3}
                fill="#0c1119"
                stroke={busy ? FILE : '#3ee0d0'}
                strokeOpacity={busy ? 0.9 : 0.5}
                strokeWidth={busy ? 1.5 : 1}
              />
              <text x={b.x + BW / 2} y={b.y + 15} textAnchor="middle" fontSize={9.5} fill="#e7edf3">
                {NODE_LABEL[n]}
              </text>
              {n === 'server' && (
                <text x={b.x + BW / 2} y={b.y + 27} textAnchor="middle" fontSize={8} fill={busy ? FILE : '#9fb0c0'}>
                  {busy ? '파일까지 처리' : '데이터 처리만'}
                </text>
              )}
            </g>
          )
        })}
        <g fontSize={8} fill="#9fb0c0">
          <line x1={6} y1={10} x2={20} y2={10} stroke={FILE} strokeWidth={3} />
          <text x={24} y={13}>이미지·영상</text>
          <line x1={6} y1={24} x2={20} y2={24} stroke={DATA} strokeWidth={1.2} />
          <text x={24} y={27}>데이터</text>
        </g>
      </svg>
      <p className="text-[11.5px] text-fg-dim leading-snug mt-2" aria-live="polite">
        <span className="text-signal">{text.title}</span> — {text.body}
      </p>
      <p className={NOTE}>카드 내용을 단순화한 시연용 도식 · 수치는 카드의 결과</p>
    </>
  )
}

// ── 동아리 홈페이지 ────────────────────────────────────────────────
export function AnonPostDemo({ tabIndex }: { tabIndex?: number }) {
  const [anon, setAnon] = useState<'name' | 'anon'>('name')
  const masked = anon === 'anon'
  return (
    <>
      <DemoHeader title="족보 게시판, 이름을 가리면" sub="작성자 표시 방식을 바꿔 보세요." />
      <Toggle
        label="작성자 표시"
        value={anon}
        onChange={setAnon}
        tabIndex={tabIndex}
        options={[
          { value: 'name', label: '이름 노출' },
          { value: 'anon', label: '익명(이름 가림)' },
        ]}
      />
      <div className="rounded-sm border border-line-2 bg-ink overflow-hidden">
        <p className="font-mono text-[10px] text-fg-dim px-2.5 py-1.5 border-b border-line-2">족보 게시판 · 예시</p>
        <table className="w-full text-[11.5px]">
          <caption className="sr-only">족보 게시판 예시 글 목록 ({masked ? '익명' : '이름 노출'})</caption>
          <thead>
            <tr className="text-muted font-mono text-[9px]">
              <th scope="col" className="text-left font-normal px-2.5 py-1">
                제목
              </th>
              <th scope="col" className="text-right font-normal px-2.5 py-1">
                작성자
              </th>
            </tr>
          </thead>
          <tbody>
            {MOCK_POSTS.map((p) => (
              <tr key={p.title} className="border-t border-line">
                <td className="px-2.5 py-1.5 text-fg truncate max-w-[180px]">{p.title}</td>
                <td className={`px-2.5 py-1.5 text-right whitespace-nowrap ${masked ? 'text-signal' : 'text-amber'}`}>
                  {displayAuthor(p.author, masked)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-[11.5px] text-fg-dim leading-snug mt-2" aria-live="polite">
        {masked
          ? '작성자 이름을 가리는 익명 기능을 반영한 뒤 게시글 업로드 수가 약 3배로 늘었어요.'
          : '사용자 인터뷰에서 작성자 이름 노출에 대한 부담감이 족보 게시판 이용률이 낮은 주요 원인이었어요.'}
      </p>
      <p className={NOTE}>예시 글과 이름(홍길동 등)은 시연용이며 실제 게시판이 아닙니다.</p>
    </>
  )
}
