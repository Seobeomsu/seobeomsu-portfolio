'use client'
import { useRef } from 'react'
import { motion, useInView } from 'framer-motion'
import SectionHeader from '@/components/ui/SectionHeader'
import { useContent } from '@/lib/locale'

export default function About() {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '-100px' })
  const { ui } = useContent()

  return (
    <section id="about" ref={ref} className="relative py-24 px-6 sm:px-10 lg:px-20 bg-ink border-t border-line">
      <div className="max-w-6xl mx-auto">
        <SectionHeader index="01" en="ABOUT" right="whoami">
          {ui.about.heading}
        </SectionHeader>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 lg:gap-16 items-start">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6 }}
            className="space-y-4 text-fg-dim text-[15px] leading-relaxed"
          >
            {ui.about.paragraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.15 }}
            className="space-y-3"
          >
            {ui.about.strengths.map(({ tag, title, desc }) => (
              <div key={title} className="group relative bg-ink-2 border border-line-2 rounded-md p-4 pl-5 overflow-hidden transition-colors hover:border-signal/40">
                <span className="absolute left-0 top-0 bottom-0 w-[3px] bg-signal/50 transition-colors group-hover:bg-signal" />
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="font-mono text-[10px] tracking-widest text-signal">[{tag}]</span>
                  <h3 className="font-kr text-[14px] font-semibold text-fg">{title}</h3>
                </div>
                <p className="text-muted text-[12.5px] leading-relaxed">{desc}</p>
              </div>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  )
}
