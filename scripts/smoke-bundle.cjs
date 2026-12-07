/**
 * 배포 빌드(out/)를 jsdom에서 열어 3D 시안이 JS 쪽에서 멈추지 않는지(무한 루프·끝나지 않는 rAF·paint 폭주) 본다.
 * 브라우저 없이 쓰는 점검 도구다. HTML-in-Canvas·WebGL2는 가짜로 흉내 내고, IntersectionObserver는
 * 시간에 따라 '스크롤 위치'(보이는 섹션)를 바꾼다.
 *
 *   node scripts/smoke-bundle.cjs "?proto=both"        (먼저 NEXT_PUBLIC_ALLOW_PROTO=1 npm run build)
 *   SMOKE_PAGE=en/ node scripts/smoke-bundle.cjs ""    영어판(out/en/index.html), 주소 없이 = 빌드 모드(NEXT_PUBLIC_3D_MODE) 그대로
 *
 * ?proto= 는 미리보기 빌드(NEXT_PUBLIC_ALLOW_PROTO=1 또는 NEXT_PUBLIC_SHOW_DRAFTS=1)에서만 듣는다.
 * 배포 빌드를 볼 때는 NEXT_PUBLIC_3D_MODE=both npm run build 뒤 주소 없이("") 돌린다.
 *
 * 끝나면 단계마다 rAF·requestPaint·paint·컨텍스트 만들기/놓기/되살리기 횟수를 찍고,
 * 멈춰 있어야 할 때(조용한 구간) 프레임이 계속 돌면 실패(exit 1). 동기 무한 루프면 이 스크립트가 끝나지 않으므로
 * 바깥에서 시간 제한(timeout)을 걸어 돌린다.
 */
const fs = require('node:fs')
const path = require('node:path')
const { JSDOM, ResourceLoader, VirtualConsole } = require('jsdom')

const OUT = path.join(__dirname, '..', 'out')
const BASE = '/seobeomsu-portfolio'
const search = process.argv[2] ?? '?proto=both'
// 열 페이지: '' = 한국어 홈(out/index.html), 'en/' = 영어 홈(out/en/index.html)
const PAGE = (process.env.SMOKE_PAGE ?? '').replace(/^\/+/, '').replace(/([^/])$/, '$1/')
const PHASE_MS = Number(process.env.PHASE_MS ?? 3000)

// 스크롤 단계: 보이는 섹션과 '가까운'(한 화면 안) 섹션
const PHASES = [
  { name: 'top (hero)', visible: ['hero'], near: ['hero', 'about'] },
  { name: 'projects', visible: ['projects'], near: ['skills', 'projects', 'experience'] },
  { name: 'experience', visible: ['experience'], near: ['projects', 'experience', 'contact'] },
  { name: 'back to top', visible: ['hero'], near: ['hero', 'about'] },
]

class OutLoader extends ResourceLoader {
  fetch(url, options) {
    const u = new URL(url)
    if (!u.pathname.startsWith(BASE)) return null
    const file = path.join(OUT, decodeURIComponent(u.pathname.slice(BASE.length)))
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return null
    if (!/\.(js|css)$/.test(file)) return null
    return Promise.resolve(fs.readFileSync(file))
  }
}

const counts = {}
const bump = (k, n = 1) => (counts[k] = (counts[k] ?? 0) + n)
let phase = 0
const events = []
const secOf = (el) => (el.closest && el.closest('section') ? el.closest('section').id : '?')

const html = fs.readFileSync(path.join(OUT, PAGE, 'index.html'), 'utf8')
const vc = new VirtualConsole()
const logs = []
vc.on('log', (...a) => logs.push(['log', a.join(' ')]))
vc.on('info', (...a) => logs.push(['info', a.join(' ')]))
vc.on('warn', (...a) => logs.push(['warn', a.join(' ')]))
vc.on('error', (...a) => logs.push(['error', a.join(' ').slice(0, 300)]))
vc.on('jsdomError', (e) => logs.push(['jsdomError', String(e && e.message).slice(0, 300)]))

