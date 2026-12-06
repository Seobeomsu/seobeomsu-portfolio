import { render, screen } from '@testing-library/react'
import Projects from '@/components/sections/Projects'
import { projects } from '@/data/projects'
import { supportsHtmlInCanvas } from '@/lib/htmlInCanvas'

// jsdom에는 IntersectionObserver가 없다 (framer-motion useInView가 씀)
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

describe('Projects (HTML-in-Canvas 미지원 환경)', () => {
  it('jsdom은 HTML-in-Canvas를 지원하지 않는다고 판단한다', () => {
    expect(supportsHtmlInCanvas()).toBe(false)
  })

  it('기존 2D 카드 그리드가 모든 프로젝트를 보여 주고, 3D 캔버스·보기 전환은 없다', () => {
    const { container } = render(<Projects />)
    projects.forEach((p) => expect(screen.getByText(p.title)).toBeInTheDocument())
    expect(container.querySelector('canvas')).toBeNull()
    expect(screen.queryByRole('button', { name: '3D 회랑' })).toBeNull()
  })
})
