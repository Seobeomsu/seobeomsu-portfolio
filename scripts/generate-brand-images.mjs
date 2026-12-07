/**
 * 공유 미리보기(OG) 이미지와 앱 아이콘을 만들어 app/ 에 저장한다. 결과 PNG/ICO는 커밋한다.
 *
 *   node scripts/generate-brand-images.mjs [굵은 한글 글꼴] [보통 한글 글꼴]
 *
 * 왜 빌드 때 만들지 않나:
 *   next/og(ImageResponse)의 기본 글꼴(Geist)에는 한글이 없다. 빌드 때 한글을 그리려면 글꼴 파일을
 *   저장소에 넣거나(수 MB) 빌드 중에 내려받아야 한다. 그래서 이 스크립트로 한 번 그려 PNG만 커밋하고,
 *   Next의 파일 규칙(app/opengraph-image.png 등)이 메타 태그(크기·형식·basePath 포함 주소)를 만든다.
 *
 * 글꼴: 인자로 준 파일 → 아래 후보 순서. 고정 굵기 .ttf/.otf여야 한다(satori는 가변 글꼴 fvar를 못 읽는다 —
 *   Windows의 NotoSansKR-VF.ttf는 그래서 쓸 수 없다). 글꼴 파일은 커밋하지 않고, 그린 그림만 커밋한다.
 * 의존성: next에 들어 있는 @vercel/og(satori + resvg)와 react만 쓴다. 새 패키지 없음.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import React from 'react'
// next/og 가 내부에서 불러오는 것과 같은 모듈 (next/og 는 Node ESM에서 확장자 없이 import가 안 된다)
import { ImageResponse } from 'next/dist/compiled/@vercel/og/index.node.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const appDir = path.join(root, 'app')

/** [굵게, 보통] 후보 */
const FONT_CANDIDATES = [
  [process.argv[2], process.argv[3] ?? process.argv[2]],
  ['C:/Windows/Fonts/malgunbd.ttf', 'C:/Windows/Fonts/malgun.ttf'],
  ['/usr/share/fonts/truetype/noto/NotoSansKR-Bold.ttf', '/usr/share/fonts/truetype/noto/NotoSansKR-Regular.ttf'],
  ['/Library/Fonts/NotoSansKR-Bold.otf', '/Library/Fonts/NotoSansKR-Regular.otf'],
].filter(([b, r]) => b && r && fs.existsSync(b) && fs.existsSync(r))

if (FONT_CANDIDATES.length === 0) {
  console.error('한글 글꼴을 찾지 못했습니다. 인자로 고정 굵기 .ttf/.otf 경로(굵게, 보통)를 넘겨 주세요.')
  process.exit(1)
}
const [boldPath, regularPath] = FONT_CANDIDATES[0]
const krBold = fs.readFileSync(boldPath)
const krRegular = fs.readFileSync(regularPath)
const monoFont = fs.readFileSync(path.join(root, 'node_modules/next/dist/compiled/@vercel/og/Geist-Regular.ttf'))
console.log('fonts:', boldPath, regularPath)

const C = {
  ink: '#080b11',
  ink2: '#0c1119',
  fg: '#e7edf3',
  fgDim: '#9fb0c0',
  muted: '#7a8a9b',
  signal: '#3ee0d0',
  amber: '#ffb64d',
}

const h = (type, style, ...children) => React.createElement(type, { style }, ...children)

const FONTS = [
  { name: 'KR', data: krRegular, weight: 400, style: 'normal' },
  { name: 'KR', data: krBold, weight: 700, style: 'normal' },
  { name: 'Mono', data: monoFont, weight: 400, style: 'normal' },
]