const dom = new JSDOM(html, {
  url: `http://localhost${BASE}/${PAGE}${search}`,
  runScripts: 'dangerously',
  resources: new OutLoader(),
  pretendToBeVisual: true,
  virtualConsole: vc,
  beforeParse(window) {
    // jsdom에 없는 웹 API는 Node 것을 빌려 준다 (Next 런타임이 씀)
    for (const k of ['TextEncoder', 'TextDecoder', 'ReadableStream', 'WritableStream', 'TransformStream', 'structuredClone', 'AbortController', 'queueMicrotask', 'MessageChannel', 'BroadcastChannel']) {
      if (!(k in window) && k in globalThis) window[k] = globalThis[k]
    }
    window.fetch = () => Promise.reject(new Error('no network in smoke test'))
    // turbopack 런타임은 청크를 비동기로 평가하는데 jsdom에서는 그때 currentScript가 null → 자산 경로용 가짜 스크립트
    const fakeScript = window.document.createElement('script')
    fakeScript.src = `http://localhost${BASE}/_next/static/chunks/x.js`
    const desc = Object.getOwnPropertyDescriptor(window.Document.prototype, 'currentScript')
    Object.defineProperty(window.document, 'currentScript', {
      configurable: true,
      get() {
        return desc.get.call(this) || fakeScript
      },
    })
    window.matchMedia = (q) => ({
      matches: q.includes('reduce') ? false : true,
      media: q,
      addEventListener() {},
      removeEventListener() {},
      addListener() {},
      removeListener() {},
    })
    // rAF 횟수
    const raf = window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (cb) => {
      bump('raf')
      return raf(cb)
    }
    window.DOMMatrix = class {
      static fromFloat32Array(a) {
        return { a }
      }
    }
    window.scrollTo = () => {}

    // IntersectionObserver: 단계에 따라 보임/가까움, 바뀔 때만 알린다
    const ios = new Set()
    class IO {
      constructor(cb, opts) {
        this.cb = cb
        this.near = !!(opts && opts.rootMargin && opts.rootMargin !== '0px')
        this.targets = new Map()
        ios.add(this)
      }
      observe(el) {
        this.targets.set(el, undefined)
        window.setTimeout(() => this.check(), 0)
      }
      unobserve(el) {
        this.targets.delete(el)
      }
      disconnect() {
        this.targets.clear()
        ios.delete(this)
      }
      takeRecords() {
        return []
      }
      check() {
        const p = PHASES[phase]
        const list = []
        for (const [el, prev] of this.targets) {
          const sec = el.closest && el.closest('section')
          const id = sec ? sec.id : ''
          const v = (this.near ? p.near : p.visible).includes(id)
          if (v !== prev) {
            this.targets.set(el, v)
            list.push({ isIntersecting: v, target: el })
          }
        }
        if (list.length) {
          bump('io-callback')
          this.cb(list, this)
        }
      }
    }
    window.IntersectionObserver = IO
    window.__ioCheckAll = () => ios.forEach((o) => o.check())

    class RO {
      constructor(cb) {
        this.cb = cb
      }
      observe(el) {
        window.setTimeout(() => {
          bump('ro-callback')
          this.cb([{ target: el, contentRect: { width: 1280, height: el.tagName === 'CANVAS' ? 800 : 300 } }], this)
        }, 0)
      }
      unobserve() {}
      disconnect() {}
    }
    window.ResizeObserver = RO

    // HTML-in-Canvas
    const C = window.HTMLCanvasElement.prototype
    Object.defineProperty(C, 'content', {
      configurable: true,
      get() {
        return this.getAttribute('content')
      },
    })
    C.requestPaint = function () {
      bump('requestPaint')
      if (this.__paintQueued) return
      this.__paintQueued = true
      raf(() => {
        this.__paintQueued = false
        const ev = new window.Event('paint')
        ev.changedElements = Array.from(this.children)
        bump('paint')
        this.dispatchEvent(ev)
      })
    }
    C.getElementImageDefaultSize = () => ({ width: 340, height: 430 })
    C.updateElementGeometry = () => bump('updateElementGeometry')
    C.clearElementGeometry = () => bump('clearElementGeometry')

    class WebGL2RenderingContext {}
    WebGL2RenderingContext.prototype.texElementSubImage2D = () => {}
    window.WebGL2RenderingContext = WebGL2RenderingContext

    C.getContext = function (kind) {
      if (kind !== 'webgl2') return null
      if (this.__gl) return this.__gl
      bump('getContext'); events.push([Math.round(window.performance.now()), 'getContext', secOf(this)])
      const canvas = this
      let lost = false
      const ext = {
        loseContext() {
          bump('loseContext'); events.push([Math.round(window.performance.now()), 'loseContext', secOf(canvas)])
          lost = true
          canvas.dispatchEvent(new window.Event('webglcontextlost', { cancelable: true }))
        },
        restoreContext() {
          bump('restoreContext'); events.push([Math.round(window.performance.now()), 'restoreContext', secOf(canvas)])
          window.setTimeout(() => {
            lost = false
            canvas.dispatchEvent(new window.Event('webglcontextrestored'))
          }, 5)
        },
      }
      const gl = new Proxy(Object.create(WebGL2RenderingContext.prototype), {
        get(t, key) {
          if (key === 'then') return undefined
          if (key === 'texElementSubImage2D') {
            return () => bump('texUpload')
          }
          if (key === 'getExtension') return (n) => (n === 'WEBGL_lose_context' ? ext : null)
          if (key === 'isContextLost') return () => lost
          if (key === 'getParameter') return () => 16
          if (key === 'drawArrays') return () => bump('drawArrays')
          if (typeof key === 'string' && /^[A-Z_0-9]+$/.test(key)) return 1
          return () => ({})
        },
      })
      this.__gl = gl
      return gl
    }
  },
})

