'use client'
import { Component, useState, useRef, useCallback, useLayoutEffect, useSyncExternalStore, type ReactNode } from 'react'
import { motion, useInView } from 'framer-motion'
import type { Project } from '@/data/projects'
import { useContent } from '@/lib/locale'
import { detailPath } from '@/lib/detailPath'
import ProjectModal from '@/components/ui/ProjectModal'
import SectionHeader from '@/components/ui/SectionHeader'
import ProjectCardBody, { cardFrameClass } from '@/components/ui/ProjectCardBody'
import { lazyComponent } from '@/components/lazyComponent'
import { currentTier } from '@/lib/qualityTierClient'
import { initHashAnchor, reanchorOnce, useReanchorAfterSwap } from '@/lib/hashAnchorClient'
import LiveCardBody from '@/components/ui/LiveCardBody'
import { liveDemoKind, liveDemosIn, readLiveProto } from '@/lib/liveProto'
import { readProtoFlags } from '@/lib/protoFlags'
import {
  prefersReducedMotion,
  readViewPreference,
  supportsHtmlInCanvas,
  writeViewPreference,
} from '@/lib/htmlInCanvas'

type View = '2d' | '3d'

const REDUCE_Q = '(prefers-reduced-motion: reduce)'
// 가로가 넓어도 세로가 낮으면(가로로 눕힌 휴대폰) 600px 캔버스가 안 들어가므로 2D
const WIDE_Q = '(min-width: 768px) and (min-height: 500px)'
const noopSubscribe = () => () => {}
const serverFalse = () => false
/**
 * 3D 회랑을 써도 되는지. 3D 모드(NEXT_PUBLIC_3D_MODE / ?proto=)가 off이거나 ?no3d 면
 * 지원하지 않는 브라우저와 똑같이 2D만 보인다(lib/protoFlags.ts). 감지는 한 번만 한다.
 */
let canUse3dCache: boolean | null = null
const canUse3dHere = () => {
  if (canUse3dCache === null) {
    // 화질 단계가 이미 off(소프트웨어 렌더러였거나 이 세션에서 너무 느렸음)면 시도하지 않는다 — lib/qualityTierClient
    canUse3dCache = readProtoFlags().gallery && supportsHtmlInCanvas() && currentTier() !== 'off'
  }
  return canUse3dCache
}
/** 3D 회랑 코드는 3D를 쓸 때만 받는다(2D 방문자·첫 화면은 이 청크를 받지 않는다) */
const Gallery3D = lazyComponent(() => import('@/components/sections/ProjectsGallery3D'))
const serverNull = () => null
const hasMatchMedia = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function'
const isWide = () => hasMatchMedia() && window.matchMedia(WIDE_Q).matches
const mediaSubscribers = new Map<string, (cb: () => void) => () => void>()
function subscribeMedia(query: string) {
  let sub = mediaSubscribers.get(query)
  if (!sub) {
    sub = (cb: () => void) => {
      if (!hasMatchMedia()) return () => {}
      const mq = window.matchMedia(query)
      mq.addEventListener('change', cb)
      return () => mq.removeEventListener('change', cb)
    }
    mediaSubscribers.set(query, sub)
  }
  return sub
}

