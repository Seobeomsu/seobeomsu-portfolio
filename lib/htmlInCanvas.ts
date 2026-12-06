/**
 * HTML-in-Canvas + WebGL2 경로를 쓸 수 있는지 감지한다.
 * 공식 문서의 감지(canvas.content === 'drawable')에 더해, 실제로 쓰는 메서드가 모두 있는지 확인한다.
 * 하나라도 없으면 false → 기존 2D 화면을 그대로 쓴다.
 */
export function supportsHtmlInCanvas(): boolean {
  if (typeof document === 'undefined') return false
  try {
    const canvas = document.createElement('canvas')
    canvas.setAttribute('content', 'drawable')
    if (canvas.content !== 'drawable') return false
    if (
      typeof canvas.requestPaint !== 'function' ||
      typeof canvas.getElementImageDefaultSize !== 'function' ||
      typeof canvas.updateElementGeometry !== 'function' ||
      typeof canvas.clearElementGeometry !== 'function'
    ) {
      return false
    }
    if (typeof WebGL2RenderingContext === 'undefined') return false
    return typeof WebGL2RenderingContext.prototype.texElementSubImage2D === 'function'
  } catch {
    return false
  }
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

const VIEW_KEY = 'seobeomsu-portfolio:projects-view'

export function readViewPreference(): '2d' | '3d' | null {
  try {
    const v = window.localStorage.getItem(VIEW_KEY)
    return v === '2d' || v === '3d' ? v : null
  } catch {
    return null
  }
}

export function writeViewPreference(v: '2d' | '3d') {
  try {
    window.localStorage.setItem(VIEW_KEY, v)
  } catch {
    /* 저장 못 해도 화면에는 영향 없음 */
  }
}
