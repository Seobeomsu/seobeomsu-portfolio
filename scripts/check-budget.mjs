#!/usr/bin/env node
/**
 * 빌드 결과(out/) 용량 예산 점검. `npm run build` 뒤에 `npm run check:budget`.
 *
 * 1. 홈 JS 합계: out/index.html 이 부르는 /_next/static/**.js 를 모두 모아(<script src>, preload, 인라인 RSC 데이터 속 청크 경로) 더한다.
 *    (nomodule 폴리필 포함 — 예전부터 재던 값과 같은 기준)
 * 2. 첫 로드(initial JS): 위에서 nomodule 폴리필을 뺀 것 = 요즘 브라우저가 첫 화면·하이드레이션 때 받는 JS.
 *    React.lazy로 나눈 3D 코드(회랑·시안 B 공간)는 HTML에 이름이 없으므로 여기 들지 않는다.
 *    3D 그리기 코드(WebGL2 셰이더 '#version 300 es'가 든 청크)가 첫 로드에 섞여 있으면 실패로 본다.
 *    함께 첫 화면 전에 받는 것(HTML·CSS·미리 받는 글꼴)도 표로 찍는다.
 * 3. 이미지: out/ 안의 이미지 파일은 하나도 300KB를 넘으면 안 된다.
 * 4. 정적 HTML: out/ 안의 .html 파일 하나하나가 예산 이하.
 *
 * 예산은 측정값 + 15%로 잡았다(아래 MEASURED). 기능을 넣어 정당하게 커졌다면 다시 재서 함께 고친다:
 *   npm run build && npm run check:budget   → 출력의 현재 값으로 MEASURED를 바꾼다.
 */
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'

const OUT = path.resolve(process.cwd(), 'out')
const BASE = '/seobeomsu-portfolio'
const KB = 1024

/**
 * 측정값 (바이트, 압축 전, Next 16.2.3 Turbopack 빌드)
 * - homeJs: 2026-12-07 fix/3d-quality 기준. release/candidate(모든 기능 합본)에서 885.4 KB로 예산 안이라 그대로 둔다.
 * - html: 2026-12-07 release/candidate 기준으로 다시 잼(60.3 KB → 69.5 KB, out/en/index.html이 가장 큼).
 *   늘어난 이유: 언어별 SEO 메타(canonical·hreflang·OG·twitter)·JSON-LD, 언어 전환, /resume/·상세 링크,
 *   갱신된 프로젝트 문안(8개)이 정적 HTML과 그 안의 RSC 데이터에 함께 들어감. 3D 시안 코드는 JS 청크라 HTML과 무관.
 * - initialJs: 2026-12-08 feat/perf-tiers-theme, 3D 코드를 동적 import로 나눈 뒤(components/lazyComponent).
 *   첫 로드 (out/index.html, 요즘 브라우저)       나누기 전 release/candidate 1662983 → 나눈 뒤
 *     JS (nomodule 빼고)                          775.8 KB (gz 236.6) 10개   → 746.4 KB (gz 227.5) 12개
 *     HTML                                        68.0 KB (gz 12.9)          → 69.5 KB (gz 13.0)  RSC 데이터의 청크 목록이 길어짐
 *     CSS 3개                                     280.5 KB (gz 84.4)         → 280.8 KB (gz 84.5) 밝은 테마 토큰
 *     글꼴 미리받기 4개(woff2)                     39.4 KB                    → 39.4 KB
 *     나중에 받는 3D 청크                          0개(첫 로드에 섞임)          → 3개 62.0 KB (gz 25.9), 기본(gallery)은 회랑 1개 ~20 KB만
 */
const MEASURED = {
  homeJs: 811_515, // 792.5 KB (gzip 242 KB), 청크 8개 — fix/3d-quality
  html: 71_193, // out/en/index.html 69.5 KB — release/candidate
  initialJs: 764_288, // 746.4 KB (gzip 227.5 KB), 청크 12개 — feat/perf-tiers-theme
  // 미리보기 빌드(NEXT_PUBLIC_SHOW_DRAFTS=1)의 상세 페이지만: 초안 본문('한눈에'·TODO 표시, feat/detail-polish)이
  // HTML과 RSC 데이터에 두 번 들어가 72~99 KB. 배포 빌드에서는 빠져 ~20 KB이고 미리보기는 배포되지 않으므로 html 예산과 따로 본다.
  previewDetailHtml: 101_419, // out/projects/byeoldori/index.html 99.0 KB — release/candidate-2 미리보기 빌드
}
const HEADROOM = 1.15
const BUDGET = {
  homeJs: Math.round(MEASURED.homeJs * HEADROOM),
  html: Math.round(MEASURED.html * HEADROOM),
  initialJs: Math.round(MEASURED.initialJs * HEADROOM),
  previewDetailHtml: Math.round(MEASURED.previewDetailHtml * HEADROOM),
  image: 300 * KB,
}

