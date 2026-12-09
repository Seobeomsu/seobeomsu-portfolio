import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ResumePage, { metadata } from '@/app/(ko)/resume/page'
import { projects } from '@/data/projects'
import { experiences } from '@/data/experience'
import { EMAIL } from '@/data/contact'
import { plainTitle, resumeLinks, shortUrl } from '@/lib/resume'

describe('/resume/ 인쇄용 이력서', () => {
  it('제목(h1)은 이름 하나뿐이다', () => {
    render(<ResumePage />)
    const h1s = screen.getAllByRole('heading', { level: 1 })
    expect(h1s).toHaveLength(1)
    expect(h1s[0]).toHaveTextContent('서범수')
  })

  it('공개 프로젝트와 학력·활동이 모두 들어간다 (같은 data/*.ts에서)', () => {
    render(<ResumePage />)
    for (const p of projects) expect(screen.getByRole('heading', { level: 3, name: plainTitle(p.title) })).toBeInTheDocument()
    for (const e of experiences) expect(screen.getByRole('heading', { level: 3, name: e.title })).toBeInTheDocument()
  })

  it('연락처는 사이트에 이미 공개된 것(이메일·GitHub·포트폴리오)만 있다', () => {
    const { container } = render(<ResumePage />)
    expect(screen.getByText(EMAIL)).toBeInTheDocument()
    expect(screen.getByText('github.com/Seobeomsu')).toBeInTheDocument()
    expect(container.textContent).not.toMatch(/01[016789][-\s.]?\d{3,4}[-\s.]?\d{4}/) // 휴대폰 번호 없음
  })

  it('도구 막대(돌아가기·인쇄)가 랜드마크 안에 있다 (axe region)', () => {
    render(<ResumePage />)
    const nav = screen.getByRole('navigation', { name: '이력서 도구' })
    expect(nav).toContainElement(screen.getByRole('button', { name: 'PDF로 저장(인쇄)' }))
    expect(screen.getByRole('main')).toBeInTheDocument()
  })

  it('twitter 메타데이터가 openGraph와 같은 제목·설명·이미지를 쓴다', () => {
    const og = metadata.openGraph as { title: string; description: string; images: { url: string }[] }
    const tw = metadata.twitter as { card: string; title: string; description: string; images: { url: string }[] }
    expect(tw.card).toBe('summary_large_image')
    expect(tw.title).toBe(og.title)
    expect(tw.description).toBe(og.description)
    expect(tw.images[0].url).toBe(og.images[0].url)
  })

  it('PDF로 저장(인쇄) 버튼이 window.print()를 부른다', async () => {
    const print = jest.fn()
    window.print = print
    render(<ResumePage />)
    await userEvent.click(screen.getByRole('button', { name: 'PDF로 저장(인쇄)' }))
    expect(print).toHaveBeenCalledTimes(1)
  })

  it('3D 캔버스나 draft 프로젝트가 없다', () => {
    const { container } = render(<ResumePage />)
    expect(container.querySelector('canvas')).toBeNull()
    expect(container.textContent).not.toContain('임시')
  })
})

describe('lib/resume', () => {
  it('제목 앞 이모지를 뗀다', () => {
    expect(plainTitle('⭐ 별도리 (Byeoldori)')).toBe('별도리 (Byeoldori)')
    expect(plainTitle('🏛 동아리 홈페이지')).toBe('동아리 홈페이지')
    expect(plainTitle('♟️ 증강장기')).toBe('증강장기')
    expect(plainTitle('그냥 제목')).toBe('그냥 제목')
  })

  it('짧은 주소로 적는다', () => {
    expect(shortUrl('https://byeoldori.com')).toBe('byeoldori.com')
    expect(shortUrl('https://www.instagram.com/x/')).toBe('www.instagram.com/x')
  })

  it('프로필 주소(비공개 저장소 대체)는 프로젝트 링크에서 뺀다', () => {
    // 별토끼는 비공개 저장소라 githubUrl이 프로필 주소 → 운영 주소만 남는다
    const byeoltokki = projects.find((p) => p.id === 'byeoltokki')!
    expect(byeoltokki.githubUrl).toBe('https://github.com/Seobeomsu')
    expect(resumeLinks(byeoltokki)).toEqual(['byeoltokki.com'])
    const byeoldori = projects.find((p) => p.id === 'byeoldori')!
    expect(resumeLinks(byeoldori)).toEqual(['byeoldori.com', 'github.com/Astronomy-Software/Byeoldori_App'])
  })
})
