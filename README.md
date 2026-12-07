# seobeomsu-portfolio

서범수 포트폴리오 사이트 — https://seobeomsu.github.io/seobeomsu-portfolio/

Next.js(정적 내보내기) + Tailwind CSS v4, GitHub Pages 배포. 프로젝트 칸은 크롬의 **HTML-in-Canvas**로 만든 3D 회랑이고, 지원하지 않는 브라우저에서는 같은 내용을 2D 카드 그리드로 보여 준다.

## 실행

```bash
npm ci
npm run dev          # http://localhost:3000 (draft 프로젝트도 보임)
npm test             # 단위·화면 테스트 (jsdom)
npm run build        # out/ 정적 내보내기 (basePath /seobeomsu-portfolio)
npm run test:build   # 빌드 결과(out/index.html) 점검
npm run check:budget # 빌드 결과 용량 예산 (JS·이미지·HTML)
npm run test:e2e     # 빌드 결과를 크롬으로 열어 axe 접근성 + 3D 대체 동작 점검 (크롬 필요)
npm run smoke:bundle -- "?proto=both"   # 빌드 결과를 jsdom에서 열어 3D가 JS 쪽에서 멈추지 않는지 (SMOKE_PAGE=en/ 이면 영어판, ?proto=는 NEXT_PUBLIC_ALLOW_PROTO=1 빌드에서만)
```

- `?no3d`를 붙이면 지원하지 않는 브라우저와 똑같이 2D만 나온다. 예: `http://localhost:3000/?no3d#projects`
- `NEXT_PUBLIC_SHOW_DRAFTS=1 npm run build`로 미리보기 빌드를 만들면 `draft: true` 항목도 들어간다. 배포 빌드에서는 빠진다.

## 영어판 공개 설정 (`NEXT_PUBLIC_ENABLE_EN`)

영어판(`/en/`, `data/en/*`)은 사용자 검토 전이라 **기본은 비공개**다. 빌드 때 정한다(코드: `lib/site.ts`의 `enEnabled()`).

| | 기본 (비우거나 `1`이 아닌 값) | `NEXT_PUBLIC_ENABLE_EN=1` |
|---|---|---|
| `/en/` 페이지 | 만들어지지만 `noindex` | 색인 허용 |
| 링크 | 어디에도 없음 (한국어 페이지의 KO/EN 전환·404의 English 숨김. 영어 페이지 안의 KO 링크는 남음) | 언어 전환이 보임 |
| `sitemap.xml` | `/`·`/resume/`만 | `/en/` 포함 |
| hreflang | 내지 않음 (언어가 하나라 canonical만) | ko·en·x-default(한국어) |

```bash
NEXT_PUBLIC_ENABLE_EN=1 npm run build && NEXT_PUBLIC_ENABLE_EN=1 npm run test:build   # 공개 빌드와 그 점검
```

검토를 마치고 공개하려면 `.github/workflows/deploy.yml`의 빌드 단계에 `env: NEXT_PUBLIC_ENABLE_EN: '1'`을 넣는다.

## 밝은 테마 설정 (`NEXT_PUBLIC_ENABLE_THEME`)

밝은 테마는 사용자 검토 전이라 **기본은 꺼져 있다** — 지금처럼 어두운 테마만, 마크업도 그대로다. 빌드 때 정한다(코드: `lib/theme.ts`).

| | 기본 (비우거나 `1`이 아닌 값) | `NEXT_PUBLIC_ENABLE_THEME=1` |
|---|---|---|
| 테마 | 어두운 테마만 | 기기 설정(`prefers-color-scheme`)을 따른다. 메뉴 오른쪽 `auto / dark / light`로 고르면 localStorage에 기억(못 하면 이번 페이지만) |
| 첫 그림 | 그대로 | `<body>` 맨 앞 인라인 스크립트가 `<html data-theme>`을 먼저 정한다(어두운 화면이 번쩍이지 않게) |
| 3D | 그대로 | 바닥 격자 색은 CSS 변수 `--color-signal`, 카드·패널은 HTML이라 토큰을 그대로 따른다. 테마를 바꾸면 텍스처를 다시 올린다 |

어두운 테마는 `@theme` 토큰을 건드리지 않으므로 지금과 똑같다. 밝은 값은 `app/globals.css`의 `:root[data-theme="light"]` 한 곳.
글자 토큰 대비(WCAG AA 4.5:1 이상, `__tests__/lib/theme.test.ts`가 CSS 파일을 읽어 잰다):

