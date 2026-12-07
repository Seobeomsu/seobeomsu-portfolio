#!/usr/bin/env node
/**
 * 빌드 결과(out/) 용량 예산 점검. `npm run build` 뒤에 `npm run check:budget`.
 *
 * 1. 홈 JS 합계: out/index.html 이 부르는 /_next/static/**.js 를 모두 모아(<script src>, preload, 인라인 RSC 데이터 속 청크 경로) 더한다.
 * 2. 이미지: out/ 안의 이미지 파일은 하나도 300KB를 넘으면 안 된다.
 * 3. 정적 HTML: out/ 안의 .html 파일 하나하나가 예산 이하.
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
 */
const MEASURED = {
  homeJs: 811_515, // 792.5 KB (gzip 242 KB), 청크 8개 — fix/3d-quality
  html: 71_193, // out/en/index.html 69.5 KB — release/candidate
}
const HEADROOM = 1.15
const BUDGET = {
  homeJs: Math.round(MEASURED.homeJs * HEADROOM),
  html: Math.round(MEASURED.html * HEADROOM),
  image: 300 * KB,
}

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

  // 2. 이미지 · 3. HTML
  const files = walk(OUT)
  const images = files.filter((f) => IMAGE_EXT.has(path.extname(f).toLowerCase()))
  const bigImages = images.filter((f) => fs.statSync(f).size > BUDGET.image)
  console.log(`\n이미지 ${images.length}개, 가장 큰 것 ${fmt(Math.max(0, ...images.map((f) => fs.statSync(f).size)))} / 예산 ${fmt(BUDGET.image)} (파일당)`)
  for (const f of bigImages) failures.push(`이미지 ${path.relative(OUT, f)} ${fmt(fs.statSync(f).size)} > ${fmt(BUDGET.image)}`)

  const htmlFiles = files.filter((f) => f.endsWith('.html'))
  console.log(`\n정적 HTML (${htmlFiles.length}개) / 예산 ${fmt(BUDGET.html)} (파일당)`)
  for (const f of htmlFiles) {
    const buf = fs.readFileSync(f)
    console.log(`  ${fmt(buf.length).padStart(10)}  gz ${fmt(gzip(buf)).padStart(9)}  ${path.relative(OUT, f).replace(/\\/g, '/')}`)
    if (buf.length > BUDGET.html) failures.push(`HTML ${path.relative(OUT, f)} ${fmt(buf.length)} > 예산 ${fmt(BUDGET.html)}`)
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
