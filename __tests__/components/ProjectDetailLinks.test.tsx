import { render, screen, fireEvent, within } from '@testing-library/react'
import Projects from '@/components/sections/Projects'
import ProjectModal from '@/components/ui/ProjectModal'
import { projects } from '@/data/projects'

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

// next/link는 trailingSlash 설정에 맞춰 끝 / 를 정리한다(빌드에서는 붙고, jest에서는 빠진다)
const HREF = expect.stringMatching(/^\/projects\/raildock\/?$/)

describe('상세 페이지 링크', () => {
  const p = projects.find((x) => x.id === 'raildock')!

  it('상세 창: detailHref가 있으면 "자세히 보기 →" 링크가 붙는다', () => {
    render(<ProjectModal project={p} onClose={() => {}} detailHref="/projects/raildock/" />)
    const link = screen.getByRole('link', { name: /자세히 보기/ })
    expect(link).toHaveAttribute('href', HREF)
  })

  it('상세 창: detailHref가 없으면(배포 빌드의 초안) 링크가 없다', () => {
    render(<ProjectModal project={p} onClose={() => {}} />)
    expect(screen.queryByRole('link', { name: /자세히 보기/ })).toBeNull()
  })

  it('2D 그리드: 공개된 상세가 있는 카드에만 링크가 붙고, 상세 창에도 같은 링크가 뜬다', () => {
    render(<Projects detailIds={['raildock']} />)
    const links = screen.getAllByRole('link', { name: /자세히 보기/ })
    expect(links).toHaveLength(1)
    expect(links[0]).toHaveAttribute('href', HREF)

    fireEvent.click(screen.getByRole('button', { name: `${p.title} 상세 보기` }))
    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByRole('link', { name: /자세히 보기/ })).toHaveAttribute('href', HREF)
  })

  it('2D 그리드: detailIds가 없으면 링크가 없다', () => {
    render(<Projects />)
    expect(screen.queryByRole('link', { name: /자세히 보기/ })).toBeNull()
  })
})