| 글자 토큰 (밝은 값) | `ink` #f4f6f8 위 | `ink-2` #ffffff 위 |
|---|---|---|
| `fg` #0e1620 | 16.79 | 18.19 |
| `fg-dim` #38475a | 8.74 | 9.47 |
| `muted` #55657a | 5.49 | 5.95 |
| `signal` #08645d | 6.48 | 7.02 |
| `amber` #8a5000 | 6.00 | 6.51 |

색 배경 위: `text-ink`/`bg-signal` 6.48, `text-ink`/`bg-amber` 6.00, `text-signal`/`bg-signal/15` 5.17(ink)·5.56(ink-2), `text-amber`/`bg-amber/10` 5.20·5.62.
아직 손대지 않은 것: 상세 페이지 손그림 SVG·히어로 글로우 등 컴포넌트 안에 직접 쓴 rgba/hex 색(밝은 배경에서는 옅게 보인다) — 공개 전 크롬에서 확인할 것.

```bash
NEXT_PUBLIC_ENABLE_THEME=1 npm run build   # 밝은 테마 미리보기 빌드
```

공개하려면 `.github/workflows/deploy.yml`의 빌드 단계에 `env: NEXT_PUBLIC_ENABLE_THEME: '1'`을 넣는다.

## 3D 보기 설정 (`NEXT_PUBLIC_3D_MODE`)

빌드 때 한 번 정한다(정적 내보내기라 배포 뒤에는 바뀌지 않는다). 한국어 `/`와 영어 `/en/`이 같은 값을 쓴다.

| 값 | 화면 |
|---|---|
| `gallery` (기본, 비우거나 모르는 값도) | 지금 사이트: 프로젝트 3D 회랑만 |
| `live` | 시안 A — 회랑 + 카드마다 만져 보는 맛보기(별도리 끌기 별지도, 파머 버니 밭, 별토끼 도구, 증강장기 행마, 레일독·동아리 구조 비교) |
| `space` | 시안 B — 회랑 + 3D 설계도 히어로·경력 타임라인 |
| `both` | 시안 A + B |
| `off` | 3D를 모두 끔 — 어디서나 2D |

```bash
npm run build                                   # gallery (배포 기본)
NEXT_PUBLIC_3D_MODE=live  npm run build
NEXT_PUBLIC_3D_MODE=space npm run build
NEXT_PUBLIC_3D_MODE=both  npm run build
NEXT_PUBLIC_3D_MODE=off   npm run build
```

GitHub Pages 배포에 쓰려면 `.github/workflows/deploy.yml`의 빌드 단계에 `env: NEXT_PUBLIC_3D_MODE: both`처럼 넣는다.

- 미리보기: 주소의 `?proto=gallery|live|space|both|off`가 빌드 값을 덮어쓴다(쉼표로 여러 개, `live,space` = `both`). 예: `/?proto=both`, `/en/?proto=space`.
  **미리보기 빌드에서만 듣는다** — 빌드 때 `NEXT_PUBLIC_SHOW_DRAFTS=1` 또는 `NEXT_PUBLIC_ALLOW_PROTO=1`. 배포 빌드(기본)에서는 `?proto=`를 무시하고 `NEXT_PUBLIC_3D_MODE`만 따른다(`next dev`도 마찬가지라 dev에서 쓰려면 `NEXT_PUBLIC_ALLOW_PROTO=1 npm run dev`).
  ```bash
  NEXT_PUBLIC_ALLOW_PROTO=1 npm run build && npm run smoke:bundle -- "?proto=both"
  ```
- `?no3d`는 어떤 모드에서도 3D(회랑·시안 B)를 끈다. 시안 A의 맛보기는 2D 카드 안에서 그대로 열린다.
- 별도리 맛보기는 끌기 별지도가 기본이다. (미리보기 빌드에서) `?proto=live,steps`면 끌기 없는 단계 도식으로 바꿔 볼 수 있다(비교·대체용).
- 영어판 `/en/`: 회랑·시안 B(히어로·타임라인 글은 영어)는 그대로 따른다. 시안 A 맛보기는 안의 글이 아직 한국어뿐이라 영어판에서는 보통 카드로 둔다(`lib/liveProto.ts`의 `LIVE_DEMO_LOCALES`에 `'en'`을 더하면 켜진다).
- 어느 모드든 정적 HTML은 같은 2D 내용이고, 아래 '대체 화면' 조건을 통과한 브라우저에서만 3D로 바뀐다. 코드: `lib/protoFlags.ts`.

## 구조