/** 3D 회랑 렌더 중 예외가 나도 페이지 전체가 내려가지 않고 2D로 바뀌게 */
class Gallery3DBoundary extends Component<{ onError: (reason: string) => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(error: unknown) {
    this.props.onError(String(error))
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

/** detailIds: 상세 페이지가 공개된 프로젝트 id (서버 쪽 app/page.tsx가 넘긴다 — 상세 문안을 클라이언트 번들에 싣지 않으려고) */
export default function Projects({ detailIds = [] }: { detailIds?: string[] }) {
  const [selected, setSelected] = useState<Project | null>(null)
  const { locale, ui, projects } = useContent()
  const t = ui.projects
  const hrefFor = (id: string) => (detailIds.includes(id) ? detailPath(id) : undefined)
  const ref = useRef<HTMLElement>(null)
  const inView = useInView(ref, { once: true, margin: '-100px' })

  // 처음(정적 HTML·서버 스냅샷)은 언제나 2D 그리드. 브라우저가 HTML-in-Canvas를 지원할 때만 3D로 바꾼다.
  const canUse3d = useSyncExternalStore(noopSubscribe, canUse3dHere, serverFalse)
  const reducedMotion = useSyncExternalStore(subscribeMedia(REDUCE_Q), prefersReducedMotion, serverFalse)
  const wide = useSyncExternalStore(subscribeMedia(WIDE_Q), isWide, serverFalse)
  const storedView = useSyncExternalStore(noopSubscribe, readViewPreference, serverNull)
  // 시안 A(살아 있는 카드): 3D 모드가 live·both 일 때만(NEXT_PUBLIC_3D_MODE / ?proto=). 정적 HTML·서버 스냅샷에서는 꺼져 있다.
  // 휴대폰(<768)·지원하지 않는 브라우저에서는 아래 2D 그리드 카드 안에서 같은 맛보기가 열린다.
  // 맛보기 글은 아직 한국어뿐이라 영어판(/en/)에서는 맛보기 없이 보통 카드로 둔다(liveDemosIn).
  const liveMode = useSyncExternalStore(noopSubscribe, readLiveProto, serverFalse)
  const live = liveMode && liveDemosIn(locale)
  const [gridDemo, setGridDemo] = useState<string | null>(null)
  const [chosen, setChosen] = useState<View | null>(null)
  const [failed, setFailed] = useState(false)
  const headingRef = useRef<HTMLDivElement>(null)

  const supported = canUse3d && !failed
  // 이번에 고른 보기 > 저장해 둔 보기 > 움직임 줄이기·좁은 화면이면 2D > 기본 3D
  const view: View = chosen ?? storedView ?? (reducedMotion || !wide ? '2d' : '3d')

  const choose = (v: View) => {
    setChosen(v)
    writeViewPreference(v)
  }

  const onFail = useCallback((reason: string) => {
    console.warn('[projects-3d] 3D 회랑을 끄고 2D로 보여 줍니다:', reason)
    // 3D 안에 포커스가 있었다면 사라지는 대신 섹션 제목으로 옮긴다
    const hadFocus = document.activeElement?.closest('#projects canvas') != null
    setFailed(true)
    if (hadFocus) requestAnimationFrame(() => headingRef.current?.focus())
  }, [])

  const want3d = supported && view === '3d'
  // 청크가 올 때까지는 지금의 2D 그리드를 그대로 보여 준다
  const show3d = Gallery3D.useReady(want3d, onFail)

  // 해시(#projects·#experience·#contact)로 연 페이지가 2D → 3D 교체로 밀리지 않게 (lib/hashAnchorClient)
  // 보기 전환 줄이 생기면 아래 섹션이 조금 밀린다 — 그 직후 한 번
  useReanchorAfterSwap('projects-toolbar', supported)
  // 2D 그리드(더 높다) → 3D 회랑(더 낮다): 바꾸는 순간 아래 섹션이 움직이지 않게 2D 높이를 한 프레임 붙잡아 두고
  // (첫 프레임에 3D가 실패해 2D로 돌아와도 두 번 출렁이지 않는다), 다음 프레임 그리기 전에 놓으면서 해시 자리로 다시 맞춘다.
  const gridHeight = useRef(0)
  useLayoutEffect(() => {
    if (!show3d && ref.current) gridHeight.current = ref.current.offsetHeight
  })
  useLayoutEffect(() => {
    const el = ref.current
    if (!show3d || !el) return
    initHashAnchor()
    if (gridHeight.current > 0) el.style.minHeight = `${gridHeight.current}px`
    const raf = requestAnimationFrame(() => {
      el.style.minHeight = ''
      reanchorOnce('projects-3d')
    })
    return () => {
      cancelAnimationFrame(raf)
      el.style.minHeight = ''
    }
  }, [show3d])

  return (
    <>
      <section
        id="projects"
        ref={ref}
        className="relative py-24 px-6 sm:px-10 lg:px-20 bg-ink border-t border-line"
      >
        <div ref={headingRef} tabIndex={-1} className="max-w-6xl mx-auto outline-none">
          <SectionHeader index="03" en="PROJECTS" right={`${projects.length} entries`}>
            {t.heading}
          </SectionHeader>

          {supported && (
            <div className="-mt-6 mb-6 flex items-center justify-between gap-3 font-mono text-[11px]">
              <span className="text-muted hidden sm:inline">
                {show3d ? t.hint3d : t.hint2d}
              </span>
              <div role="group" aria-label={t.viewLabel} className="flex border border-line-2 rounded-sm overflow-hidden ml-auto">
                {(['3d', '2d'] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    aria-pressed={view === v}
                    onClick={() => choose(v)}
                    className={`px-3 py-1 transition-colors ${
                      view === v ? 'bg-signal/15 text-signal' : 'text-fg-dim hover:text-signal'
                    }`}
                  >
                    {v === '3d' ? t.view3d : t.view2d}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {show3d ? (
          <div className="-mx-6 sm:-mx-10 lg:-mx-20">
            <Gallery3DBoundary onError={onFail}>
              <Gallery3D.Component
                projects={projects}
                onOpen={setSelected}
                onFail={onFail}
                reducedMotion={reducedMotion}
                live={live}
                paused={selected !== null}
              />
            </Gallery3DBoundary>
          </div>
        ) : (
          <div className="max-w-6xl mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {projects.map((project, i) => (
                <motion.div
                  key={project.id}
                  initial={{ opacity: 0, y: 22 }}
                  animate={inView ? { opacity: 1, y: 0 } : {}}
                  transition={{ duration: 0.5, delay: i * 0.1 }}
                  onClick={() => setSelected(project)}
                  className={`group relative cursor-pointer rounded-md p-5 border flex flex-col transition-colors ${cardFrameClass(project)}`}
                >
                  {live && liveDemoKind(project.id) ? (
                    <LiveCardBody
                      project={project}
                      index={i}
                      open={gridDemo === project.id}
                      onToggle={() => setGridDemo((cur) => (cur === project.id ? null : project.id))}
                      animate={gridDemo === project.id && !reducedMotion && selected === null}
                      swapAnim={!reducedMotion}
                    />
                  ) : (
                    <ProjectCardBody project={project} index={i} detailHref={hrefFor(project.id)} />
                  )}
                </motion.div>
              ))}
            </div>
          </div>
        )}
      </section>
      {selected && (
        <ProjectModal
          project={selected}
          onClose={() => setSelected(null)}
          detailHref={hrefFor(selected.id)}
          live={live}
          reducedMotion={reducedMotion}
        />
      )}
    </>
  )
}
