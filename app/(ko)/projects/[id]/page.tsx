import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { allProjects, type Project } from '@/data/projects'
import { detailRouteIds, publishedDetails, type ProjectDetail } from '@/data/projectDetails'
import ProjectDetailBody from '@/components/ProjectDetailBody'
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
                임시 · 사용자 확인 전 초안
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
            <ProjectDetailBody detail={detail} />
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
