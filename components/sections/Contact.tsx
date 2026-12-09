'use client'
import { useRef } from 'react'
import Link from 'next/link'
import { motion, useInView } from 'framer-motion'
import SectionHeader from '@/components/ui/SectionHeader'
import { contactLinks } from '@/data/contact'
import { useContent } from '@/lib/locale'

export default function Contact() {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '-100px' })
  const { locale, ui } = useContent()

  return (
    <section id="contact" ref={ref} className="relative py-28 px-6 sm:px-10 lg:px-20 bg-ink border-t border-line">
      <div className="max-w-3xl mx-auto text-center">
        <SectionHeader index="05" en="CONTACT" center>
          {ui.contact.heading}
        </SectionHeader>

        <p className="text-fg-dim text-[15px] mb-10">
          {ui.contact.intro}
        </p>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.5 }}
          className="mx-auto max-w-lg divide-y divide-line-2 border border-line-2 rounded-md overflow-hidden bg-ink-2 text-left"
        >
          {contactLinks.map(({ label: baseLabel, cmd, href, external, internal }) => {
            // 이력서(/resume/)는 한국어 한 벌뿐 — 영어판에서는 이름에 '한국어'라고 밝힌다 (ui.contact.resumeLabel)
            const isResume = cmd === 'resume'
            const label = isResume ? ui.contact.resumeLabel : baseLabel
            const className =
              'group flex items-center gap-3 px-5 py-4 font-mono text-[13px] transition-colors hover:bg-signal/[0.05]'
            const body = (
              <>
                <span className="text-signal/70 select-none">$</span>
                <span className="text-muted w-16 shrink-0">{cmd}</span>
                <span className="text-fg-dim group-hover:text-signal transition-colors truncate">{label}</span>
                <span className="ml-auto text-muted group-hover:text-signal transition-colors">{internal ? '→' : '↗'}</span>
              </>
            )
            return internal ? (
              <Link key={cmd} href={href} hrefLang={isResume && locale !== 'ko' ? 'ko' : undefined} className={className}>
                {body}
              </Link>
            ) : (
              <a
                key={cmd}
                href={href}
                {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                className={className}
              >
                {body}
              </a>
            )
          })}
        </motion.div>
      </div>
    </section>
  )
}
