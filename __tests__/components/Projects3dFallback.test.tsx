/**
 * HTML-in-Canvas를 지원한다고 감지됐지만 WebGL2를 못 여는 경우(GPU 차단 목록 등):
 * 3D 회랑이 잠깐 붙었다가 스스로 2D 그리드로 돌아와야 한다.
 */
import { render, screen, waitFor, fireEvent } from '@testing-library/react'

jest.mock('../../lib/htmlInCanvas', () => {
  const actual = jest.requireActual('../../lib/htmlInCanvas')
  return { ...actual, supportsHtmlInCanvas: () => true }
})

import Projects from '@/components/sections/Projects'
import { projects } from '@/data/projects'
import { projectsEn } from '@/data/en/projects'
import { LocaleProvider } from '@/lib/locale'

beforeAll(() => {
  class IO {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return []
    }
  }
  class RO {
    observe() {}
    disconnect() {}
  }
  Object.assign(globalThis, { IntersectionObserver: IO, ResizeObserver: RO })
  // 넓은 화면, 움직임 줄이기 꺼짐
  window.matchMedia = ((q: string) => ({
    matches: !q.includes('reduce'),
    media: q,
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof window.matchMedia
  // jsdom의 getContext는 구현이 없어 null을 돌려준다 → WebGL2를 못 여는 상황
  jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  jest.spyOn(console, 'warn').mockImplementation(() => {})
})

describe('3D가 실패하면 2D로', () => {
  it('WebGL2를 못 열면 캔버스가 사라지고 모든 프로젝트가 2D 그리드로 보인다', async () => {
    const { container } = render(<Projects />)
    // 3D 코드(따로 받는 청크)가 와서 컨텍스트를 만들어 보고 실패한 뒤에야 2D로 돌아온다
    await waitFor(() => expect(HTMLCanvasElement.prototype.getContext).toHaveBeenCalled())
    await waitFor(() => expect(container.querySelector('canvas')).toBeNull())
    projects.forEach((p) => expect(screen.getByText(p.title)).toBeInTheDocument())
    // 실패 뒤에는 3D로 돌아가는 버튼을 숨긴다
    expect(screen.queryByRole('button', { name: '3D 회랑' })).toBeNull()
  })
})

describe('영어 페이지(/en/)에서도 3D가 실패하면 2D로', () => {
  it('WebGL2를 못 열면 영어 카드가 2D 그리드로 보인다', async () => {
    const { container } = render(
      <LocaleProvider locale="en">
        <Projects />
      </LocaleProvider>,
    )
    await waitFor(() => expect(container.querySelector('canvas')).toBeNull())
    projectsEn.forEach((p) => expect(screen.getByText(p.title)).toBeInTheDocument())
    expect(screen.queryByRole('button', { name: '3D gallery' })).toBeNull()
  })
})

describe('보기 전환', () => {
  it('사용자가 목록을 고르면 3D를 시도하지 않는다', () => {
    window.localStorage.setItem('seobeomsu-portfolio:projects-view', '2d')
    const { container } = render(<Projects />)
    expect(container.querySelector('canvas')).toBeNull()
    window.localStorage.clear()
  })

  it('상세 버튼은 프로젝트 이름이 붙은 이름으로 읽힌다', () => {
    window.localStorage.setItem('seobeomsu-portfolio:projects-view', '2d')
    render(<Projects />)
    expect(screen.getByRole('button', { name: `${projects[0].title} 상세 보기` })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: `${projects[0].title} 상세 보기` }))
    expect(screen.getByRole('dialog', { name: projects[0].title })).toBeInTheDocument()
    window.localStorage.clear()
  })
})
