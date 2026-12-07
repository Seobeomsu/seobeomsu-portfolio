'use client'
import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import type { Project } from '@/data/projects'
import { primaryLinks } from '@/components/ui/ProjectCardBody'
import { useContent } from '@/lib/locale'
import { LiveDemo } from '@/components/ui/LiveDemos'
import { DEMO_OPEN_LABEL, liveDemoKind } from '@/lib/liveProto'

interface Props {
  project: Project
  onClose: () => void
  /** 상세 페이지 주소. 있으면 '자세히 보기 →' 링크가 붙는다(배포 빌드에서는 공개된 상세만). */
  detailHref?: string
  /** 시안 A(?proto=live): 상세 창에도 같은 맛보기를 보여 준다 */
  live?: boolean
  reducedMotion?: boolean
}

export default function ProjectModal({ project, onClose, detailHref, live = false, reducedMotion = false }: Props) {
  const demoKind = live ? liveDemoKind(project.id) : null
  const dialogRef = useRef<HTMLDivElement>(null)
  const { ui } = useContent()
  const t = ui.modal
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    // 열릴 때 닫기 버튼으로 포커스, 닫힐 때 원래 자리(예: "상세" 버튼)로 되돌린다
    const prev = document.activeElement as HTMLElement | null
    closeRef.current?.focus({ preventScroll: true })

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
        return
      }
      // Tab 순환: 대화상자 밖(뒤의 페이지)으로 포커스가 나가지 않게
      if (e.key === 'Tab' && dialogRef.current) {
        const items = dialogRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')
        if (items.length === 0) return
        const first = items[0]
        const last = items[items.length - 1]
        const active = document.activeElement
        if (e.shiftKey && (active === first || !dialogRef.current.contains(active))) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && (active === last || !dialogRef.current.contains(active))) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      if (prev && document.contains(prev)) prev.focus({ preventScroll: true })
    }
  }, [onClose])

  return (
    <AnimatePresence>
      <motion.div
        data-testid="modal-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 z-[60] bg-ink/80 backdrop-blur-sm flex items-center justify-center p-4"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 16 }}
          transition={{ duration: 0.2 }}
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-modal-title"
          onClick={(e) => e.stopPropagation()}
          className="relative bg-ink-2 border border-line-2 rounded-lg max-w-xl w-full p-7 max-h-[90vh] overflow-y-auto"
        >
          {/* 모서리 정합 마크 */}
          <span className="absolute top-3 left-3 w-2.5 h-2.5 border-t border-l border-signal/40" aria-hidden />
          <span className="absolute bottom-3 right-3 w-2.5 h-2.5 border-b border-r border-signal/40" aria-hidden />

          <button
            ref={closeRef}
            type="button"
            aria-label={t.close}
            onClick={onClose}
            className="absolute top-4 right-4 font-mono text-muted hover:text-signal text-lg leading-none transition-colors"
          >
            ✕
          </button>

          <span className="inline-block font-mono text-[10px] tracking-wider text-signal border border-signal/25 bg-signal/[0.06] px-2 py-0.5 rounded-sm mb-3">
            {t.typeLabel[project.type]}
          </span>
          {project.draft && (
            <span className="inline-block ml-1.5 font-mono text-[10px] tracking-wider text-amber border border-dashed border-amber/60 bg-amber/[0.08] px-2 py-0.5 rounded-sm mb-3">
              {ui.card.draftBadge}
            </span>
          )}
          <h3 id="project-modal-title" className="font-kr text-xl font-bold text-fg mb-1">{project.title}</h3>
          <p className="font-mono text-[12px] text-signal/80 mb-5">{project.subtitle}</p>
          <p className="text-[13.5px] text-fg-dim leading-relaxed mb-5">{project.description}</p>

          <div className="bg-ink border border-line-2 rounded-md p-4 mb-4">
            <p className="font-mono text-[10px] tracking-widest text-signal mb-2">// PROBLEM → SOLUTION</p>
            <p className="text-[13px] text-fg-dim leading-relaxed">{project.story}</p>
          </div>

          <div className="border-l-2 border-amber/60 bg-amber/[0.05] rounded-r-md p-4 mb-5">
            <p className="font-mono text-[10px] tracking-widest text-amber mb-2">▲ RESULT</p>
            <p className="text-[13px] text-amber/90 leading-relaxed">{project.achievement}</p>
          </div>

          {demoKind && (
            <section
              aria-label={`${project.title} ${DEMO_OPEN_LABEL[demoKind]}`}
              data-live-demo=""
              className="w-full max-w-[340px] mx-auto bg-ink border border-line-2 rounded-md p-4 mb-5 flex flex-col"
            >
              <LiveDemo kind={demoKind} project={project} animate={!reducedMotion} />
            </section>
          )}

          <div className="flex flex-wrap gap-1.5 mb-6">
            {project.stacks.map((stack) => (
              <span key={stack} className="text-[10px] font-mono bg-ink border border-line-2 text-fg-dim px-2 py-0.5 rounded-sm">{stack}</span>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            {detailHref && (
              <Link
                href={detailHref}
                className="inline-flex items-center gap-2 font-mono text-[13px] text-ink bg-signal border border-signal px-4 py-2 rounded-sm hover:bg-signal/85 transition-colors"
              >
                자세히 보기 <span aria-hidden>→</span>
              </Link>
            )}
            {/* 운영 링크(links 또는 liveUrl)가 주 링크, github는 보조 링크 */}
            {primaryLinks(project).map((l) => (
              <a
                key={l.url}
                href={l.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 font-mono text-[13px] text-signal border border-signal/30 px-4 py-2 rounded-sm hover:bg-signal/10 transition-colors"
              >
                {l.label === 'live' ? t.visitSite : l.label} ↗
              </a>
            ))}
            <a
              href={project.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={
                primaryLinks(project).length > 0
                  ? 'inline-flex items-center gap-2 font-mono text-[13px] text-fg-dim border border-line-2 px-4 py-2 rounded-sm hover:border-signal/40 hover:text-signal transition-colors'
                  : 'inline-flex items-center gap-2 font-mono text-[13px] text-signal border border-signal/30 px-4 py-2 rounded-sm hover:bg-signal/10 transition-colors'
              }
            >
              {t.viewGithub} ↗
            </a>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
