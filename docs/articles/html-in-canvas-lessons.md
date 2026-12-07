# 크롬 HTML-in-Canvas로 3D 카드 회랑을 만들며 배운 것

> 초안. 이 글의 "확인함"은 코드·테스트·빌드 결과로 확인한 것이고, "추정"은 아직 크롬 안에서 원인을 확인하지 못한 것이다. 멈춤 두 건의 재현 시도(`repro/`)도 포트폴리오 밖에서 재현되는지 아직 확인하지 않았다.

크롬 157에 정식으로 들어온 HTML-in-Canvas로 포트폴리오의 프로젝트 칸을 WebGL 커버플로로 만들었다. 카드는 진짜 HTML이다. 부딪힌 문제를 문제 → 원인 → 해결 순서로 정리한다.

참고: [Chrome 블로그](https://developer.chrome.com/blog/html-in-canvas) · [WebGL 가이드](https://developer.chrome.com/docs/web-platform/html-in-canvas/webgl) · [WICG 설명서](https://github.com/WICG/html-in-canvas)

## 1. 무엇을 만들었나

- `<canvas content="drawable">` 안에 카드 `<div drawable>`를 둔다. 카드는 DOM과 접근성 트리에 그대로 있다.
- 캔버스의 `paint` 이벤트에서 `event.changedElements`에 든 카드만 `gl.texElementSubImage2D(gl.TEXTURE_2D, 0, 0, 0, el)`로 텍스처에 올린다. 저장 공간은 `canvas.getElementImageDefaultSize(el)` 크기로 `texImage2D(..., null)` 해 두고, 크기가 바뀔 때만 다시 잡는다.
- 그린 뒤 카드마다 `canvas.updateElementGeometry(el, { canvasTransform })`로 "요소 CSS px → 캔버스 CSS px" 행렬을 알린다. WebGL에서는 브라우저가 위치를 알 수 없어서, 이것이 없으면 클릭·포커스 링·화면 읽기 위치가 틀린다. 흐려진 먼 카드는 `clearElementGeometry`.
- 필요할 때만 그린다: 움직이는 동안만 rAF에서 `requestPaint()`를 부르고, 멈추면 rAF도 없다. 같은 행렬은 다시 알리지 않는다.
- 그리기 버퍼는 기기 픽셀 비율 최대 2배, 4백만 픽셀로 묶었다.

## 2. 지원 판별과 대체 화면

**문제** 공식 문서의 감지 `canvas.content === 'drawable'`만으로는 부족했다. 구현이 일부만 있으면 쓰는 도중에 터진다.

**해결**
- 감지: `content`에 더해 실제로 부르는 `requestPaint`·`getElementImageDefaultSize`·`updateElementGeometry`·`clearElementGeometry`와 `WebGL2RenderingContext.prototype.texElementSubImage2D`가 모두 함수인지 본다. 타입 선언도 전부 optional로 두었다.
- 정적 내보내기라 서버 스냅샷은 언제나 2D다. 브라우저에서 `useSyncExternalStore`(서버 값 `false`)로 감지·화면 크기·움직임 줄이기를 읽어 조건이 모두 맞을 때만 3D로 바꾼다. JS가 없어도 내용은 다 보인다.
- 3D가 뜬 뒤 실패해도 그 섹션만 2D로: 설정 try/catch, 오류 경계, `webglcontextlost`, 보였는데 2.5초 안에 첫 그림이 없으면 물러나는 감시 타이머, `paint` 폭주(2초 300번)·끝나지 않는 rAF(입력 없이 600프레임) 안전망.

## 3. 겪은 문제들

### 3-a. 화면 밖 캔버스에서 `loseContext()` → 렌더러 멈춤 (원인 추정)

**문제** 캔버스가 셋인 시안에서 WebGL 컨텍스트를 동시에 둘만 두려고, 화면에서 먼 캔버스는 정리 후 `WEBGL_lose_context.loseContext()`로 놓고 가까워지면 `restoreContext()`로 되살렸다. 크롬 158 배포 빌드에서 이 시안을 열자마자 탭 전체가 멈췄다(관찰함).

**원인** 실제 `out/` 번들을 jsdom에서 HTML-in-Canvas·WebGL을 흉내 내며 열고 rAF·paint·컨텍스트 생성/손실을 세는 스크립트로 확인한 것:
- JS는 무한 루프 없이 가라앉았다.
- 그 빌드에서만 "열자마자 화면 밖 drawable 캔버스의 컨텍스트를 만들고 약 20ms 뒤 그리기 버퍼를 0×0으로 줄인 다음 `loseContext()`"가 일어났다. 보임 정보가 오기 전에 먼 캔버스가 자리를 받았다가 밀려난 것이다.

그래서 크롬 쪽 멈춤으로 **추정**한다. 손실 자체인지, 0×0 축소인지, 만든 직후라서인지는 가르지 못했다.

**해결** 컨텍스트를 잃게 하지 않는다. 밀려나면 텍스처·프로그램·버퍼를 지우고 버퍼를 1×1로 줄이고 rAF·리스너를 뗀 뒤, 다시 들면 같은 컨텍스트로 장면을 다시 세운다. 모든 캔버스의 보임 정보가 오기 전(최대 300ms)에는 아무것도 시작하지 않는다. 수정 빌드도 같은 방법으로 점검해 열 때 컨텍스트 2개, `loseContext` 0회를 확인했지만, **크롬에서 다시 확인하는 일은 남아 있다.**

### 3-b. role="application" SVG를 넣자 탭 멈춤 (원인 추정)

**문제** 카드 안 별지도 맛보기를 배포 빌드에서 열면 탭이 멈췄다. 개발 서버에서는 재현되지 않았고, React 프로덕션 빌드와 실제 번들을 jsdom에서 열고 눌러도 멈추지 않았다.

**원인(추정)** 별지도는 `<svg tabindex="0" role="application">`였고, 별 수십 개가 250ms마다 투명도를 바꿨다. 예전에 문제없던 도식은 `role="img"`라 자식이 접근성 트리에서 빠졌다. 그래서 접근성 트리가 계속 바뀌는 것, 또는 flex 항목인 SVG의 `h-auto` 비율 계산을 후보로 본다. 확인한 것은 아니다.

**해결(후보)** 포커스·키·`role`·이름은 바깥 `div`가 맡고, SVG는 `aria-hidden="true"`인 그림으로만 둔다. 이 수정은 별도 브랜치에 있고 브라우저 재확인 전이라, 합본 시안에서는 별지도를 플래그 뒤로 숨기고 단추로만 바뀌는 단계 도식을 기본으로 보인다.

### 3-c. 정적 HTML에 첫 화면 h1이 없음 (확인함)

**문제** `out/index.html`에 `<h1>`이 하나도 없었다.

**원인** 방문 경로 기록용 `useSearchParams` 때문에 Next가 정적 내보내기에서 히어로 전체를 클라이언트 렌더링으로 미뤘다(`BAILOUT_TO_CLIENT_SIDE_RENDERING`).

**해결** 마운트 뒤 `useEffect`에서 `window.location.search`를 직접 읽는다(그 부분만 작은 컴포넌트로 떼어 `Suspense`로 감싸는 방법도 있다). 빌드 결과 점검 테스트에 h1 확인을 넣었다. "실패하면 2D가 받친다"는 전제를 깨는 문제였다.

### 3-d. 검토에서 고친 것

- **클릭 순서**: 설명서에 따르면 `updateElementGeometry`는 기본적으로 요소를 히트 테스트 스택 맨 위로 올린다(`preserveHitTestOrder: true`면 이미 있는 요소는 그대로). 그래서 먼 카드부터 알려 가까운 카드가 위에 오게 했다. 같은 행렬을 건너뛰는 최적화와 겹치면 순서가 어긋날 수 있다(코드를 읽다 찾은 위험, 겪지는 않음).
- **포인터**: 누르자마자 `setPointerCapture`하면 카드 링크 클릭이 캔버스로 가 버린다. 끌기가 8px을 넘은 뒤에만 잡고, 끌기 직후 300ms 클릭은 무시한다(안드로이드).
- **탭 순서**: 카드는 모두 DOM에 있어서 그대로 두면 탭이 화면 밖 카드로 간다. 가운데 카드만 탭 순서에 두고(나머지 `tabIndex=-1`), 카드 안으로 포커스가 오면 그 카드를 가운데로 가져온다. 키보드·화면 읽기의 클릭(`detail === 0`)은 옆 카드라도 막지 않는다.
- **aria-live 소음**: "03 / 08" 카운터가 늘 `aria-live="polite"`라 끌기·클릭으로 바뀔 때마다 읽힐 수 있었다. 버튼·화살표 키로 넘길 때만 켜고 `aria-atomic`을 붙였다.
- **대비**: 보조 글자색 `#5b6b7c`를 `#7a8a9b`로(배경 위 4.5:1 이상).

## 4. 교훈 체크리스트

- [ ] 감지는 `content === 'drawable'` + 실제로 부르는 메서드 전부.
- [ ] 정적 HTML은 언제나 대체 화면. 3D 전환은 `useSyncExternalStore`처럼 하이드레이션 뒤에.
- [ ] 실패 경로마다 물러날 곳: 예외, 오류 경계, 컨텍스트 손실, 첫 그림 감시, paint·rAF 폭주.
- [ ] drawable 캔버스에서 일부러 `loseContext()`나 0×0 축소를 하지 않는다. 자원 정리 + 1×1로 충분하다.
- [ ] 만들자마자 놓는 일이 없게, 보임 정보가 온 뒤에 시작한다.
- [ ] `updateElementGeometry`는 히트 테스트 순서를 바꾼다. 부르는 순서를 의도해서 정한다.
- [ ] 계속 바뀌는 그림은 `aria-hidden`, 조작과 이름은 바깥 요소에.
- [ ] 개발 서버에서 안 되는 멈춤은 배포 빌드에서 본다. 실제 번들을 헤드리스로 돌려 JS 루프인지 먼저 가른다.
- [ ] 브라우저 버그로 의심되면 프로젝트 밖 최소 재현부터. 재현 전에는 "추정"이라고 쓴다.
