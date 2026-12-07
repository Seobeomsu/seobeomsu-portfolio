/**
 * ?proto=space 가 없으면 HTML-in-Canvas를 지원하는 브라우저에서도 지금 사이트 그대로(2D 히어로·2D 타임라인).
 */
import { render, screen } from '@testing-library/react'

jest.mock('../../lib/htmlInCanvas', () => {
  const actual = jest.requireActual('../../lib/htmlInCanvas')
  return { ...actual, supportsHtmlInCanvas: () => true }
})
jest.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams() }))
jest.mock('@vercel/analytics', () => ({ track: jest.fn() }))

import Hero from '@/components/sections/Hero'
import Experience from '@/components/sections/Experience'

beforeAll(() => {
  window.matchMedia = ((q: string) => ({
    matches: !q.includes('reduce'),
    media: q,
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof window.matchMedia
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

it('플래그가 없으면 캔버스를 만들지 않는다', () => {
  const { container } = render(
    <>
      <Hero />
      <Experience />
    </>,
  )
  expect(container.querySelector('canvas')).toBeNull()
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('구조로')
  expect(container.querySelector('#hero')).toHaveClass('min-h-screen')
})