const { window } = dom
const snap = () => ({ ...counts })
const diff = (a, b) => Object.fromEntries(Object.keys(b).map((k) => [k, (b[k] ?? 0) - (a[k] ?? 0)]).filter(([, v]) => v))

let failed = false
const results = []
const problems = []

async function run() {
  await new Promise((r) => window.addEventListener('load', r))
  for (let i = 0; i < PHASES.length; i++) {
    phase = i
    window.__ioCheckAll()
    const a = snap()
    await new Promise((r) => setTimeout(r, PHASE_MS * 0.6))
    const busy = snap()
    // 나머지 40%: 아무것도 움직이지 않으므로 그리기는 멈춰 있어야 한다(rAF 거의 0)
    await new Promise((r) => setTimeout(r, PHASE_MS * 0.4))
    const b = snap()
    const quiet = diff(busy, b)
    const canvases = window.document.querySelectorAll('canvas[content="drawable"]').length
    results.push({ phase: PHASES[i].name, canvases, settle: diff(a, busy), quiet })
    if ((quiet.raf ?? 0) > 5 || (quiet.requestPaint ?? 0) > 5) problems.push(`${PHASES[i].name}: 멈춰야 할 때 프레임이 돈다`)
  }
  // 9da2ddc 멈춤의 유력 원인: 열자마자 drawable 캔버스 컨텍스트를 만들었다가 loseContext. 둘 다 없어야 한다.
  if (counts.loseContext || counts.restoreContext) problems.push('WEBGL_lose_context를 썼다')
  const atLoad = results[0]?.settle ?? {}
  if ((atLoad.getContext ?? 0) > 2) problems.push(`열 때 컨텍스트 ${atLoad.getContext}개`)
  if (logs.some(([k, m]) => k === 'warn' && /2D로/.test(m))) problems.push('3D가 2D로 물러났다(console.warn)')
  failed = problems.length > 0
  console.log(JSON.stringify({ page: PAGE || '/', search, results, totals: counts, events, problems }, null, 1))
  const interesting = logs.filter(([k, m]) => k !== 'log' || /gl|3d|space|proto/i.test(m))
  if (interesting.length) console.log('console:', JSON.stringify(interesting.slice(0, 30), null, 1))
  window.close()
  process.exit(failed ? 1 : 0)
}
run()
