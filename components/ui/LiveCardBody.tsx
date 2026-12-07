'use client'
/**
 * 시안 A — 살아 있는 카드. 맛보기가 있는 프로젝트 카드에 "▶ 미리 해보기" 단추를 달고,
 * 누르면 카드 안쪽이 맛보기로 바뀐다(다시 누르거나 Esc로 돌아온다). 2D 그리드와 3D 회랑이 같이 쓴다.
 *
 * 카드 바깥 틀은 클릭하면 상세 창을 열고, 3D 캔버스는 누르고 끌면 회랑을 넘긴다.
 * 맛보기 안의 클릭·포인터는 바깥으로 보내지 않아 입력창을 누르거나 글을 끌어 고를 수 있다.
 */
import { useId, useRef, useState } from 'react'
import type { Project } from '@/data/projects'
import ProjectCardBody from '@/components/ui/ProjectCardBody'
import { LiveDemo } from '@/components/ui/LiveDemos'
import { DEMO_OPEN_LABEL, liveDemoKind } from '@/lib/liveProto'

interface Props {
  project: Project
  index: number
  compact?: boolean
  tabbable?: boolean
  open: boolean
  onToggle: () => void
  /** 계속 바뀌는 그림(반짝임·밭 시계)을 돌려도 되는지 */
  animate: boolean
  /**
   * 2D: 맛보기 ↔ 카드 내용이 바뀔 때 짧게 떠오르는 CSS 애니메이션(.demo-swap, 움직임 줄이기면 없음).
   * 3D 회랑은 false — 대신 회랑이 WebGL로 카드를 뒤집는다(CSS 애니메이션은 프레임마다 텍스처를 다시 올리게 하므로).
   */
  swapAnim?: boolean
}

const stop = (e: React.SyntheticEvent) => e.stopPropagation()

export default function LiveCardBody({ project, index, compact, tabbable = true, open, onToggle, animate, swapAnim = false }: Props) {
  const demoId = useId()
  const toggleRef = useRef<HTMLButtonElement>(null)
  // 처음 그릴 때는 애니메이션 없이(페이지 등장 애니메이션과 겹치지 않게), 한 번이라도 바꾼 뒤부터
  const [swapped, setSwapped] = useState(false)
  const swapClass = swapAnim && swapped ? 'demo-swap' : ''
  const kind = liveDemoKind(project.id)
  if (!kind) return <ProjectCardBody project={project} index={index} compact={compact} tabbable={tabbable} />

  const tabIndex = tabbable ? undefined : -1
  const openLabel = DEMO_OPEN_LABEL[kind]

  return (
    <>
      <button
        ref={toggleRef}
        type="button"
        tabIndex={tabIndex}
        aria-expanded={open}
        aria-controls={open ? demoId : undefined}
        aria-label={open ? `${project.title} 카드로 돌아가기` : `${project.title} ${openLabel}`}
        onClick={(e) => {
          e.stopPropagation()
          setSwapped(true)
          onToggle()
        }}
        onPointerDown={stop}
        className={`absolute top-3.5 right-3.5 z-10 inline-flex items-center gap-1 min-h-6 font-mono text-[11px] px-2.5 py-1 rounded-sm border transition-colors ${
          open
            ? 'text-fg-dim border-line-2 bg-ink-2 hover:border-signal/40 hover:text-signal'
            : 'text-signal border-signal/40 bg-ink-2 hover:bg-signal/10 focus-visible:bg-signal/10'
        }`}
      >
        {open ? (
          <>
            <span aria-hidden>◀</span> 카드로
          </>
        ) : (
          <>
            <span aria-hidden>▶</span> {openLabel}
          </>
        )}
      </button>

      {open ? (
        <div
          id={demoId}
          role="group"
          aria-label={`${project.title} ${openLabel}`}
          data-live-demo=""
          onClick={stop}
          onPointerDown={stop}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.stopPropagation()
              setSwapped(true)
              onToggle()
              toggleRef.current?.focus({ preventScroll: true })
            }
          }}
          className={`flex-1 min-h-0 flex flex-col cursor-auto select-text ${swapClass}`}
        >
          <LiveDemo kind={kind} project={project} animate={animate} tabIndex={tabIndex} />
        </div>
      ) : (
        swapClass ? (
          <div className={`flex-1 min-h-0 flex flex-col ${swapClass}`}>
            <ProjectCardBody project={project} index={index} compact={compact} tabbable={tabbable} hideIndex />
          </div>
        ) : (
          <ProjectCardBody project={project} index={index} compact={compact} tabbable={tabbable} hideIndex />
        )
      )}
    </>
  )
}
