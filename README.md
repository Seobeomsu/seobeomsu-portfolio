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
```

- `?no3d`를 붙이면 지원하지 않는 브라우저와 똑같이 2D만 나온다. 예: `http://localhost:3000/?no3d#projects`
- `NEXT_PUBLIC_SHOW_DRAFTS=1 npm run build`로 미리보기 빌드를 만들면 `draft: true` 항목도 들어간다. 배포 빌드에서는 빠진다.

## 구조

```
app/(ko)/ · app/(en)/en/  언어별 root layout(<html lang>·hreflang 메타데이터) + page — 한국어 /, 영어 /en/
app/global-not-found.tsx  404 (root layout이 둘이라 따로 둠)
components/RootShell.tsx  <html>·<body> 공통 틀(폰트·MotionConfig·noscript 대체 스타일)
components/HomePage.tsx   섹션 나열. 두 언어가 같은 구성 요소를 쓴다
components/sections/    Hero · About · Skills · Projects · Experience · Contact
  Projects.tsx          보기 결정(3D/2D) + 2D 그리드 + 상세 창
  ProjectsGallery3D.tsx 3D 회랑 (HTML-in-Canvas + WebGL2)
components/ui/          ProjectCardBody(2D·3D 공용 카드), ProjectModal(상세 대화상자)
data/                   projects · experience · skills · ui(고정 문구) — 화면 문구는 여기만 고치면 된다
data/en/                영어판 초안(DRAFT, 사용자 검토 전) — 한국어 문구를 고치면 같이 고친다
lib/content.ts · locale.tsx  언어별 문구·데이터 묶음, LocaleProvider/useContent
lib/htmlInCanvas.ts     기능 감지, 보기 설정 저장
lib/coverflow.ts        회랑 배치 계산(순수 함수), 그리기 버퍼 상한
lib/mat4.ts             4x4 행렬 (열 우선, DOMMatrix와 같은 순서)
types/html-in-canvas.d.ts  HTML-in-Canvas 타입 보강 (모두 optional)
```

## 3D 회랑은 어떻게 동작하나

1. `<canvas content="drawable">` 안에 카드 HTML을 `drawable` 속성과 함께 둔다. 카드는 DOM·접근성 트리에 그대로 있다.
2. 캔버스의 `paint` 이벤트에서 바뀐 카드(`changedElements`)만 `gl.texElementSubImage2D`로 텍스처에 올리고, WebGL2로 카드 판·반사·바닥 격자를 그린다.
3. 각 카드의 최종 변환(요소 CSS px → 캔버스 CSS px)을 `canvas.updateElementGeometry(el, { canvasTransform })`로 알려 준다. 그래서 링크 클릭, 탭 이동, 포커스 표시, 화면 읽기 프로그램이 3D로 그려진 자리 그대로 동작한다. 멀리 있는 카드는 `clearElementGeometry`.
4. 움직일 때만 `requestPaint()`를 부른다. 멈춰 있으면 GPU를 쓰지 않는다. 그리기 버퍼는 기기 픽셀 비율 최대 2배·4백만 픽셀로 제한한다.

참고 문서: [Chrome 블로그](https://developer.chrome.com/blog/html-in-canvas) · [WebGL 가이드](https://developer.chrome.com/docs/web-platform/html-in-canvas/webgl) · [WICG 설명서](https://github.com/WICG/html-in-canvas). 크롬 157부터 정식 기능.

## 대체 화면 (2D)

정적 HTML에는 언제나 2D 그리드가 들어 있고, 브라우저에서 아래를 모두 만족할 때만 3D로 바꾼다.

| 조건 | 아니면 |
|---|---|
| `canvas.content === 'drawable'` 이고 `requestPaint`·`getElementImageDefaultSize`·`updateElementGeometry`·`clearElementGeometry`·`texElementSubImage2D`가 모두 있음 | 2D (사파리·파이어폭스·구형 크롬·삼성 인터넷 등) |
| 가로 768px 이상, 세로 500px 이상 | 2D (휴대폰·가로로 눕힌 휴대폰) |
| '움직임 줄이기' 꺼짐 (켜져 있어도 사용자가 3D를 고르면 즉시 전환·시차 없음) | 2D |
| 사용자가 '목록'을 고르지 않음 (localStorage에 기억) | 2D |

3D가 뜬 뒤에도 WebGL2를 못 열거나, 설정·그리기 중 예외, 컨텍스트 손실, 화면에 보였는데 2.5초 안에 첫 그림이 없으면 스스로 2D로 바꾼다. JS가 꺼져 있어도 내용은 모두 보인다.

## 내용 원칙

- 프로젝트 설명은 저장소 코드와 라이브 사이트에서 확인한 사실만 쓴다. 확인이 안 된 값은 `TODO(확인 필요)`로 남긴다.
- 공개 저장소다. 비밀값·운영 정보·새 개인 연락처는 넣지 않는다.
- 사용자 확인 전 문안은 `draft: true` — 배포 빌드에서 빠지고, 화면에 '임시' 표시가 붙는다.

## CI·배포

- PR·작업 브랜치: `.github/workflows/ci.yml` — 타입 검사, 테스트, 배포용 빌드, 정적 HTML 점검.
- main: `.github/workflows/deploy.yml` — GitHub Pages 배포.
