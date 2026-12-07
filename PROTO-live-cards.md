# 시안 A — 살아 있는 카드 (프로토타입)

> **합본 브랜치 `proto/combined`** (= `proto/live-cards-2` + `proto/blueprint-space`): `?proto=both`로 A+B를 함께 본다. 아래 [A · B · A+B 비교](#a--b--ab-비교)와 [합본에서 바뀐 것](#합본-protocombined에서-바뀐-것)을 먼저 보면 된다.

## A · B · A+B 비교

| | A `?proto=live` | B `?proto=space` | A+B `?proto=both` |
|---|---|---|---|
| 보여 주는 것 | 프로젝트 회랑 카드 안에서 만져 보는 맛보기 6개(밭·별 단계·도구·장기·전달 구조·익명 비교), 상세 창에도 | 히어로가 설계도 바닥 위 3D 패널 → 스크롤하면 평평한 한 판으로, 경력 카드가 시간 축 위 3D 줄 | B의 히어로·타임라인 + A의 살아 있는 회랑 카드 |
| WebGL 캔버스 | 1 (회랑) | 2 (히어로·타임라인) | 3개가 있지만 **컨텍스트는 동시에 2개까지**(먼 것은 놓음) |
| 평소 GPU | 0 (멈추면 안 그림). 맛보기 열림 중 밭 시계 1초 | 0. 스크롤·마우스 움직일 때만 | 0. 위 둘과 같음 |
| GPU 메모리(어림, 개발 모드 콘솔 `[gl-budget]`) | 카드 텍스처 8장 + 그리기 버퍼 | 패널 3장·카드 3장 + 버퍼 2개 | 살아 있는 둘만큼 (히어로+회랑 또는 회랑+타임라인) |
| 페이지 길이 | 그대로 | 히어로 붙박이로 +85vh | +85vh |
| 휴대폰(<768)·미지원 | 2D 그리드 카드 안에서 같은 맛보기 | 원래 2D | 2D 히어로·그리드(맛보기 있음)·타임라인 |
| 위험 | 3D 안 작은 대상 누르기·입력창 IME, 카드 430px 안에 맛보기가 빠듯함 | 붙박이 스크롤이 길게 느껴질 수 있음, 첫 화면이 3D라 실패 시 바뀜이 보임 | 둘의 위험 + 9da2ddc에서 열자마자 렌더러가 멈췄음(아래 '9da2ddc 멈춤'). 수정 뒤 크롬 재확인 필요 |

## 합본 (proto/combined)에서 바뀐 것

### 스위치
`lib/protoFlags.ts` — `?proto=`는 쉼표로 여러 값: `live`, `space`, `both`(= live+space), `starmap`(별도리 끌기 별지도, live일 때만). `?no3d`는 B(3D)만 끈다. `?proto=live`·`?proto=space`는 전과 같다.

### 별도리: 별지도는 `?proto=live,starmap`에서만
끌어서 옮기는 별지도(`StarMapDemo`)는 배포 빌드에서 렌더러가 멈추는 문제가 알려져 있다(다른 작업자가 `fix/starmap-freeze`에서 고치는 중). 그래서 기본(`?proto=live`·`both`)에서는 **`StarStepsDemo`** — `proto/live-cards`의 StarScenarioDemo처럼 단계 단추만 있는 도식 — 를 보인다. 데이터·엔진은 같은 `lib/starScenario`(`SCENARIO`·`stateAt`)이고, 그림은 단계가 정한 시야(`VIEWS`)에 고정해 `lib/starMap`의 `project`로 그린다. 끌기·키 처리·반짝임이 없어 단추를 누를 때만 바뀐다(3D에서 GPU 0). 고쳐지면 `LiveDemos.tsx`의 분기 한 줄을 바꾸면 된다.

### 전환
- **B 히어로 → 페이지 넘겨주기**: 붙박이 진행도 0~0.8에 평평해지고, 0.8~1은 넘겨주기 구간 — 판이 속도 0에서 시작해 점점 빨라지며 올라가, 붙박이가 풀리는 순간 스크롤 1px당 정확히 1px로 움직인다(`heroHandoffPx`: 거리 = travel·0.2·u²/2). 그래서 풀린 뒤 페이지 스크롤과 위치·속도가 모두 이어진다. 테스트가 끝 속도 −1px/px, 시작 속도 0을 확인한다.
- **2D → 3D 바뀔 때**: 정적 HTML의 2D 히어로가 3D로 바뀌는 순간 빈 캔버스가 번쩍이지 않게, 첫 그림이 나올 때까지 배경색 막(`data-space-veil`, 캔버스 밖 형제 요소)을 덮었다가 0.5초에 걷는다.
- **카드 맛보기 열기·닫기**: 3D 회랑은 WebGL로 카드를 Y축으로 뒤집는다(`FLIP_MS` 380ms, 옆면일 때 내용 교체, 뒷면은 안 보임). CSS 애니메이션을 쓰지 않으므로 텍스처는 내용이 바뀔 때 한 번만 다시 올린다. 2D 그리드는 `.demo-swap` CSS(0.22초 떠오르기). 움직임 줄이기면 둘 다 즉시.
- **회랑 카메라 쏠림**: 맛보기가 열리면 카메라가 가운데 카드 정면으로 다가가 CSS 1px = 화면 1px(`galleryCamera` focus 1)이 되고, 마우스 시차는 사라지고 옆 카드는 흐려진다. 좁은 창(태블릿)에서는 카드가 눈에 띄게 커진다. 그래서 3D에서도 맛보기 글자가 또렷하고 누르는 자리가 손가락과 맞는다.

### 휴대폰·태블릿 (안드로이드 크롬)
- 3D 조건은 그대로: 가로 768·세로 500 이상(태블릿) → 3D, 휴대폰 → 2D 그리드 + 카드 안 맛보기(테스트 `ProtoBoth.test.tsx`가 2D 경로에서 맛보기가 열리는지 확인).
- 회랑: `touch-action: pan-y pinch-zoom` — 세로 스크롤·두 손가락 확대는 브라우저, 가로 끌기만 회랑. 손가락이 가로보다 세로로 먼저 8px 움직이면 끌기를 놓는다. 시차(카메라 흔들림)는 마우스만.
- 맛보기 안 누르는 대상은 24×24px 이상: 단추 `min-h-6`, 장기판 줄 간격 24px(말·점 단추 24px, 서로 안 겹침), 별지도 별 누르는 원 지름 24. 장기 맛보기는 좁은 카드에서 설명·단추가 판 아래로 내려간다.
- 마우스 올림에만 기대는 것 없음: 움직일 수 있는 장기 말은 처음부터 옅은 테두리, 카드 '상세'·'미리 해보기'는 늘 보이는 단추. 회랑 아래 점은 마우스용 바로가기이고 같은 일을 이전/다음 단추가 한다.
- 확대 허용: 뷰포트 메타는 Next 기본(`width=device-width, initial-scale=1`, 확대 막지 않음). 별지도(starmap)도 `touch-action: pinch-zoom`.

### 성능 예산 (코드로 지킴)
| 항목 | 어디서 |
|---|---|
| 한 페이지에서 '일하는'(텍스처·그리기 버퍼·rAF를 가진) WebGL 캔버스 최대 2개. 보이는 것 > 한 화면 안 > 먼 것 순, 같으면 이미 가진 것. 모든 캔버스의 보임 정보가 오기 전(최대 300ms)에는 아무것도 시작하지 않는다. 밀려난 캔버스는 정리(텍스처·프로그램 삭제, 그리기 버퍼 1×1, rAF·리스너 떼기)만 하고 컨텍스트는 잃게 하지 않는다 → 다시 들면 같은 컨텍스트로 다시 세움. 그래서 컨텍스트 객체는 스크롤하며 셋까지 생길 수 있다. 한 캔버스가 10초에 4번 넘게 다시 시작되면 그 섹션만 2D | `lib/glBudget.ts`(순수, 테스트) · `lib/glPool.ts`(실행, 테스트) |
| 안전망: paint 이벤트 2초에 300번 초과(폭주), 입력 없이 rAF 600프레임(약 10초) 넘게 안 멈춤 → 그 섹션 2D | `lib/loopGuard.ts`(테스트) · `SpaceCanvas`·`ProjectsGallery3D` |
| 확인용 끄기: `?nobudget`(예산 끄고 원래처럼 모두 바로 시작), `?noveil`(히어로 막 없이) — 크롬에서 멈춤이 다시 보이면 어느 쪽인지 가르는 용도 | `lib/glPool.ts`·`SpaceCanvas` |
| 필요할 때만 그리기: 스크롤·포인터·크기·내용·뒤집기·쏠림이 바뀌는 동안만 rAF, 멈추면 rAF도 없음(평소 GPU 0) | `SpaceCanvas`·`ProjectsGallery3D` |
| 그리기 버퍼 상한: 기기 픽셀 비율 최대 2배, 캔버스 하나 4백만 픽셀 | `lib/coverflow` `backingScale` |
| GPU 메모리 어림값(텍스처 RGBA8 + 밉맵 1/3 + 앞뒤 버퍼 + MSAA)을 개발 모드에서 `[gl-budget] live 2/2: hero ~xMB, gallery ~yMB` 로 콘솔에 | `estimateGpuBytes` · `leaseGl().report` |

`?proto=live`(회랑 하나)에서는 아무것도 놓지 않는다(지금과 같은 동작). `?proto=space`도 회랑이 기본 3D라 캔버스가 셋이므로 `both`와 같은 예산이 걸린다.

### 9da2ddc 멈춤 (크롬 158 배포 빌드, `?proto=space`·`both` 열자마자) — 원인과 수정
- **확인한 것**: `scripts/smoke-bundle.cjs`(`npm run smoke:bundle -- "?proto=both"`, 먼저 빌드)가 실제 `out/` 번들을 jsdom에서 HTML-in-Canvas·WebGL2·IntersectionObserver를 흉내 내며 열고, 스크롤 단계마다 rAF·paint·컨텍스트 만들기/놓기를 센다. 9da2ddc 빌드: JS는 루프 없이 가라앉았다(멈춰야 할 구간 rAF 0). 그러나 **열자마자 컨텍스트 3개를 만들고, 타임라인(drawable 캔버스, 화면 밖)의 컨텍스트를 만든 지 약 20ms 뒤 `WEBGL_lose_context.loseContext()`** 했다(등록 순서가 회랑·타임라인·히어로라 먼 캔버스가 먼저 자리를 받았다가 히어로가 보이자 밀려남). 원래 `proto/blueprint-space`에는 없던 일이고 `?proto=live`(캔버스 하나)에서는 일어나지 않는다 → 멈춤이 space·both에만 있는 것과 맞는다.
- **판단(크롬에서는 아직 확인 못 함)**: 렌더러 멈춤은 JS 루프가 아니라 drawable 캔버스에서 컨텍스트를 잃게 하는(그리고 0×0으로 줄이는) 일이 크롬 쪽에서 멈춤을 일으킨 것으로 본다.
- **수정**: loseContext/restoreContext 제거(정리만), 보임 정보가 다 오기 전엔 시작하지 않음(열 때 만들었다 놓기 없음), 그리기 버퍼는 0×0 대신 1×1, 막 걷기는 paint 처리 밖(rAF)에서, 위 안전망 추가. 수정 빌드의 점검 결과: space·both·both,starmap에서 열 때 컨텍스트 2개(히어로·회랑), 타임라인은 스크롤해 가까워질 때 처음 만듦, loseContext 0, 모든 조용한 구간 rAF 0.

### 보는 법 (합본)
```bash
npm run dev
# http://localhost:3000/?proto=both                 A+B
# http://localhost:3000/?proto=both,starmap         A+B + 별도리 끌기 별지도(알려진 멈춤 문제 확인용)
# http://localhost:3000/?proto=live#projects        A만 (별도리는 단계 도식)
# http://localhost:3000/?proto=live,starmap#projects
# http://localhost:3000/?proto=space                B만
# http://localhost:3000/?proto=both&no3d            A의 2D만
```

### 합본에서 더한 파일
`lib/protoFlags.ts`, `lib/glBudget.ts`, `lib/glPool.ts`, `components/ui/live/StarStepsDemo.tsx`, 테스트 `__tests__/lib/{protoFlags,glBudget,glPool,galleryCamera}.test.ts`, `__tests__/components/ProtoBoth.test.tsx`. 바꾼 파일: `lib/coverflow.ts`(`galleryCamera`·`flipAngle`·`sideAlphaForFocus`), `lib/blueprintSpace.ts`(넘겨주기), `SpaceCanvas`·`ProjectsGallery3D`(예산·막·뒤집기·쏠림·터치), `LiveCardBody`·`LiveDemos`·`shared`·`JanggiDemo`·`StarMapDemo`, `Hero.tsx`(병합: `VisitTracker`는 Suspense 없이 `location.search`), `globals.css`(`.demo-swap`).

---

브랜치 `proto/live-cards` (기준: `fix/3d-quality`) → `proto/live-cards-2`. 주소에 `?proto=live`가 있을 때만 켜지므로, 같은 빌드에서 켠 화면과 끈 화면을 비교할 수 있다. 끄면(기본) 지금 사이트와 같다.

## 무엇을 만들었나

HTML-in-Canvas의 핵심은 "3D로 그려진 카드가 진짜 HTML"이라는 점이다. 그래서 가운데 카드에 **▶ 미리 해보기**(레일독은 **구조 보기**, 동아리는 **비교해 보기**) 단추를 달고, 누르면 카드 안쪽이 실제로 만져 볼 수 있는 작은 맛보기로 바뀐다(다시 누르거나 Esc로 돌아온다). 카드 크기는 그대로 340×430.

`proto/live-cards-2`(기준: `proto/live-cards` + `content/refresh-1207`)에서 맛보기를 여섯 카드로 늘렸다. 행운토끼·바이엇은 맛보기 없음.

| 카드 | 맛보기 | 계속 움직이나 |
|---|---|---|
| 🥕 파머 버니 | 토끼 일꾼의 당근 밭 — 밭 8칸을 눌러 갈기 → 심기, 시간이 지나면 자라고 토끼 일꾼이 다 자란 당근을 거둔다(당근 수). '시간 넘기기' 단추로 한 칸씩 넘길 수도 있다. 그림은 SVG(외부 이미지 없음). | 밭 시계 1초 간격, **자라는 칸이 있을 때만** + 아래 조건 |
| ⭐ 별도리 | (합본: 기본은 단계 도식 `StarStepsDemo`, 아래 별지도는 `?proto=live,starmap`에서만) 끌어서 옮기는 별지도(적경·적위 → 평사 투영). 별을 누르면 이름. 북두칠성 → 북극성 시나리오(단계 데이터 + 작은 엔진)는 그대로이고, 단계가 시야도 옮긴다(EduEngine이 별지도 시야를 제어하는 구조를 작게 흉내). 처음 시야에서 북극성은 화면 위쪽 밖 → 끌어서 찾기. | 배경 별 반짝임(250ms)만, 아래 조건 |
| 🐰 별토끼 | 도구 두 가지를 탭으로 바꿔 쓰기: 글자수 세기(그대로) + 더치페이(총액·인원·올림 단위 → 1인당·걷는 돈·남는 돈). 둘 다 사이트 카드에 적힌 별토끼 도구 이름. | 아니요 |
| ♟️ 증강장기 | 표준 장기 첫 배치에서 차·마를 누르면 갈 수 있는 곳(점), 점을 누르면 옮김(잡기 포함), '처음 배치로'. 차의 궁성 대각선, 마의 멱 반영. 증강·AI 없음, 장군 규칙 생략, 상대 궁은 잡을 수 없는 칸. | 아니요 |
| 🚂 레일독 | "서버 경유 ↔ S3 + CloudFront" 단추로 파일(이미지·영상)이 지나가는 길을 바꿔 보는 도식. 수치는 카드의 "약 80%"뿐. | 아니요 |
| 🏛 동아리 | 족보 게시판 예시 글 3개, "이름 노출 ↔ 익명(이름 가림)"으로 작성자 칸이 바뀐다. 수치는 카드의 "약 3배"뿐, 이름은 홍길동 등 예시 이름. | 아니요 |

모든 맛보기 머리에 `// LIVE DEMO · 시연용`, 아래에 "실제 ○○가 아닌 시연용" 안내를 붙였다. 새 사실은 넣지 않았다(`data/projects.ts` 문구는 그대로, 2026-12-07 사실 확인 반영본 기준 — 예: 별도리 천체 수 언급 없음, 증강장기 AI 탐색 깊이는 맛보기에 쓰지 않음).

상세 창(`?proto=live`)에도 같은 맛보기가 340px 폭 상자로 들어간다(카드와 상태는 따로).

### GPU 부담을 묶어 둔 방법

3D에서는 카드 모습이 바뀔 때마다 paint 이벤트 → 텍스처 다시 올리기 → 다시 그리기가 일어난다.

- `requestPaint` 반복 루프는 없다. 변화는 DOM이 바뀔 때만 생긴다. CSS 애니메이션·전환도 쓰지 않았다(토끼 일꾼은 칸 사이를 건너뛴다).
- 계속 바뀌는 것은 둘뿐: 별도리 반짝임(`DEMO_TICK_MS` 250ms, 한 틱에 일부 별만)과 파머 버니 밭 시계(`FARM_TICK_MS` 1000ms). 밭 시계는 자라는 칸·다 자란 칸이 없으면(`isIdle`) 아예 꺼지고, `tick`은 바뀐 게 없으면 같은 객체를 돌려줘 다시 그리지 않는다.
- 둘 다 **가운데 카드 + 맛보기 열림 + 캔버스가 화면에 보임 + 움직임 줄이기 꺼짐 + 탭이 보임 + 상세 창이 닫혀 있음**일 때만 돈다. 다른 카드로 넘기면 맛보기가 닫힌다.
- 별지도 끌기·입력·단추는 사용자가 움직일 때만 다시 올린다. 입력 중 캐럿 깜박임도 포커스가 있을 때만.
- 움직임 줄이기에서도 모두 해 볼 수 있다: 밭은 '시간 넘기기', 별지도는 단계 단추·화살표 키.

### 2D(지원하지 않는 브라우저·좁은 화면·목록 보기)

같은 단추가 2D 카드에도 붙어 카드 안에서 맛보기가 열린다. 맛보기 안을 눌러도 상세 창이 열리지 않는다. 움직임은 맛보기가 열려 있고 움직임 줄이기가 꺼져 있고 상세 창이 닫혀 있을 때만.

### 접근성·키

- 단추: `aria-expanded`·`aria-controls`, 이름은 "〈프로젝트〉 미리 해보기/구조 보기/비교해 보기"/"〈프로젝트〉 카드로 돌아가기".
- 입력창·선택 상자는 `<label>`로 이름이 붙고, 결과는 `aria-live="polite"`.
- 밭 칸·장기 말·이동 점은 진짜 `<button>`이고 이름에 상태가 들어간다("밭 4: 간 땅. 눌러서 당근 심기", "초 차 (위에서 10째 줄 왼쪽에서 1째 칸)", "여기로 옮기기: …", "잡기: 한 졸 …"). 움직일 수 없는 말은 단추가 아니다.
- 별지도: 포커스(Tab) → 화살표로 하늘 옮기기, Enter/Space로 가운데에 가장 가까운 별 이름, Home으로 단계 시야. 포커스 중에는 가운데 십자 표시. `role="application"` + 키 안내 이름.
- 별토끼 도구 탭: `tablist`/`tab`/`tabpanel`, ← → Home End로 바꾸기(로빙 tabindex).
- 레일독·동아리 비교: `aria-pressed` 단추 묶음, 도식 SVG는 `role="img"`에 지금 경로를 문장으로.
- 3D에서 탭 키는 가운데 카드 안에서만 멈춘다. 입력창 안의 ← → Home End, 그리고 `data-own-keys`가 붙은 곳(별지도·도구 탭)의 키는 회랑을 넘기지 않는다(별지도·탭은 처리한 키의 전파도 멈춘다).
- 맛보기 안에서 Esc → 카드로 돌아가고 포커스는 단추로(상세 창에서는 창이 닫힌다).
- 맛보기 안의 포인터 누르기는 회랑 끌기로 가지 않는다. 별지도를 끄는 동안에는 회랑 시차(카메라)도 움직이지 않는다.

## 보는 법

```bash
npm run dev
# http://localhost:3000/?proto=live#projects        3D (크롬 157+)
# http://localhost:3000/?proto=live&no3d#projects   2D 대체 화면
# http://localhost:3000/#projects                   비교용(지금 사이트)
```

배포 빌드(`npm run build`)의 `out/`에서도 `?proto=live`로 같이 볼 수 있다.

## 파일

- `lib/idleFarm.ts` — 밭 상태 기계(`tapTile`·`tick`·`isIdle`·`nearestRipe`) (테스트 `__tests__/lib/idleFarm.test.ts`)
- `lib/starMap.ts` — 평사 투영 `project`, 끌기 `panBy`, 별 고르기 `nearestStar`, 배경 별 (테스트 `__tests__/lib/starMap.test.ts`)
- `lib/starScenario.ts` — 별(적경·적위·등급), 시나리오 데이터(+시야 `VIEWS`), `applyStep`/`stateAt` 엔진, `twinkle` (테스트 `__tests__/lib/starScenario.test.ts`)
- `lib/charCount.ts`, `lib/dutchPay.ts` — 글자수, 더치페이 `splitBill`·`parseWon` (테스트 각각)
- `lib/janggiMoves.ts` — 첫 배치, 차·마 `legalMoves`, `movePiece` (테스트 `__tests__/lib/janggiMoves.test.ts`)
- `lib/explainers.ts` — 레일독 전달 경로, 동아리 예시 글·익명 표시 (테스트: 수치가 카드의 80%뿐인지도 확인)
- `lib/liveProto.ts` — `?proto=live` 스위치, 프로젝트 → 맛보기 종류·단추 글자, 틱 간격 (테스트 `__tests__/lib/liveProto.test.ts`)
- `components/ui/live/*.tsx` — 맛보기 여섯 개(`FarmDemo`, `StarMapDemo`, `MiniToolsDemo`, `JanggiDemo`, `ExplainerDemos`)와 공용 조각(`shared.tsx`)
- `components/ui/LiveDemos.tsx` — 종류 → 맛보기
- `components/ui/LiveCardBody.tsx` — 단추 + 카드 안쪽 바꾸기 (2D·3D 공용)
- `components/ui/ProjectModal.tsx` — `live`일 때 상세 창에도 맛보기
- `components/sections/ProjectsGallery3D.tsx` — `live`·`paused`, 가운데 카드만 열림, 화면 밖이면 멈춤, 입력창·`data-own-keys` 키 처리
- `components/sections/Projects.tsx` — 스위치 읽기, 2D 그리드에 같은 단추, 상세 창이 떠 있으면 카드 움직임 멈춤
- `__tests__/components/LiveCards.test.tsx` — 2D에서 여섯 맛보기 조작, Esc, 상세 창, 별지도 키가 바깥으로 안 나가는지, 반짝임·밭 시계가 animate일 때만 돌고 다 거두면 멈추는지

## 알려진 한계·확인할 것

- **브라우저에서 직접 보지 않았다**(이 작업에서는 브라우저·GPU를 쓰지 않음). 크롬 157+ 3D에서 확인이 필요하다:
  - 별지도 끌기: 끈 거리를 카드의 레이아웃 폭 기준으로 바꾸므로, 3D에서 카드가 작게·비스듬히 보이면 손가락과 하늘이 1:1로 맞지 않을 수 있다. 캔버스 안 요소의 `setPointerCapture`가 되는지(안 되면 별지도 밖으로 나가면 끌기가 끊김).
  - 별·장기 말·밭 칸처럼 작은 대상(20~22px)을 3D에서 정확히 누를 수 있는지, 포커스 링이 맞는 자리에 보이는지.
  - 입력창 클릭·캐럿·한글 IME 조합, 선택 상자(`<select>`) 펼침 목록이 3D 위치에 맞게 뜨는지.
- 카드 높이 430 안에 맛보기가 들어가도록 어림으로 맞췄다. 레일독(설명 3줄)과 별도리(도식+단추)가 가장 빠듯하다. 글꼴 대체로 넘치면 카드 아래 안내가 잘린다(카드는 `overflow-hidden`).
- 별 위치는 J2000 근삿값이고 도식이다(고유운동·세차 무시). 장기판 한자 말은 시스템 글꼴에 따라 모양이 달라질 수 있다.
- 장기 맛보기는 차람(번갈아 두기) 없이 아무 쪽 차·마나 옮길 수 있는 연습판이다.
- 3D 옆 카드에도 단추가 보이지만 누르면 먼저 가운데로 온다. 열리는 것은 가운데 카드뿐.
- 2D 그리드에서 맛보기를 열면 카드 높이가 바뀌어 같은 줄 카드 높이도 바뀐다.
