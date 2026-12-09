'use client'
/**
 * 시안 B — 경력/학력 타임라인을 설계도 바닥 위 카드 줄로 (?proto=space 에서만).
 * 카드는 시작 연월 순서로 바닥의 시간 축 뒤에 서 있고, 섹션이 화면을 지나가는 동안
 * 카메라가 시간 축을 따라 옆걸음한다. 카드 내용은 data/experience 그대로.
 */
import { useCallback, useMemo } from 'react'
import SpaceCanvas, { type SpacePanel } from '@/components/space/SpaceCanvas'
import type { ExperienceItem } from '@/data/experience'
import {
  TIMELINE_CARD_W,
  chronologicalOrder,
  timelineScene,
  viewProgress,
  type SceneInput,
} from '@/lib/blueprintSpace'
import { useContent } from '@/lib/locale'

const CATEGORY_LABEL: Record<ExperienceItem['category'], string> = {
  education: 'Education',
  activity: 'Activity',
}

export default function ExperienceSpace({
  items,
  onFail,
}: {
  items: ExperienceItem[]
  onFail: (reason: string) => void
}) {
  const { ui } = useContent()
  // DOM(읽는 순서)도 시간순 → 화면 왼쪽→오른쪽과 같다
  const ordered = useMemo(() => chronologicalOrder(items.map((e) => e.period)).map((i) => items[i]), [items])
  const slots = useMemo(() => ordered.map((_, i) => i), [ordered])

  const scene = useCallback((input: SceneInput) => timelineScene({ ...input, slots }), [slots])
  const progressOf = useCallback((canvas: HTMLCanvasElement) => {
    const r = canvas.getBoundingClientRect()
    return viewProgress(r.top, r.height, window.innerHeight)
  }, [])

  const panels = useMemo<SpacePanel[]>(
    () =>
      ordered.map((item, i) => ({
        key: item.title,
        width: TIMELINE_CARD_W,
        className: 'rounded-md border border-line-2 bg-ink p-5',
        attrs: { role: 'listitem', 'aria-label': `${i + 1} / ${ordered.length}: ${item.title}` },
        node: (
          <>
            <p className="flex items-center gap-2 font-mono text-[10px] text-muted uppercase tracking-widest mb-3">
              <span className="w-2 h-2 bg-signal rotate-45" aria-hidden />
              {CATEGORY_LABEL[item.category]}
            </p>
            <p className="font-mono text-[11px] text-signal tracking-wide mb-1">{item.period}</p>
            <h3 className="font-kr text-[15px] font-semibold text-fg mb-0.5">{item.title}</h3>
            <p className="font-mono text-[11px] text-muted mb-2">{item.organization}</p>
            <p className="text-[12.5px] text-fg-dim leading-relaxed">{item.description}</p>
          </>
        ),
      })),
    [ordered],
  )

  return (
    <div role="list" aria-label={ui.experience.timelineLabel} className="relative -mx-6 sm:-mx-10 lg:-mx-20">
      <SpaceCanvas
        label="timeline"
        panels={panels}
        scene={scene}
        progressOf={progressOf}
        onFail={onFail}
        className="block w-full h-[520px]"
      />
    </div>
  )
}
