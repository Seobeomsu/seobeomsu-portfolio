// HTML-in-Canvas (Chrome 157+) 타입 보강.
// 출처: developer.chrome.com/blog/html-in-canvas, developer.chrome.com/docs/web-platform/html-in-canvas/*
// 지원하지 않는 브라우저가 있으므로 메서드는 전부 선택(optional)으로 두고, 쓰기 전에 기능 감지한다.
import 'react'

declare global {
  interface ElementImageSize {
    width: number
    height: number
  }

  interface UpdateElementGeometryOptions {
    /** 요소의 border box(CSS 변환 적용 전, CSS px)를 캔버스 위 그려진 위치로 옮기는 행렬 */
    canvasTransform?: DOMMatrix
    canvasClip?: DOMRect
    preserveHitTestOrder?: boolean
  }

  interface CanvasPaintEvent extends Event {
    readonly changedElements: ReadonlyArray<Element>
  }

  interface HTMLCanvasElement {
    /** "fallback"(기본) | "drawable" */
    content?: string
    requestPaint?(): void
    getElementImageDefaultSize?(element: Element): ElementImageSize
    updateElementGeometry?(element: Element, options?: UpdateElementGeometryOptions): void
    clearElementGeometry?(element: Element): void
  }

  interface WebGL2RenderingContext {
    texElementSubImage2D?(
      target: GLenum,
      level: GLint,
      xoffset: GLint,
      yoffset: GLint,
      element: Element,
    ): void
  }
}

/* eslint-disable @typescript-eslint/no-unused-vars -- 타입 매개변수 이름은 React 원래 선언과 같아야 합쳐진다 */
declare module 'react' {
  interface CanvasHTMLAttributes<T> {
    content?: string
  }
  interface HTMLAttributes<T> {
    drawable?: string
  }
}
