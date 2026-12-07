# 크롬 HTML-in-Canvas로 3D 카드 회랑을 만들며 배운 것

> 초안. 멈춤 두 건은 포트폴리오에서 수정이 확인됐다(크롬 158, 배포 빌드). 크롬 안의 원인은 아직 추정이고, 프로젝트 밖 최소 재현(`repro/`)은 아직 돌려 보지 않았다.

크롬 157에 정식으로 들어온 HTML-in-Canvas로 포트폴리오의 프로젝트 칸을 WebGL 커버플로로 만들었다. 카드는 진짜 HTML이다. 참고: [Chrome 블로그](https://developer.chrome.com/blog/html-in-canvas) · [WebGL 가이드](https://developer.chrome.com/docs/web-platform/html-in-canvas/webgl) · [WICG 설명서](https://github.com/WICG/html-in-canvas)

## 1. 무엇을 만들었나

- `<canvas content="drawable">` 안에 `<div drawable>` 카드를 둔다. 카드는 DOM·접근성 트리에 그대로 있다.
- `paint` 이벤트에서 `changedElements`에 든 카드만 `gl.texElementSubImage2D`로 올린다. 저장 공간은 `getElementImageDefaultSize` 크기로 미리 잡는다.
- 카드마다 `canvas.updateElementGeometry(el, { canvasTransform })`로 그려진 위치를 알린다. WebGL에서는 이것이 있어야 클릭·포커스 링·화면 읽기가 3D 위치와 맞는다.
- 움직일 때만 `requestPaint()`, 그리기 버퍼는 픽셀 비율 2배·4백만 픽셀 상한.

## 2. 지원 판별과 대체 화면

**문제** `canvas.content === 'drawable'`만으로는 일부만 구현된 브라우저에서 쓰는 도중에 터진다.

**해결**
- 실제로 부르는 `requestPaint`·`getElementImageDefaultSize`·`updateElementGeometry`·`clearElementGeometry`·`texElementSubImage2D`까지 모두 확인한다.
- 정적 HTML은 언제나 2D. 브라우저에서 `useSyncExternalStore`(서버 값 `false`)로 조건을 읽어 3D로 바꾼다.
- 뜬 뒤 실패해도 그 섹션만 2D: 오류 경계, `webglcontextlost`, 2.5초 첫 그림 감시 타이머, paint·rAF 폭주 안전망.

## 3. 겪은 문제들

### 3-a. 화면 밖 캔버스에서 `loseContext()` → 렌더러 멈춤

**문제** 캔버스 셋 중 컨텍스트를 둘만 두려고 먼 캔버스는 `WEBGL_lose_context.loseContext()`로 놓았다. 크롬 158 배포 빌드에서 페이지가 5초 안에 멈췄다.

**원인(추정)** 실제 번들을 jsdom에서 돌려 보니 JS 루프는 없었다. 그 빌드에만 "화면 밖 drawable 캔버스의 컨텍스트를 만들고 약 20ms 뒤 0×0 축소 + `loseContext()`"가 있었다. 손실·0×0·직후 손실 중 무엇이 원인인지는 가르지 못했다.

**해결(확인함)** 컨텍스트를 잃게 하지 않는다. 자원을 지우고 버퍼를 1×1로 줄이고 루프를 멈췄다가 같은 컨텍스트로 다시 세운다. 보임 정보가 오기 전에는 시작하지 않는다. 크롬 158 배포 빌드에서 스크롤 왕복까지 멈추지 않았다.

### 3-b. role="application" SVG → 렌더러 멈춤

**문제** 별지도 맛보기를 열면 배포 빌드가 멈췄다. 3D와 2D 모두에서 멈췄고, 개발 서버에서는 재현되지 않았다.

**원인(추정)** `<svg tabindex="0" role="application">` 안의 별 수십 개가 250ms마다 바뀌었다. 접근성 트리 변동이나 SVG 레이아웃을 의심한다. 2D에서도 멈췄으니 HTML-in-Canvas 문제는 아닐 수 있다.

**해결(확인함)** 포커스·`role`·이름은 바깥 `div`가, SVG는 `aria-hidden` 그림으로. 크롬 158 배포 빌드의 2D·3D 모두에서 열기·끌기가 된다.

### 3-c. 정적 HTML에 h1이 없음 (확인함)

`useSearchParams` 때문에 Next가 정적 내보내기에서 히어로를 클라이언트 렌더링으로 미뤄 `out/index.html`에 `<h1>`이 없었다. 마운트 뒤 `location.search`를 읽게 바꾸고 빌드 점검에 h1 확인을 넣었다.

### 3-d. 검토에서 고친 것

`updateElementGeometry`는 요소를 히트 테스트 스택 맨 위로 올리므로 먼 카드부터 불러 가까운 카드가 위에 오게 했고, 포인터 캡처는 끌기가 시작된 뒤에만 잡는다. 탭은 가운데 카드 안에서만 멈추고, 카운터 `aria-live`는 버튼·키로 넘길 때만 켜고, 보조 글자 대비를 4.5:1 이상으로 올렸다.

## 4. 교훈 체크리스트

- [ ] 감지는 실제로 부르는 메서드까지.
- [ ] 정적 HTML은 대체 화면, 3D는 하이드레이션 뒤에, 실패마다 물러날 곳.
- [ ] drawable 캔버스에서 `loseContext()`·0×0 축소 대신 자원 정리 + 1×1.
- [ ] 계속 바뀌는 그림은 `aria-hidden`.
- [ ] 개발 서버에서 안 나는 멈춤은 배포 빌드에서, 브라우저 버그 의심은 최소 재현부터.
