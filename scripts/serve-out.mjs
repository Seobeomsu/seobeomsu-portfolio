#!/usr/bin/env node
/**
 * out/ 을 GitHub Pages와 같은 하위 경로(/seobeomsu-portfolio/)로 내보내는 아주 작은 정적 서버.
 * 페이지 단위 점검(Playwright)에서만 쓴다. 의존성 없음.
 *
 *   node scripts/serve-out.mjs [port]   (기본 4173, PORT 환경변수도 됨)
 */
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'

const BASE = '/seobeomsu-portfolio'
const ROOT = path.resolve(process.cwd(), 'out')
const PORT = Number(process.argv[2] ?? process.env.PORT ?? 4173)

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.pdf': 'application/pdf',
}

if (!fs.existsSync(path.join(ROOT, 'index.html'))) {
  console.error('out/index.html 이 없습니다. 먼저 `npm run build`.')
  process.exit(1)
}

function resolveFile(urlPath) {
  let rel = decodeURIComponent(urlPath)
  if (!rel.startsWith(BASE + '/') && rel !== BASE) return null
  rel = rel.slice(BASE.length) || '/'
  const file = path.join(ROOT, path.normalize(rel))
  if (!file.startsWith(ROOT)) return null // ../ 막기
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
    const index = path.join(file, 'index.html')
    return fs.existsSync(index) ? index : null
  }
  return fs.existsSync(file) ? file : null
}

const server = http.createServer((req, res) => {
  const { pathname } = new URL(req.url ?? '/', 'http://localhost')
  if (pathname === '/' || pathname === BASE) {
    res.writeHead(302, { location: `${BASE}/` })
    return res.end()
  }
  const file = resolveFile(pathname)
  if (!file) {
    const notFound = path.join(ROOT, '404.html')
    res.writeHead(404, { 'content-type': TYPES['.html'] })
    return res.end(fs.existsSync(notFound) ? fs.readFileSync(notFound) : 'Not found')
  }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream' })
  fs.createReadStream(file).pipe(res)
})

server.listen(PORT, '127.0.0.1', () => {
  console.log(`serving out/ at http://127.0.0.1:${PORT}${BASE}/`)
})
