/**
 * 영어 페이지(/en/)에서 쓰는 구성 요소: 같은 구성 요소가 LocaleProvider locale="en" 아래에서 영어로 나온다.
 */
import { render, screen, fireEvent, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import Nav from '@/components/Nav'
import HomePage from '@/components/HomePage'
import Projects from '@/components/sections/Projects'
import ProjectModal from '@/components/ui/ProjectModal'
import { LocaleProvider } from '@/lib/locale'
import { projectsEn } from '@/data/en/projects'
import { projects } from '@/data/projects'

jest.mock('@vercel/analytics', () => ({ track: jest.fn() }))

const HANGUL = /[ㄱ-힝]/
const En = ({ children }: { children: ReactNode }) => <LocaleProvider locale="en">{children}</LocaleProvider>

beforeAll(() => {
  class IO {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return []
    }
  }
  Object.assign(globalThis, { IntersectionObserver: IO })
})

describe('언어 전환 (Nav)', () => {
  const saved = process.env.NEXT_PUBLIC_ENABLE_EN
  afterEach(() => {
    if (saved === undefined) delete process.env.NEXT_PUBLIC_ENABLE_EN
    else process.env.NEXT_PUBLIC_ENABLE_EN = saved
  })

  it('영어판 비공개(기본): 한국어 페이지에는 언어 전환도 /en/ 링크도 없다', () => {
    delete process.env.NEXT_PUBLIC_ENABLE_EN
    const { container } = render(<Nav />)
    expect(screen.queryByRole('group', { name: '언어' })).toBeNull()
    expect(container.querySelector('a[href^="/en"]')).toBeNull()
  })

  it('영어판 비공개여도 영어 페이지에서는 KO로 돌아가는 전환이 있다', () => {
    delete process.env.NEXT_PUBLIC_ENABLE_EN
    render(<Nav />, { wrapper: En })
    const group = screen.getByRole('group', { name: 'Language' })
    expect(within(group).getByRole('link', { name: 'KO' })).toHaveAttribute('href', '/')
  })

  it('영어판 공개(NEXT_PUBLIC_ENABLE_EN=1) 한국어 페이지: KO가 현재 페이지이고 EN은 /en/ 으로 간다', () => {
    process.env.NEXT_PUBLIC_ENABLE_EN = '1'
    render(<Nav />)
    const group = screen.getByRole('group', { name: '언어' })
    expect(within(group).getByRole('link', { name: 'KO' })).toHaveAttribute('aria-current', 'page')
    const en = within(group).getByRole('link', { name: 'EN' })
    // jest에는 next.config(trailingSlash)가 없어 /en 으로 나온다. 빌드 결과는 static-export 테스트가 본다
    expect(en.getAttribute('href')).toMatch(/^\/en\/?$/)
    expect(en).toHaveAttribute('hreflang', 'en')
    expect(en).not.toHaveAttribute('aria-current')
  })

  it('영어 페이지: 메뉴가 영어이고 KO는 / 로 돌아간다', () => {
    render(<Nav />, { wrapper: En })
    const group = screen.getByRole('group', { name: 'Language' })
    expect(within(group).getByRole('link', { name: 'EN' })).toHaveAttribute('aria-current', 'page')
    expect(within(group).getByRole('link', { name: 'KO' })).toHaveAttribute('href', '/')
    expect(screen.getByRole('link', { name: /Projects$/ })).toHaveAttribute('href', '#projects')
    // 이력서는 한국어 /resume/ 한 벌 — 영어판은 접근성 이름에 '(Korean, print/PDF)'를 밝히고 hreflang="ko"
    const resume = screen.getByRole('link', { name: 'Résumé (Korean, print/PDF)' })
    expect(resume.getAttribute('href')).toMatch(/^\/resume\/?$/)
    expect(resume).toHaveAttribute('hreflang', 'ko')
    expect(resume).not.toHaveAttribute('download')
  })
})

describe('영어 프로젝트 (2D 대체 화면·상세 창)', () => {
  it('모든 영어 프로젝트 제목이 보이고 한국어 제목은 없다', () => {
    render(<Projects />, { wrapper: En })
    projectsEn.forEach((p) => expect(screen.getByText(p.title)).toBeInTheDocument())
    projects.forEach((p) => expect(screen.queryByText(p.title)).toBeNull())
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Featured projects')
  })

  it('Details 버튼이 영어 상세 창을 연다', () => {
    render(<Projects />, { wrapper: En })
    fireEvent.click(screen.getByRole('button', { name: `Details for ${projectsEn[0].title}` }))
    const dialog = screen.getByRole('dialog', { name: projectsEn[0].title })
    expect(within(dialog).getByRole('button', { name: 'Close' })).toBeInTheDocument()
    expect(within(dialog).getByText('Capstone project')).toBeInTheDocument()
    expect(within(dialog).getByRole('link', { name: /Visit site/ })).toHaveAttribute('href', 'https://byeoldori.com')
    expect(dialog.textContent).not.toMatch(HANGUL)
  })

  it('상세 창: 링크 이름(instagram·tiktok)과 GitHub 링크', () => {
    const lr = projectsEn.find((p) => p.id === 'lucky-rabbit')!
    render(<ProjectModal project={lr} onClose={() => {}} />, { wrapper: En })
    expect(screen.getByRole('link', { name: /instagram/ })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /View on GitHub/ })).toBeInTheDocument()
  })
})

describe('영어 페이지 전체', () => {
  it('화면 글에 한글이 남지 않는다', () => {
    const { container } = render(<HomePage locale="en" />)
    expect(container.textContent).not.toMatch(HANGUL)
    // 접근성 이름(aria-label)도 영어
    container.querySelectorAll('[aria-label]').forEach((el) => {
      expect(el.getAttribute('aria-label')).not.toMatch(HANGUL)
    })
  })
})