/** 설계도 격자: 가는 선(30px)과 굵은 선(150px)을 절대 위치 div로 그린다 */
function grid(width, height, minor, major) {
  const lines = []
  for (let x = 0; x <= width; x += minor) {
    const isMajor = x % major === 0
    lines.push(
      h('div', {
        position: 'absolute', left: x, top: 0, width: 1, height,
        background: isMajor ? 'rgba(62,224,208,0.16)' : 'rgba(62,224,208,0.07)',
      }),
    )
  }
  for (let y = 0; y <= height; y += minor) {
    const isMajor = y % major === 0
    lines.push(
      h('div', {
        position: 'absolute', left: 0, top: y, width, height: 1,
        background: isMajor ? 'rgba(62,224,208,0.16)' : 'rgba(62,224,208,0.07)',
      }),
    )
  }
  return lines
}

function corner(pos) {
  const s = { position: 'absolute', width: 22, height: 22, borderColor: C.signal, borderStyle: 'solid', borderWidth: 0 }
  const m = 36
  if (pos === 'tl') Object.assign(s, { left: m, top: m, borderTopWidth: 2, borderLeftWidth: 2 })
  if (pos === 'tr') Object.assign(s, { right: m, top: m, borderTopWidth: 2, borderRightWidth: 2 })
  if (pos === 'bl') Object.assign(s, { left: m, bottom: m, borderBottomWidth: 2, borderLeftWidth: 2 })
  if (pos === 'br') Object.assign(s, { right: m, bottom: m, borderBottomWidth: 2, borderRightWidth: 2 })
  return h('div', s)
}

function ogImage() {
  const W = 1200
  const H = 630
  return h(
    'div',
    { width: W, height: H, display: 'flex', position: 'relative', background: C.ink, fontFamily: 'KR', color: C.fg },
    ...grid(W, H, 30, 150),
    // 오른쪽 위 틸 광원, 왼쪽 아래 앰버 광원
    h('div', { position: 'absolute', left: 0, top: 0, width: W, height: H, display: 'flex',
      backgroundImage: 'radial-gradient(circle at 78% 30%, rgba(62,224,208,0.16), rgba(8,11,17,0) 45%)' }),
    h('div', { position: 'absolute', left: 0, top: 0, width: W, height: H, display: 'flex',
      backgroundImage: 'radial-gradient(circle at 12% 95%, rgba(255,182,77,0.10), rgba(8,11,17,0) 40%)' }),
    corner('tl'), corner('tr'), corner('bl'), corner('br'),
    // 본문
    h(
      'div',
      { position: 'absolute', left: 96, top: 84, right: 96, bottom: 84, display: 'flex', flexDirection: 'column' },
      h('div', { display: 'flex', justifyContent: 'space-between', fontFamily: 'Mono', fontSize: 20, color: C.muted,
        paddingBottom: 14, borderBottom: '1px solid rgba(62,224,208,0.22)' },
        h('div', { display: 'flex' }, 'SBS', h('span', { color: C.signal }, ':'), '~/portfolio'),
        h('div', { display: 'flex' }, 'seobeomsu.github.io'),
      ),
      h('div', { display: 'flex', marginTop: 52, fontFamily: 'Mono', fontSize: 22, letterSpacing: 4, color: C.amber }, '// BACKEND DEVELOPER'),
      h('div', { display: 'flex', marginTop: 14, fontSize: 112, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 },
        '서범수', h('span', { color: C.signal, fontWeight: 400 }, '_')),
      h('div', { display: 'flex', marginTop: 22, fontSize: 38, color: C.fgDim },
        '백엔드 개발자', h('span', { color: C.signal, margin: '0 16px' }, '·'), 'Java',
        h('span', { color: C.signal, margin: '0 16px' }, '·'), 'Spring Boot'),
      h('div', { display: 'flex', alignItems: 'center', marginTop: 'auto' },
        h('div', { display: 'flex', width: 6, height: 44, background: C.amber, marginRight: 22 }),
        // '구조로' 뒤는 줄바꿈 없는 공백(U+00A0) — 보통 공백은 satori가 요소 끝에서 지운다
        h('div', { display: 'flex', fontSize: 40, fontWeight: 700, color: C.fg },
          '문제를 정의하고 구조로 ', h('span', { color: C.amber }, '해결'), '합니다'),
      ),
    ),
  )
}

