import { __resetHashAnchorForTests, initHashAnchor, reanchorOnce } from '@/lib/hashAnchorClient'

// jsdom에는 레이아웃이 없어 해시 요소 위치·페이지 높이·스크롤을 흉내 낸다
let targetTop = 0
let scrollY = 0
const scrollTo = jest.fn((opts: ScrollToOptions) => {
  targetTop -= (opts.top ?? 0) - scrollY
  scrollY = opts.top ?? 0
})

function setup(hash: string, id = 'projects') {
  document.body.innerHTML = `<section id="${id}"></section>`
  const el = document.getElementById(id)!
  el.getBoundingClientRect = () => ({ top: targetTop }) as DOMRect
  window.history.replaceState(null, '', `/${hash}`)
}

beforeEach(() => {
  __resetHashAnchorForTests()
  targetTop = 0
  scrollY = 2000
  scrollTo.mockClear()
  Object.defineProperty(window, 'scrollY', { configurable: true, get: () => scrollY })
  Object.defineProperty(window, 'scrollTo', { configurable: true, value: scrollTo })
  Object.defineProperty(document.documentElement, 'scrollHeight', { configurable: true, value: 8000 })
})

it('#projects로 열고 3D가 들어와 밀리면 즉시(부드럽지 않게) 한 번 다시 맞춘다', () => {
  setup('#projects')
  initHashAnchor() // 하이드레이션: 해시 자리에 있음
  targetTop = 380 // 2D → 3D 교체로 밀림
  expect(reanchorOnce('projects-3d')).toBe(true)
  expect(scrollTo).toHaveBeenCalledWith({ top: 2380, behavior: 'instant' })
  // 같은 이름은 한 번만
  targetTop = 50
  expect(reanchorOnce('projects-3d')).toBe(false)
  // 다른 교체(시안 B 히어로)는 따로 한 번
  expect(reanchorOnce('hero-space')).toBe(true)
  expect(scrollTo).toHaveBeenCalledTimes(2)
})

it.each(['wheel', 'touchstart', 'keydown', 'pointerdown', 'mousedown'])(
  '사용자 입력(%s)이 있었으면 다시 맞추지 않는다',
  (type) => {
    setup('#experience', 'experience')
    initHashAnchor()
    window.dispatchEvent(new Event(type))
    targetTop = -500
    expect(reanchorOnce('projects-3d')).toBe(false)
    expect(scrollTo).not.toHaveBeenCalled()
  },
)

it('해시 이동(내비 링크)이 있었으면 다시 맞추지 않는다', () => {
  setup('#contact', 'contact')
  initHashAnchor()
  window.dispatchEvent(new HashChangeEvent('hashchange'))
  targetTop = 300
  expect(reanchorOnce('projects-3d')).toBe(false)
})

it('해시가 없거나 요소가 없으면 아무것도 하지 않는다', () => {
  setup('')
  initHashAnchor()
  targetTop = 300
  expect(reanchorOnce('projects-3d')).toBe(false)

  __resetHashAnchorForTests()
  setup('#nowhere')
  initHashAnchor()
  expect(reanchorOnce('projects-3d')).toBe(false)
  expect(scrollTo).not.toHaveBeenCalled()
})

it('이미 자리에 있으면 스크롤하지 않는다', () => {
  setup('#projects')
  initHashAnchor()
  targetTop = 1
  expect(reanchorOnce('projects-3d')).toBe(false)
  expect(scrollTo).not.toHaveBeenCalled()
})
