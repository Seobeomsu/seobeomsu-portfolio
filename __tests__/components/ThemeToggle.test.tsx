/**
 * 테마 고르기: NEXT_PUBLIC_ENABLE_THEME=1 빌드에서만 보인다. 고르면 <html data-theme>과 localStorage가 바뀐다.
 */
import { fireEvent, render, screen } from '@testing-library/react'
import ThemeToggle from '@/components/ThemeToggle'
import { THEME_KEY } from '@/lib/theme'

const ORIGINAL = process.env.NEXT_PUBLIC_ENABLE_THEME
let prefersLight = false

beforeAll(() => {
  window.matchMedia = ((q: string) => ({
    matches: q.includes('light') ? prefersLight : false,
    media: q,
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof window.matchMedia
})
afterEach(() => {
  process.env.NEXT_PUBLIC_ENABLE_THEME = ORIGINAL
  window.localStorage.clear()
  document.documentElement.removeAttribute('data-theme')
})

it('기본(설정 꺼짐)에서는 아무것도 그리지 않는다 — 어두운 테마만', () => {
  delete process.env.NEXT_PUBLIC_ENABLE_THEME
  const { container } = render(<ThemeToggle />)
  expect(container).toBeEmptyDOMElement()
})

it('설정을 켜면 auto·dark·light 단추, 고른 값이 저장·적용된다', () => {
  process.env.NEXT_PUBLIC_ENABLE_THEME = '1'
  prefersLight = true
  render(<ThemeToggle />)
  const group = screen.getByRole('group', { name: '화면 테마' })
  expect(group).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'auto' })).toHaveAttribute('aria-pressed', 'true')

  fireEvent.click(screen.getByRole('button', { name: 'dark' }))
  expect(document.documentElement.getAttribute('data-theme')).toBe('dark')
  expect(window.localStorage.getItem(THEME_KEY)).toBe('dark')
  expect(screen.getByRole('button', { name: 'dark' })).toHaveAttribute('aria-pressed', 'true')

  fireEvent.click(screen.getByRole('button', { name: 'light' }))
  expect(document.documentElement.getAttribute('data-theme')).toBe('light')

  // auto: 기기 설정(여기서는 밝게)을 따르고 저장 값은 지운다
  fireEvent.click(screen.getByRole('button', { name: 'auto' }))
  expect(document.documentElement.getAttribute('data-theme')).toBe('light')
  expect(window.localStorage.getItem(THEME_KEY)).toBeNull()
})