/** 아이콘: 잉크 바탕 + 'S' + 틸 밑줄 + 앰버 점. apple-icon은 iOS가 모서리를 깎으므로 square=true */
function iconImage(size, square = false) {
  const pad = Math.round(size * 0.14)
  return h(
    'div',
    { width: size, height: size, display: 'flex', position: 'relative', background: C.ink, borderRadius: square ? 0 : Math.round(size * 0.18),
      fontFamily: 'KR', color: C.fg, alignItems: 'center', justifyContent: 'center' },
    size >= 64 ? h('div', { position: 'absolute', left: pad / 2, top: pad / 2, right: pad / 2, bottom: pad / 2, display: 'flex',
      border: `${Math.max(1, Math.round(size / 60))}px solid rgba(62,224,208,0.35)`, borderRadius: Math.round(size * 0.12) }) : null,
    h('div', { display: 'flex', fontSize: Math.round(size * 0.66), fontWeight: 700, lineHeight: 1, marginTop: -Math.round(size * 0.12) }, 'S'),
    h('div', { position: 'absolute', left: Math.round(size * 0.3), right: Math.round(size * 0.3), bottom: Math.round(size * 0.16),
      height: Math.max(2, Math.round(size * 0.075)), display: 'flex', background: C.signal }),
    h('div', { position: 'absolute', right: Math.round(size * 0.17), top: Math.round(size * 0.17),
      width: Math.max(2, Math.round(size * 0.09)), height: Math.max(2, Math.round(size * 0.09)), display: 'flex',
      background: C.amber, borderRadius: 999 }),
  )
}

async function render(element, width, height) {
  const res = new ImageResponse(element, { width, height, fonts: FONTS })
  return Buffer.from(await res.arrayBuffer())
}

/** PNG 여러 장을 PNG 내장 ICO로 묶는다 (Windows Vista+ / 모든 현대 브라우저 지원) */
function toIco(pngs) {
  const header = Buffer.alloc(6)
  header.writeUInt16LE(0, 0)
  header.writeUInt16LE(1, 2)
  header.writeUInt16LE(pngs.length, 4)
  const entries = []
  let offset = 6 + 16 * pngs.length
  for (const { size, data } of pngs) {
    const e = Buffer.alloc(16)
    e.writeUInt8(size >= 256 ? 0 : size, 0)
    e.writeUInt8(size >= 256 ? 0 : size, 1)
    e.writeUInt8(0, 2)
    e.writeUInt8(0, 3)
    e.writeUInt16LE(1, 4)
    e.writeUInt16LE(32, 6)
    e.writeUInt32LE(data.length, 8)
    e.writeUInt32LE(offset, 12)
    offset += data.length
    entries.push(e)
  }
  return Buffer.concat([header, ...entries, ...pngs.map((p) => p.data)])
}

const ALT = '서범수 — 백엔드 개발자 · Java · Spring Boot. 문제를 정의하고 구조로 해결합니다.'

const og = await render(ogImage(), 1200, 630)
fs.writeFileSync(path.join(appDir, 'opengraph-image.png'), og)
fs.writeFileSync(path.join(appDir, 'twitter-image.png'), og)
fs.writeFileSync(path.join(appDir, 'opengraph-image.alt.txt'), ALT)
fs.writeFileSync(path.join(appDir, 'twitter-image.alt.txt'), ALT)

fs.writeFileSync(path.join(appDir, 'apple-icon.png'), await render(iconImage(180, true), 180, 180))

const icoPngs = []
for (const size of [16, 32, 48]) icoPngs.push({ size, data: await render(iconImage(size), size, size) })
fs.writeFileSync(path.join(appDir, 'favicon.ico'), toIco(icoPngs))

console.log('wrote app/opengraph-image.png, twitter-image.png, apple-icon.png, favicon.ico')