/** 3D 그리기 코드(셰이더 소스)에만 있는 글자 — 기능 감지(lib/htmlInCanvas)는 첫 로드에 있어도 되므로 texElementSubImage2D 이름은 쓰지 않는다 */
const THREE_D_MARKER = '#version 300 es'

const IMAGE_EXT = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.avif', '.svg', '.ico', '.bmp'])

const fmt = (n) => `${(n / KB).toFixed(1)} KB`
const gzip = (buf) => zlib.gzipSync(buf, { level: 9 }).length

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name)
    return e.isDirectory() ? walk(p) : [p]
  })
}

/** HTML 안에서 이 페이지가 쓰는 JS 청크 경로를 모은다 (basePath 유무, JSON 이스케이프 모두) */
function referencedChunks(html) {
  const found = new Set()
  const re = /(?:\\?\/seobeomsu-portfolio)?\\?\/?_next\\?\/static\\?\/[A-Za-z0-9_\-./\\~%]+?\.js/g
  for (const m of html.matchAll(re)) {
    let p = m[0].replace(/\\\//g, '/').replace(/\\/g, '')
    if (p.startsWith(BASE)) p = p.slice(BASE.length)
    p = p.replace(/^\/?/, '/')
    found.add(decodeURIComponent(p))
  }
  return [...found].sort()
}

/** <script src=... nomodule> 로만 불리는 청크 (요즘 브라우저는 받지 않는다) */
function noModuleChunks(html) {
  const found = new Set()
  for (const m of html.matchAll(/<script\b[^>]*>/gi)) {
    const tag = m[0]
    if (!/\bnomodule\b/i.test(tag)) continue
    for (const c of referencedChunks(tag)) found.add(c)
  }
  return found
}

/** <link ...> 태그에서 rel·as가 맞는 href (basePath 뗀 경로) */
function linkedAssets(html, test) {
  const out = []
  for (const m of html.matchAll(/<link\b[^>]*>/gi)) {
    const tag = m[0]
    const attr = (name) => tag.match(new RegExp(`\\s${name}="([^"]*)"`, 'i'))?.[1] ?? ''
    if (!test(attr)) continue
    let href = attr('href')
    if (href.startsWith(BASE)) href = href.slice(BASE.length)
    out.push(decodeURIComponent(href.split('?')[0]))
  }
  return [...new Set(out)]
}

function sizeOf(rel) {
  const file = path.join(OUT, rel)
  if (!fs.existsSync(file)) return null
  const buf = fs.readFileSync(file)
  return { raw: buf.length, gz: gzip(buf), buf }
}

function main() {
  const indexHtml = path.join(OUT, 'index.html')
  if (!fs.existsSync(indexHtml)) {
    console.error('out/index.html 이 없습니다. 먼저 `npm run build`.')
    process.exit(1)
  }
  const failures = []

  // 1. 홈 JS
  const html = fs.readFileSync(indexHtml, 'utf8')
  const chunks = referencedChunks(html)
  let jsRaw = 0
  let jsGz = 0
  const missing = []
  const rows = []
  for (const c of chunks) {
    const file = path.join(OUT, c)
    if (!fs.existsSync(file)) {
      missing.push(c)
      continue
    }
    const buf = fs.readFileSync(file)
    jsRaw += buf.length
    const gz = gzip(buf)
    jsGz += gz
    rows.push([c, buf.length, gz])
  }
  if (chunks.length === 0) failures.push('홈 HTML에서 JS 청크를 하나도 찾지 못했다 (점검 스크립트가 빌드 형식과 안 맞음)')
  if (missing.length) failures.push(`HTML이 부르는데 out/에 없는 JS: ${missing.join(', ')}`)

  console.log(`\n홈 JS (${rows.length}개 청크)`)
  for (const [c, raw, gz] of rows.sort((a, b) => b[1] - a[1])) {
    console.log(`  ${fmt(raw).padStart(10)}  gz ${fmt(gz).padStart(9)}  ${c}`)
  }
  console.log(`  합계 ${fmt(jsRaw)} (gzip ${fmt(jsGz)}) / 예산 ${fmt(BUDGET.homeJs)}`)
  if (jsRaw > BUDGET.homeJs) failures.push(`홈 JS ${fmt(jsRaw)} > 예산 ${fmt(BUDGET.homeJs)}`)

  // 2. 첫 로드
  const noModule = noModuleChunks(html)
  const initial = chunks.filter((c) => !noModule.has(c))
  let initRaw = 0
  let initGz = 0
  const threeDInInitial = []
  for (const c of initial) {
    const s = sizeOf(c)
    if (!s) continue
    initRaw += s.raw
    initGz += s.gz
    if (s.buf.includes(THREE_D_MARKER)) threeDInInitial.push(c)
  }
  const css = linkedAssets(html, (a) => a('rel') === 'stylesheet')
  const fonts = linkedAssets(html, (a) => a('rel') === 'preload' && a('as') === 'font')
  const sum = (list) =>
    list.reduce(
      (acc, rel) => {
        const s = sizeOf(rel)
        if (s) {
          acc.raw += s.raw
          acc.gz += s.gz
        }
        return acc
      },
      { raw: 0, gz: 0 },
    )
  const cssSum = sum(css)
  const fontSum = sum(fonts) // woff2는 이미 압축돼 있어 gzip 값은 참고만
  const htmlBuf = fs.readFileSync(indexHtml)
  const chunkDir = path.join(OUT, '_next/static/chunks')
  const lazy3d = fs.existsSync(chunkDir)
    ? fs
        .readdirSync(chunkDir)
        .filter((f) => f.endsWith('.js'))
        .map((f) => `/_next/static/chunks/${f}`)
        .filter((c) => !chunks.includes(c) && sizeOf(c).buf.includes(THREE_D_MARKER))
    : []
  const lazySum = sum(lazy3d)

  console.log('\n첫 로드 (out/index.html, 첫 화면 전에 받는 것)')
  console.log(`  HTML            ${fmt(htmlBuf.length).padStart(10)}  gz ${fmt(gzip(htmlBuf)).padStart(9)}`)
  console.log(`  CSS ${String(css.length).padStart(2)}개         ${fmt(cssSum.raw).padStart(10)}  gz ${fmt(cssSum.gz).padStart(9)}`)
  console.log(`  글꼴 미리받기 ${String(fonts.length).padStart(2)}개 ${fmt(fontSum.raw).padStart(10)}  (woff2)`)
  console.log(`  JS ${String(initial.length).padStart(2)}개 (initial) ${fmt(initRaw).padStart(10)}  gz ${fmt(initGz).padStart(9)}  / 예산 ${fmt(BUDGET.initialJs)}  (${initRaw} B)`)
  console.log(`  (nomodule 폴리필 ${noModule.size}개는 요즘 브라우저가 받지 않아 뺐다)`)
  console.log(`  나중에 받는 3D 청크 ${lazy3d.length}개 ${fmt(lazySum.raw)} (gzip ${fmt(lazySum.gz)}) — 3D를 켤 때만`)
  if (initRaw > BUDGET.initialJs) failures.push(`첫 로드 JS ${fmt(initRaw)} > 예산 ${fmt(BUDGET.initialJs)}`)
  if (threeDInInitial.length) failures.push(`3D 코드가 첫 로드 JS에 들어 있다 (React.lazy로 나눠야 함): ${threeDInInitial.join(', ')}`)

  // 3. 이미지 · 4. HTML
  const files = walk(OUT)
  const images = files.filter((f) => IMAGE_EXT.has(path.extname(f).toLowerCase()))
  const bigImages = images.filter((f) => fs.statSync(f).size > BUDGET.image)
  console.log(`\n이미지 ${images.length}개, 가장 큰 것 ${fmt(Math.max(0, ...images.map((f) => fs.statSync(f).size)))} / 예산 ${fmt(BUDGET.image)} (파일당)`)
  for (const f of bigImages) failures.push(`이미지 ${path.relative(OUT, f)} ${fmt(fs.statSync(f).size)} > ${fmt(BUDGET.image)}`)

  const htmlFiles = files.filter((f) => f.endsWith('.html'))
  console.log(`\n정적 HTML (${htmlFiles.length}개) / 예산 ${fmt(BUDGET.html)} (파일당)`)
  const preview = process.env.NEXT_PUBLIC_SHOW_DRAFTS === '1'
  if (preview) console.log(`  (미리보기 빌드: 상세 페이지 projects/*/index.html 은 예산 ${fmt(BUDGET.previewDetailHtml)})`)
  for (const f of htmlFiles) {
    const buf = fs.readFileSync(f)
    const rel = path.relative(OUT, f).replace(/\\/g, '/')
    const limit = preview && /^projects\/[^/]+\/index\.html$/.test(rel) ? BUDGET.previewDetailHtml : BUDGET.html
    console.log(`  ${fmt(buf.length).padStart(10)}  gz ${fmt(gzip(buf)).padStart(9)}  ${rel}`)
    if (buf.length > limit) failures.push(`HTML ${rel} ${fmt(buf.length)} > 예산 ${fmt(limit)}`)
  }

  if (failures.length) {
    console.error(`\n예산 초과 ${failures.length}건:`)
    for (const f of failures) console.error(`  ✗ ${f}`)
    console.error('\n정당한 증가라면 scripts/check-budget.mjs 의 MEASURED를 새 측정값으로 바꾼다.')
    process.exit(1)
  }
  console.log('\n✓ 용량 예산 통과')
}

main()
