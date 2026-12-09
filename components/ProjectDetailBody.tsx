/**
 * 프로젝트 상세 페이지(/projects/<id>/) 본문. 페이지 파일은 정해진 이름만 내보낼 수 있어 따로 두었다(화면 테스트용).
 * 순서: 한눈에(무엇 / 내 역할 / 결과) → 한 줄 요약 → 문제 → 해결 → 결과 → 스택 → 링크.
 * 서버 컴포넌트 — 훅을 쓰지 않는다.
 */
import type { ReactNode } from 'react'
import type { ProjectDetail } from '@/data/projectDetails'
import { diagrams } from '@/components/project-diagrams'

/** 확인되지 않은 주장 표시. 초안(draft)에서만 그린다 → 배포 빌드에는 나가지 않는다. */
export const TODO_LABEL = 'TODO(확인 필요)'

function TodoNotes({ items, show }: { items?: string[]; show: boolean }) {
  if (!show || !items?.length) return null
  return (
    <ul className="mt-3 space-y-1.5">
      {items.map((t) => (
        <li
          key={t}
          data-todo
          className="text-[13px] leading-relaxed text-amber border border-dashed border-amber/60 bg-amber/[0.06] rounded-sm px-3 py-2"
        >
          <span className="font-mono text-[12px] font-semibold mr-2">{TODO_LABEL}</span>
          {t}
        </li>
      ))}
    </ul>
  )
}

function SectionLabel({ n, en, children }: { n: string; en: string; children: ReactNode }) {
  return (
    <div className="mt-14 mb-5">
      <p className="font-mono text-[11px] text-amber tracking-[0.2em] mb-2">{`// ${n} — ${en}`}</p>
      <h2 className="font-kr text-[clamp(1.25rem,3vw,1.6rem)] font-bold text-fg">{children}</h2>
      <div className="mt-3 flex items-center gap-2" aria-hidden>
        <span className="w-1.5 h-1.5 bg-signal rotate-45" />
        <span className="h-px bg-line-2 flex-1" />
      </div>
    </div>
  )
}

const GLANCE_ROWS: { key: keyof ProjectDetail['glance']; label: string }[] = [
  { key: 'what', label: '무엇' },
  { key: 'role', label: '내 역할' },
  { key: 'result', label: '결과' },
]

export default function ProjectDetailBody({ detail }: { detail: ProjectDetail }) {
  const links = detail.links
  const draft = detail.draft
  return (
    <>
      {/* 한눈에 — 채용 담당자·비개발자가 여기만 읽어도 되도록 세 줄 */}
      <section aria-labelledby="glance-heading" className="mt-8 border border-line-2 bg-ink-2 rounded-md p-5">
        <h2 id="glance-heading" className="font-kr text-[15px] font-bold text-fg mb-3">
          한눈에
        </h2>
        <dl className="space-y-2.5">
          {GLANCE_ROWS.map(({ key, label }) => (
            <div key={key} className="sm:flex sm:gap-4">
              <dt className="font-mono text-[12px] text-signal sm:w-16 sm:shrink-0 sm:pt-0.5 mb-0.5 sm:mb-0">{label}</dt>
              <dd className={`text-[14.5px] leading-relaxed ${key === 'result' ? 'text-amber' : 'text-fg'}`}>
                {detail.glance[key]}
              </dd>
            </div>
          ))}
        </dl>
        <TodoNotes items={detail.glanceTodo} show={draft} />
      </section>

      {/* 한 줄 요약 */}
      <p className="mt-8 text-[clamp(1.05rem,2.4vw,1.2rem)] text-fg leading-relaxed border-l-2 border-signal pl-4">
        {detail.summary}
      </p>

      <SectionLabel n="01" en="PROBLEM">
        문제
      </SectionLabel>
      <div className="space-y-4 text-[15px] text-fg-dim leading-[1.85]">
        {detail.background.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </div>

      <SectionLabel n="02" en="SOLUTION">
        해결
      </SectionLabel>
      <ol className="space-y-10">
        {detail.design.map((step) => {
          const Figure = step.diagram ? diagrams[step.diagram] : null
          return (
            <li key={step.title}>
              <h3 className="font-kr text-[17px] font-semibold text-fg mb-3">{step.title}</h3>
              <div className="space-y-3 text-[15px] text-fg-dim leading-[1.85]">
                {step.body.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </div>
              <TodoNotes items={step.todo} show={draft} />
              {Figure && <Figure />}
            </li>
          )
        })}
      </ol>

      <SectionLabel n="03" en="RESULT">
        결과
      </SectionLabel>
      <ul className="border-l-2 border-amber/60 bg-amber/[0.05] rounded-r-md p-5 space-y-2">
        {detail.results.map((r) => (
          <li key={r} className="text-[14.5px] text-amber/90 leading-relaxed">
            <span aria-hidden className="mr-2">▲</span>
            {r}
          </li>
        ))}
      </ul>
      <TodoNotes items={detail.resultsTodo} show={draft} />

      <SectionLabel n="04" en="STACK">
        기술 스택
      </SectionLabel>
      <dl className="space-y-3">
        {detail.stack.map((g) => (
          <div key={g.area} className="sm:flex sm:gap-4">
            <dt className="font-mono text-[11px] text-muted sm:w-24 sm:shrink-0 sm:pt-1 mb-1.5 sm:mb-0">{g.area}</dt>
            <dd className="flex flex-wrap gap-1.5">
              {g.items.map((s) => (
                <span key={s} className="text-[11px] font-mono bg-ink-2 border border-line-2 text-fg-dim px-2 py-0.5 rounded-sm">
                  {s}
                </span>
              ))}
            </dd>
          </div>
        ))}
      </dl>

      <SectionLabel n="05" en="LINKS">
        링크
      </SectionLabel>
      {links.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {links.map((l) => (
            <li key={l.url}>
              <a
                href={l.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 font-mono text-[13px] text-signal border border-signal/30 px-4 py-2 rounded-sm hover:bg-signal/10 transition-colors"
              >
                {l.label === 'live' ? '사이트 보기' : l.label} <span aria-hidden>↗</span>
                <span className="sr-only">(새 창)</span>
              </a>
            </li>
          ))}
        </ul>
      )}
      {detail.linkNote && <p className="mt-3 text-[13px] text-muted">{detail.linkNote}</p>}
    </>
  )
}