```
app/(ko)/ · app/(en)/en/  언어별 root layout(<html lang>·canonical·hreflang·OG 메타데이터) + page — 한국어 /, 영어 /en/
app/(ko)/resume/        인쇄용 이력서 /resume/ (한국어, 영어판도 여기로 연결)
app/global-not-found.tsx  404 (root layout이 둘이라 따로 둠)
components/RootShell.tsx  <html>·<body> 공통 틀(폰트·MotionConfig·noscript 대체 스타일)
components/HomePage.tsx   섹션 나열. 두 언어가 같은 구성 요소를 쓴다
components/sections/    Hero · About · Skills · Projects · Experience · Contact
  Projects.tsx          보기 결정(3D/2D) + 2D 그리드 + 상세 창
  ProjectsGallery3D.tsx 3D 회랑 (HTML-in-Canvas + WebGL2)
components/ui/          ProjectCardBody(2D·3D 공용 카드), ProjectModal(상세 대화상자)
app/(ko)/projects/[id]/ 프로젝트 상세 페이지 (한국어만, generateStaticParams로 정적 생성)
components/ProjectDetailBody.tsx  상세 본문 — 한눈에(무엇/내 역할/결과) → 문제 → 해결 → 결과, 초안에서만 TODO(확인 필요) 표시
components/project-diagrams/  상세 페이지의 손그림 SVG 설계도 (currentColor·CSS 변수, <title>/<desc>)
data/                   projects · projectDetails · experience · skills · ui(고정 문구) — 화면 문구는 여기만 고치면 된다
data/en/                영어판 초안(DRAFT, 사용자 검토 전) — 한국어 문구를 고치면 같이 고친다
lib/content.ts · locale.tsx  언어별 문구·데이터 묶음, LocaleProvider/useContent
lib/protoFlags.ts       3D 보기 설정 (NEXT_PUBLIC_3D_MODE · ?proto= · ?no3d)
components/ui/live/ · LiveCardBody.tsx  시안 A 맛보기 (lib/liveProto.ts)
components/space/       시안 B 설계도 공간 — 3D 히어로·경력 타임라인 (lib/blueprintSpace.ts, lib/glPool.ts)
lib/htmlInCanvas.ts     기능 감지, 보기 설정 저장
lib/hashAnchor.ts · hashAnchorClient.ts  #projects 등 해시로 연 페이지가 2D→3D 교체(회랑·시안 B)로 밀리면, 사용자가 스크롤하기 전이면 한 번 즉시 다시 맞춘다
components/lazyComponent.ts  3D 코드를 쓸 때만 받기(동적 import, 올 때까지 2D 그대로)
lib/qualityTier.ts · qualityTierClient.ts  3D 화질 단계(순수 규칙 / 브라우저 쪽 페이지 전체 단계)
lib/theme.ts · components/ThemeToggle.tsx  밝은 테마(NEXT_PUBLIC_ENABLE_THEME, 기본 끔)
lib/coverflow.ts        회랑 배치 계산(순수 함수), 그리기 버퍼 상한
lib/mat4.ts             4x4 행렬 (열 우선, DOMMatrix와 같은 순서)
types/html-in-canvas.d.ts  HTML-in-Canvas 타입 보강 (모두 optional)
```

## 3D 회랑은 어떻게 동작하나

1. `<canvas content="drawable">` 안에 카드 HTML을 `drawable` 속성과 함께 둔다. 카드는 DOM·접근성 트리에 그대로 있다.
2. 캔버스의 `paint` 이벤트에서 바뀐 카드(`changedElements`)만 `gl.texElementSubImage2D`로 텍스처에 올리고, WebGL2로 카드 판·반사·바닥 격자를 그린다.
3. 각 카드의 최종 변환(요소 CSS px → 캔버스 CSS px)을 `canvas.updateElementGeometry(el, { canvasTransform })`로 알려 준다. 그래서 링크 클릭, 탭 이동, 포커스 표시, 화면 읽기 프로그램이 3D로 그려진 자리 그대로 동작한다. 멀리 있는 카드는 `clearElementGeometry`.
4. 움직일 때만 `requestPaint()`를 부른다. 멈춰 있으면 GPU를 쓰지 않는다. 그리기 버퍼는 기기 픽셀 비율 최대 2배·4백만 픽셀로 제한한다.
5. 3D 코드(회랑·시안 B 공간)는 동적 import로 따로 받는 청크다(`components/lazyComponent.ts`). 2D 방문자와 첫 화면은 받지 않고, 3D를 쓸 때도 청크가 올 때까지 2D가 그대로 보인다.

### 화질 단계 (`lib/qualityTier.ts`, 브라우저 쪽 `lib/qualityTierClient.ts`)

