/**
 * 컴포넌트 접근성 점검 (axe-core, jsdom).
 * jsdom에는 레이아웃·색이 없어서 color-contrast 같은 규칙은 여기서 못 본다 → 페이지 단위 점검(e2e/a11y.spec.ts)이 맡는다.
 * 여기서는 이름 없는 버튼·링크, 잘못된 ARIA, 대화상자 이름 같은 구조 문제를 잡는다. 심각(serious)·치명(critical)만 실패.
 */
import { render, screen, fireEvent } from '@testing-library/react'
import { configureAxe, toHaveNoViolations } from 'jest-axe'
import Nav from '@/components/Nav'
import Projects from '@/components/sections/Projects'
import ProjectModal from '@/components/ui/ProjectModal'
import { projects } from '@/data/projects'

expect.extend(toHaveNoViolations)

const axe = configureAxe({
  impactLevels: ['serious', 'critical'],
  rules: {
    // 컴포넌트 하나만 그리므로 랜드마크(main 등) 안에 있지 않은 건 당연하다
    region: { enabled: false },
  },
})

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

describe('접근성 (axe, serious·critical)', () => {
  it('Nav', async () => {
    const { container } = render(<Nav />)
    expect(await axe(container)).toHaveNoViolations()
  })

  it('Projects (2D 그리드)', async () => {
    const { container } = render(<Projects />)
    expect(container.querySelector('canvas')).toBeNull()
    expect(await axe(container)).toHaveNoViolations()
  })

  it('Projects에서 카드를 눌러 연 상세 창', async () => {
    render(<Projects />)
    fireEvent.click(screen.getByText(projects[0].title))
    const dialog = screen.getByRole('dialog', { name: projects[0].title })
    expect(await axe(document.body)).toHaveNoViolations()
    expect(dialog).toHaveAttribute('aria-modal', 'true')
  })

  it.each(projects.map((p) => [p.title, p] as const))('ProjectModal — %s', async (_title, project) => {
    render(<ProjectModal project={project} onClose={() => {}} />)
    expect(await axe(document.body)).toHaveNoViolations()
  })
})
