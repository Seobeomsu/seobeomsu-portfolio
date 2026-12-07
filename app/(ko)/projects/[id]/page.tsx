import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { allProjects, type Project } from '@/data/projects'
import { detailRouteIds, publishedDetails, type ProjectDetail } from '@/data/projectDetails'
import { diagrams } from '@/components/project-diagrams'
import { BASE_PATH } from '@/lib/site'

// 하위 페이지가 openGraph를 새로 쓰면 이미지가 빠지므로 직접 넣는다 (metadataBase가 origin이라 basePath를 붙임)
const OG_IMAGE = { url: `${BASE_PATH}/opengraph-image.png`, width: 1200, height: 630 }

type Props = { params: Promise<{ id: string }> }

// output: export — 빌드 때 만든 경로만 있다(그 밖은 404)
export const dynamicParams = false

export function generateStaticParams() {
  return detailRouteIds().map((id) => ({ id }))
}

const TYPE_LABEL: Record<Project['type'], string> = {
  graduation: '졸업작품',
  team: '팀 프로젝트',
  personal: '개인 프로젝트',
}

/** 제목 앞 이모지 빼기 (탭 제목용) */
const plainTitle = (t: string) => t.replace(/^[^\p{L}\p{N}]+/u, '').trim()

function load(id: string): { project: Project; detail: ProjectDetail | null } | null {
  const project = allProjects.find((p) => p.id === id)
  if (!project) return null
  const detail = publishedDetails().find((d) => d.id === id) ?? null
  return { project, detail }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const found = load(id)
  if (!found) return {}
  // root layout(app/(ko)/layout.tsx)의 제목 틀(%s | 서범수)을 쓰지 않고 그대로
  const title = { absolute: `${plainTitle(found.project.title)} | 서범수 포트폴리오` }
  // layout의 canonical·hreflang(홈 주소)·og:url을 물려받지 않게 이 페이지 주소로 덮는다 (한국어 한 벌이라 hreflang 없음)
  const url = `${BASE_PATH}/projects/${id}/`
  const page = {
    alternates: { canonical: url },
    openGraph: { type: 'article' as const, locale: 'ko_KR', url, title: title.absolute, images: [OG_IMAGE] },
  }
  if (!found.detail) return { title, ...page, robots: { index: false, follow: true } }
  return {
    title,
    ...page,
    description: found.detail.summary,
    // 초안은 검색에 올리지 않는다
    robots: found.detail.draft ? { index: false, follow: true } : undefined,
  }
}

function SectionLabel({ n, en, children }: { n: string; en: string; children: React.ReactNode }) {
  return (
    <div className="mt-14 mb-5">
      <p className="font-mono text-[11px] text-amber tracking-[0.2em] mb-2">
        {`// ${n} — ${en}`}
      </p>
      <h2 className="font-kr text-[clamp(1.25rem,3vw,1.6rem)] font-bold text-fg">{children}</h2>
      <div className="mt-3 flex items-center gap-2" aria-hidden>
        <span className="w-1.5 h-1.5 bg-signal rotate-45" />
        <span className="h-px bg-line-2 flex-1" />
      </div>
    </div>
  )
}

export default async function ProjectDetailPage({ params }: Props) {
  const { id } = await params
  const found = load(id)
  if (!found) notFound()
  const { project, detail } = found

  return (
    <div className="min-h-screen bg-ink">
      <header className="border-b border-line-2 px-4 sm:px-10 lg:px-20 py-3.5 flex items-center justify-between gap-4">
        <Link href="/" className="font-mono text-[15px] font-semibold text-fg tracking-tight">
          seobeomsu<span className="text-signal">_</span>
        </Link>
        <Link href="/#projects" className="font-mono text-[12.5px] text-fg-dim hover:text-signal transition-colors">
          <span aria-hidden>← </span>프로젝트 목록
        </Link>
      </header>

      <main className="px-4 sm:px-10 lg:px-20 py-12 sm:py-16">
        <article className="max-w-3xl mx-auto">
          <div className="flex flex-wrap items-center gap-1.5 mb-4">
            <span className="font-mono text-[10px] tracking-wider text-signal border border-signal/25 bg-signal/[0.06] px-2 py-0.5 rounded-sm">
              {TYPE_LABEL[project.type]}
            </span>
            {detail?.draft && (
              <span className="font-mono text-[10px] tracking-wider text-amber border border-dashed border-amber/60 bg-amber/[0.08] px-2 py-0.5 rounded-sm">
                DRAFT · 사용자 확인 전 초안
              </span>
            )}
          </div>
          <h1 className="font-kr text-[clamp(1.6rem,4.2vw,2.4rem)] font-bold text-fg tracking-tight leading-tight">
            {project.title}
          </h1>
          <p className="mt-2 font-mono text-[12.5px] text-signal/80">{project.subtitle}</p>

          {!detail ? (
            <div className="mt-10 border border-dashed border-line-2 rounded-md p-6 text-fg-dim text-[14px] leading-relaxed">
              <p>상세 페이지를 준비하고 있습니다.</p>
              <p className="mt-2">
                <Link href="/#projects" className="text-signal hover:underline">
                  프로젝트 목록
                </Link>
                에서 요약을 볼 수 있습니다.
              </p>
            </div>
          ) : (
            <DetailBody detail={detail} />
          )}

          <div className="mt-16 pt-6 border-t border-line-2">
            <Link href="/#projects" className="font-mono text-[12.5px] text-fg-dim hover:text-signal transition-colors">
              <span aria-hidden>← </span>다른 프로젝트 보기
            </Link>
          </div>
        </article>
      </main>
    </div>
  )
}

function DetailBody({ detail }: { detail: ProjectDetail }) {
  const links = detail.links
  return (
    <>
      {/* 한 줄 요약 */}
      <p className="mt-8 text-[clamp(1.05rem,2.4vw,1.2rem)] text-fg leading-relaxed border-l-2 border-signal pl-4">
        {detail.summary}
      </p>
      {detail.role && (
        <p className="mt-5 text-[13.5px] text-fg-dim leading-relaxed">
          <span className="font-mono text-[11px] text-signal mr-2">ROLE</span>
          {detail.role}
        </p>
      )}

      <SectionLabel n="01" en="CONTEXT">
        배경과 문제
      </SectionLabel>
      <div className="space-y-4 text-[15px] text-fg-dim leading-[1.85]">
        {detail.background.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </div>

      <SectionLabel n="02" en="DESIGN">
        설계와 해결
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