페이지의 3D 캔버스(회랑·히어로·타임라인)가 한 단계를 같이 쓴다. 한 번 내려가면 그 세션(탭) 동안 다시 올리지 않는다(sessionStorage, 새로 고침해도 유지).

| 단계 | MSAA | 그리기 배율 상한 | 바닥 반사 | 바닥 격자 | 회랑 옆 카드 |
|---|---|---|---|---|---|
| high | 기기 픽셀 비율 < 2면 켬 | 2 | 켬 | 잔 격자 + 굵은 격자 | 양쪽 3장 |
| medium | 끔 | 1.25 | 끔 | 잔 격자 + 굵은 격자 | 양쪽 3장 |
| low | 끔 | 1 | 끔 | 굵은 격자만 | 양쪽 2장(둘째는 흐리게) |
| off | 3D를 끄고 기존 2D | | | | |

- 처음 단계: 메모리 ≤ 2GB 또는 코어 ≤ 2 → low, 메모리 ≤ 4GB·코어 ≤ 4·기기 픽셀 비율 ≥ 3 → medium, 그 밖(모르는 신호 포함) high. 컨텍스트를 만든 뒤 `WEBGL_debug_renderer_info`가 있으면(묻는 창 없음) 렌더러 이름을 보고 SwiftShader·llvmpipe 같은 소프트웨어 렌더러면 off.
- 실행 중: 움직이는 동안 rAF 간격을 모아 최근 1초의 p90이 24ms를 넘으면 한 단계 내린다(두 캔버스가 같은 느림을 알려도 1.5초 안에는 한 번만). MSAA는 컨텍스트 속성이라 high → medium에서 캔버스를 한 번 새로 만든다.
- 개발 모드(`next dev`)에서만 콘솔에 `[quality]` 로그가 찍히고 `window.__quality`로 지금 단계를 볼 수 있다. 배포 빌드에는 드러내지 않는다.
- 다시 high로 시험하려면 탭을 새로 열거나 sessionStorage의 `seobeomsu-portfolio:quality-tier`를 지운다.

