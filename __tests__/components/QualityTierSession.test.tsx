/**
 * 같은 세션에서 화질 단계가 off까지 내려갔으면(소프트웨어 렌더러·계속 느림), 새로 고침해도 3D를 시도하지 않는다.
 * (모듈 상태가 처음인 새 페이지를 흉내 내려고 파일을 따로 둔다)
 */
import { render, screen } from '@testing-library/react'

jest.mock('../../lib/htmlInCanvas', () => {
  const actual = jest.requireActual('../../lib/htmlInCanvas')
  return { ...actual, supportsHtmlInCanvas: () => true }
})

import Projects from '@/components/sections/Projects'
import { projects } from '@/data/projects'

beforeAll(() => {
  window.sessionStorage.setItem('seobeomsu-portfolio:quality-tier', 'off')
  class IO {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return []
    }
  }
  Object.assign(globalThis, { IntersectionObserver: IO })
  window.matchMedia = ((q: string) => ({
    matches: !q.includes('reduce'),
    media: q,
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof window.matchMedia
})

it('세션 단계가 off면 처음부터 2D, 3D 전환 단추도 없다', async () => {
  const getContext = jest.spyOn(HTMLCanvasElement.prototype, 'getContext')
  const { container } = render(<Projects />)
  await new Promise((r) => setTimeout(r, 50))
  expect(container.querySelector('canvas')).toBeNull()
  expect(getContext).not.toHaveBeenCalled()
  expect(screen.queryByRole('button', { name: '3D 회랑' })).toBeNull()
  projects.forEach((p) => expect(screen.getByText(p.title)).toBeInTheDocument())
})
