'use client'
import Link from 'next/link'
import type { Project } from '@/data/projects'
import { useContent } from '@/lib/locale'

/** 카드 바깥 틀(테두리·배경) — 2D 그리드와 3D 회랑이 같은 모양을 쓴다 */
export function cardFrameClass(project: Project, opaque = false) {
  if (project.draft) return 'bg-ink-2 border-amber/50 border-dashed hover:border-amber/80'
  // 3D 회랑에서는 뒤의 바닥 격자가 비치지 않게 같은 색을 불투명하게 쓴다 (ink-2 위 signal 4%)
  if (project.featured) {
    return `${opaque ? 'bg-[#0e1920]' : 'bg-signal/[0.04]'} border-signal/30 hover:border-signal/60`
  }
  return 'bg-ink-2 border-line-2 hover:border-signal/40'
}

/** 운영 링크: links가 있으면 그것, 없으면 liveUrl 하나("live") */
export function primaryLinks(project: Project): { label: string; url: string }[] {
  if (project.links?.length) return project.links
  return project.liveUrl ? [{ label: 'live', url: project.liveUrl }] : []
}

interface Props {
  project: Project
  index: number
  /** 3D 회랑: 카드 높이가 고정이라 긴 글은 줄여 보이고, 전체는 상세 창에서 본다 */
  compact?: boolean
  /** false면 링크·버튼을 탭 순서에서 뺀다(3D 회랑의 가운데가 아닌 카드) */
  tabbable?: boolean
  /** 상세 페이지 주소 (2D 그리드에서만 넘긴다) */
  detailHref?: string
  /** 오른쪽 위 자리를 다른 버튼(시안 A의 '미리 해보기')에 내준다 */
  hideIndex?: boolean
}

/** 프로젝트 카드 안쪽 내용. 클릭 처리(상세 열기)는 바깥 틀이 맡는다. */
export default function ProjectCardBody({ project, index, compact, tabbable = true, detailHref, hideIndex }: Props) {
  const tabIndex = tabbable ? undefined : -1
  const t = useContent().ui.card
  return (
    <>
      {/* 인덱스 마커 */}
      {!hideIndex && (
        <span className="absolute top-4 right-4 font-mono text-[10px] text-muted">
          {String(index + 1).padStart(2, '0')}
        </span>
      )}

      <div className={`flex flex-wrap items-center gap-1.5 mb-3 ${hideIndex ? 'pr-28' : ''}`}>
        <span className="font-mono text-[10px] tracking-wider text-signal border border-signal/25 bg-signal/[0.06] px-2 py-0.5 rounded-sm w-fit">
          {t.typeLabel[project.type]}
        </span>
        {project.draft && (
          <span className="font-mono text-[10px] tracking-wider text-amber border border-dashed border-amber/60 bg-amber/[0.08] px-2 py-0.5 rounded-sm w-fit">
            {t.draftBadge}
          </span>
        )}
      </div>
      <h3 className="font-kr text-[17px] font-bold text-fg mb-2">{project.title}</h3>
      <p
        className={`text-[13px] text-muted leading-relaxed mb-4 flex-1 ${compact ? 'line-clamp-4' : ''}`}
      >
        {project.description}
      </p>

      <div className="border-l-2 border-amber/60 bg-amber/[0.05] rounded-r-sm px-3 py-2 mb-4">
        <p className="font-mono text-[9px] tracking-widest text-amber mb-1">▲ RESULT</p>
        <p className={`text-[11.5px] text-amber/90 leading-relaxed ${compact ? 'line-clamp-3' : ''}`}>
          {project.achievement}
        </p>
      </div>

      {project.stacks.length > 0 && (
        <div className={`flex flex-wrap gap-1 mb-4 ${compact ? 'max-h-[44px] overflow-hidden' : ''}`}>
          {project.stacks.map((s) => (
            <span
              key={s}
              className="text-[10px] font-mono bg-ink border border-line-2 text-fg-dim px-1.5 py-0.5 rounded-sm"
            >
              {s}
            </span>
          ))}
        </div>
      )}

      <div className="flex gap-2 font-mono text-[11px] whitespace-nowrap">
        {/* 운영 링크(links 또는 liveUrl)가 주 링크, github는 보조 링크 */}
        {primaryLinks(project).map((l) => (
          <a
            key={l.url}
            href={l.url}
            target="_blank"
            rel="noopener noreferrer"
            tabIndex={tabIndex}
            aria-label={`${project.title} ${l.label} ${t.newWindow}`}
            onClick={(e) => e.stopPropagation()}
            className="text-signal border border-signal/30 px-3 py-1.5 rounded-sm hover:bg-signal/10 focus-visible:bg-signal/10 transition-colors"
          >
            {l.label} <span aria-hidden>↗</span>
          </a>
        ))}
        {/* 운영 링크가 둘 이상이면 카드 폭이 모자라 github는 상세 창에서만 보인다 */}
        {primaryLinks(project).length < 2 && (
          <a
            href={project.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            tabIndex={tabIndex}
            aria-label={`${project.title} github ${t.newWindow}`}
            onClick={(e) => e.stopPropagation()}
            className={
              primaryLinks(project).length > 0
                ? 'text-fg-dim border border-line-2 px-3 py-1.5 rounded-sm hover:border-signal/40 hover:text-signal focus-visible:text-signal transition-colors'
                : 'text-signal border border-signal/30 px-3 py-1.5 rounded-sm hover:bg-signal/10 focus-visible:bg-signal/10 transition-colors'
            }
          >
            github <span aria-hidden>↗</span>
          </a>
        )}
        <button
          type="button"
          data-role="detail"
          tabIndex={tabIndex}
          aria-label={t.detailLabel(project.title)}
          className="text-fg-dim border border-line-2 px-3 py-1.5 rounded-sm hover:border-signal/40 hover:text-signal focus-visible:text-signal transition-colors"
        >
          {t.detail} <span aria-hidden>→</span>
        </button>
      </div>
      {detailHref && (
        <Link
          href={detailHref}
          tabIndex={tabIndex}
          onClick={(e) => e.stopPropagation()}
          aria-label={`${project.title} 자세히 보기 (상세 페이지)`}
          className="mt-3 w-fit font-mono text-[11px] text-signal hover:underline focus-visible:underline"
        >
          자세히 보기 <span aria-hidden>→</span>
        </Link>
      )}
    </>
  )
}