참고 문서: [Chrome 블로그](https://developer.chrome.com/blog/html-in-canvas) · [WebGL 가이드](https://developer.chrome.com/docs/web-platform/html-in-canvas/webgl) · [WICG 설명서](https://github.com/WICG/html-in-canvas). 크롬 157부터 정식 기능.

## 대체 화면 (2D)

정적 HTML에는 언제나 2D 그리드가 들어 있고, 브라우저에서 아래를 모두 만족할 때만 3D로 바꾼다.

| 조건 | 아니면 |
|---|---|
| `canvas.content === 'drawable'` 이고 `requestPaint`·`getElementImageDefaultSize`·`updateElementGeometry`·`clearElementGeometry`·`texElementSubImage2D`가 모두 있음 | 2D (사파리·파이어폭스·구형 크롬·삼성 인터넷 등) |
| 가로 768px 이상, 세로 500px 이상 | 2D (휴대폰·가로로 눕힌 휴대폰) |
| '움직임 줄이기' 꺼짐 (켜져 있어도 사용자가 3D를 고르면 즉시 전환·시차 없음) | 2D |
| 사용자가 '목록'을 고르지 않음 (localStorage에 기억) | 2D |
| 3D 모드가 `off`가 아니고 주소에 `?no3d`가 없음 | 2D |
| 화질 단계가 off가 아님 (소프트웨어 렌더러였거나 이 세션에서 계속 느렸으면 off) | 2D |

3D가 뜬 뒤에도 WebGL2를 못 열거나, 설정·그리기 중 예외, 컨텍스트 손실, 화면에 보였는데 2.5초 안에 첫 그림이 없으면 스스로 2D로 바꾼다. JS가 꺼져 있어도 내용은 모두 보인다.

## 내용 원칙

- 프로젝트 설명은 저장소 코드와 라이브 사이트에서 확인한 사실만 쓴다. 확인이 안 된 값은 `TODO(확인 필요)`로 남긴다.
- 공개 저장소다. 비밀값·운영 정보·새 개인 연락처는 넣지 않는다.
- 사용자 확인 전 문안은 `draft: true` — 배포 빌드에서 빠지고, 화면에 '임시' 표시가 붙는다.
- 카드와 상세 페이지가 어긋나는 곳은 `docs/detail-conflicts.md`에 모은다(카드는 주인이 정할 때까지 그대로).
- 이력서 인쇄(A4 두 쪽) 확인 순서: `docs/resume-print-check.md`.

## CI·배포

- PR·작업 브랜치: `.github/workflows/ci.yml` — 아래 순서로 돈다. 하나라도 실패하면 빨간불.
  1. `npx tsc --noEmit` — 타입 검사
  2. `npm test` — 단위·화면 테스트 + **컴포넌트 접근성**(`__tests__/a11y`, jest-axe). Nav · Projects(2D) · 카드를 눌러 연 상세 창 · 모든 프로젝트의 ProjectModal을 axe로 검사, serious·critical 위반이면 실패. jsdom에는 레이아웃이 없어 색 대비는 여기서 못 보고 아래 페이지 점검이 맡는다.
  3. `npm run build` → `npm run test:build` — 정적 HTML 점검
  4. `npm run check:budget` — **용량 예산** (`scripts/check-budget.mjs`)
     - 홈 JS 합계: `out/index.html`이 부르는 `_next/static/**.js`를 모두 더한 값 ≤ 911 KB (측정 792.5 KB + 15%, gzip 242 KB)
     - 첫 로드 JS(initial): 위에서 nomodule 폴리필을 뺀 값 ≤ 858 KB (측정 746.4 KB + 15%, gzip 227.5 KB). 3D 그리기 코드(셰이더가 든 청크)가 여기 섞이면 실패. 첫 화면 전에 받는 HTML·CSS·미리 받는 글꼴과 나중에 받는 3D 청크도 표로 찍는다.

       | 첫 로드 (`out/index.html`) | 나누기 전 (release/candidate 1662983) | 나눈 뒤 |
       |---|---|---|
       | JS (nomodule 빼고) | 775.8 KB (gz 236.6) | 746.4 KB (gz 227.5) |
       | HTML | 68.0 KB (gz 12.9) | 69.5 KB (gz 13.0) — RSC 데이터의 청크 목록이 길어짐, 마크업은 같음 |
       | CSS 3개 | 280.5 KB (gz 84.4) | 280.8 KB (gz 84.5) — 밝은 테마 토큰 |
       | 글꼴 미리 받기 4개 (woff2) | 39.4 KB | 39.4 KB |
       | 나중에 받는 3D 청크 | 없음(첫 로드에 섞임) | 3개 62.0 KB (gz 25.9) — 기본(gallery)은 회랑 1개 약 20 KB만 |
     - 이미지: `out/` 안의 이미지 파일 하나하나 ≤ 300 KB
     - 정적 HTML: `out/`의 `.html` 하나하나 ≤ 80 KB (`en/index.html` 측정 69.5 KB + 15% — 언어별 SEO 메타·JSON-LD·언어 전환이 들어가며 60.3 KB에서 다시 잼)
     - 미리보기 빌드(`NEXT_PUBLIC_SHOW_DRAFTS=1 npm run check:budget`)의 상세 페이지 `projects/*/index.html`만 ≤ 113.9 KB (초안 본문이 든 `byeoldori` 측정 99.0 KB + 15%). 배포 빌드는 위 80 KB 그대로
     - 기능을 넣어 정당하게 커졌으면 다시 재서 스크립트 맨 위 `MEASURED`를 고친다.
  5. `npm run test:e2e` — **페이지 접근성 + 3D 대체 동작** (Playwright, `e2e/`). `out/`을 `scripts/serve-out.mjs`로 `/seobeomsu-portfolio/` 아래에 띄우고 러너에 깔린 크롬 정식판으로 연다.
     - `a11y.spec.ts`: 홈(`?no3d`, 2D 경로)과 상세 창을 연 상태를 axe(@axe-core/playwright)로 검사, serious·critical이면 실패. 영문 홈(`out/en/`)·이력서(`out/resume/`)도 함께 검사.
     - `fallback.spec.ts`: `--disable-3d-apis`(WebGL 없음)로 `?no3d` 없이 열어도 예외 없이 2D 그리드로 모든 프로젝트·상세 창이 동작하는지. CI에는 GPU가 없어 3D 회랑 자체는 여기서 검사하지 않는다.
- 로컬에서 페이지 점검을 돌리려면 크롬이 깔린 상태에서 `npm run build && npm run test:e2e` (크롬 대신 Playwright 크로미움: `npx playwright install chromium` 후 `PW_CHANNEL=chromium npm run test:e2e`).
- Lighthouse CI는 넣지 않았다. 공유 러너에서 점수가 실행마다 흔들리고(CPU·네트워크 흉내), 크롬·패키지가 무거워 실패 원인이 코드가 아닌 경우가 많다. 결정적인 크기 예산과 axe로 대신한다.
- main: `.github/workflows/deploy.yml` — GitHub Pages 배포.
