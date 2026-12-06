import { render, screen } from '@testing-library/react'
import Nav from '@/components/Nav'

describe('Nav', () => {
  it('로고 텍스트를 렌더링한다', () => {
    render(<Nav />)
    expect(screen.getByText(/seobeomsu/i)).toBeInTheDocument()
  })
  it('인쇄용 이력서 페이지 링크가 있다', () => {
    render(<Nav />)
    const link = screen.getByRole('link', { name: /이력서/ })
    // next/link가 그린다 — 테스트에선 trailingSlash·basePath 설정이 없어 '/resume', 빌드에선 '/seobeomsu-portfolio/resume/'
    expect(link.getAttribute('href')).toMatch(/\/resume\/?$/)
  })
  it('GitHub 링크가 있다', () => {
    render(<Nav />)
    const link = screen.getByRole('link', { name: /github/i })
    expect(link).toHaveAttribute('href', 'https://github.com/Seobeomsu')
  })
})
