'use client'
import { useCallback, useRef, useState } from 'react'
import { motion, useInView } from 'framer-motion'
import type { ExperienceItem } from '@/data/experience'
import SectionHeader from '@/components/ui/SectionHeader'
import { useContent } from '@/lib/locale'
import { SpaceBoundary, useSpaceMode } from '@/components/space/useSpaceMode'
import { lazyComponent } from '@/components/lazyComponent'
import { useReanchorAfterSwap } from '@/lib/hashAnchorClient'

/** 시안 B 3D 타임라인 코드는 켤 때만 받는다 (2D 방문자·첫 화면은 받지 않는다) */
const ExperienceSpace = lazyComponent(() => import('@/components/space/ExperienceSpace'))

function Timeline({ items, inView }: { items: ExperienceItem[]; inView: boolean }) {
  return (
    <div className="relative space-y-7 pl-5 before:absolute before:left-0 before:top-1 before:bottom-1 before:w-px before:bg-line-2">
      {items.map((item, i) => (
        <motion.div
          key={item.title}
          initial={{ opacity: 0, x: -12 }}
          animate={inView ? { opacity: 1, x: 0 } : {}}
          transition={{ duration: 0.5, delay: i * 0.1 }}
          className="relative"
        >
          <span className="absolute -left-[22px] top-1.5 w-2 h-2 bg-signal rotate-45 ring-4 ring-ink" />
          <p className="font-mono text-[11px] text-signal tracking-wide mb-1">{item.period}</p>
          <h3 className="font-kr text-[14px] font-semibold text-fg mb-0.5">{item.title}</h3>
          <p className="font-mono text-[11px] text-muted mb-1.5">{item.organization}</p>
          <p className="text-[12.5px] text-fg-dim leading-relaxed">{item.description}</p>
        </motion.div>
      ))}
    </div>
  )
}

export default function Experience() {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '-100px' })
  const { ui, experiences } = useContent()
  const education = experiences.filter((e) => e.category === 'education')
  const activities = experiences.filter((e) => e.category === 'activity')

  // 시안 B(?proto=space): 지원하는 브라우저에서만 3D 타임라인. 정적 HTML은 언제나 아래 2D.
  const space = useSpaceMode()
  const [spaceFailed, setSpaceFailed] = useState(false)
  const onSpaceFail = useCallback((reason: string) => {
    console.warn('[proto-space] 경력 3D를 끄고 2D로 보여 줍니다:', reason)
    setSpaceFailed(true)
  }, [])
  // 청크가 올 때까지는 2D 타임라인을 그대로 둔다
  const spaceReady = ExperienceSpace.useReady(space && !spaceFailed, onSpaceFail)
  // 3D 타임라인으로 바뀌며 높이가 달라지면 #contact로 연 페이지가 밀린다 — 바꾼 직후 한 번 다시 맞춘다
  useReanchorAfterSwap('experience-space', spaceReady)

  return (
    <section id="experience" ref={ref} className="relative py-24 px-6 sm:px-10 lg:px-20 bg-ink-2 border-t border-line">
      <div className="max-w-6xl mx-auto">
        <SectionHeader index="04" en="TIMELINE" right="education / activity">
          {ui.experience.heading}
        </SectionHeader>

        {spaceReady ? (
          <SpaceBoundary onError={onSpaceFail}>
            <ExperienceSpace.Component items={experiences} onFail={onSpaceFail} />
          </SpaceBoundary>
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
          <div>
            <p className="flex items-center gap-2 font-mono text-[11px] text-muted uppercase tracking-widest mb-6">
              <span className="text-signal">#</span> Education
            </p>
            <Timeline items={education} inView={inView} />
          </div>
          <div>
            <p className="flex items-center gap-2 font-mono text-[11px] text-muted uppercase tracking-widest mb-6">
              <span className="text-signal">#</span> Activity
            </p>
            <Timeline items={activities} inView={inView} />
          </div>
        </div>
        )}
      </div>
    </section>
  )
}
