# 시안 B — 설계도 공간 (프로토타입)

> **켜는 법**: 빌드 설정 `NEXT_PUBLIC_3D_MODE=space`(B만) 또는 `both`(A+B). 미리보기 빌드(`NEXT_PUBLIC_ALLOW_PROTO=1` 또는 `NEXT_PUBLIC_SHOW_DRAFTS=1`)에서는 주소의 `?proto=space`·`?proto=both`로도 켤 수 있다(README '3D 보기 설정').
> A+B를 함께 켜면 히어로 → 페이지 넘겨주기(위치·속도 연속), 첫 그림 전 배경 막, 페이지에서 일하는 WebGL 캔버스 최대 2개(먼 캔버스는 GPU 자원을 정리, 컨텍스트는 잃게 하지 않음)가 더해진다. 자세한 것은 `PROTO-live-cards.md`의 '합본에서 바뀐 것'.

| | A `live` | B `space` | A+B `both` |
|---|---|---|---|
| 보여 주는 것 | 회랑 카드 안 맛보기 6개 | 3D 히어로 패널 → 평평한 판, 3D 경력 줄 | B 히어로·타임라인 + A 회랑 카드 |
| 비용 | WebGL 1개, 평소 GPU 0 | WebGL 2개, 평소 GPU 0, 페이지 +85vh | 캔버스 3개·컨텍스트 최대 2개, 평소 GPU 0, +85vh |
| 위험 | 3D 안 작은 대상·IME, 카드 높이 빠듯 | 긴 붙박이 스크롤, 첫 화면 실패 시 바뀜이 보임 | 둘 다 + 열자마자 렌더러가 멈추던 문제(수정함, `PROTO-live-cards.md` 참고) |

3D 모드가 `space`·`both`가 아니면 지금 사이트와 똑같다.

## 무엇

- **히어로**: 기존 히어로 내용(진짜 HTML)이 설계도 격자 바닥 위에 선 패널 3장이 된다.
  1. 소개 패널 — 주석 줄, OPEN TO WORK, 헤드라인(h1), 서브카피, CTA 링크
  2. 스택 패널 — 스택 토큰
  3. 성과 패널 — 측정된 성과 3칸(뒤로 기운 계기판)
  - 마우스를 움직이면 카메라가 살짝 돈다(평평해질수록 덜).
  - 스크롤하면(붙박이 구간 = 화면 높이 + 85vh) 카메라가 앞·아래로 다가가고 패널이 한 판으로 평평해진다.
    끝에서는 정면·CSS 1px = 화면 1px(화면이 작으면 다 들어오게 물러남). 3D 바닥 격자는 흐려지고 원래 2D 설계도 격자가 다시 깔린 뒤, 붙박이가 풀려 아래 섹션(소개)으로 이어진다.
- **경력/학력**: 카드 3장이 바닥의 시간 축(빛나는 선) 뒤에 시작 연월 순서로 서 있고, 섹션이 화면을 지나가는 동안 카메라가 시간 축을 따라 옆걸음한다. 내용은 `data/experience.ts` 그대로.
- 프로젝트 3D 회랑은 손대지 않았다.
- **함께 고친 것(플래그와 무관, 모든 방문자에 적용)**: 예전에는 히어로가 `useSearchParams`(?ref 방문 기록) 때문에 정적 HTML에서 통째로 빠져 있었다(`BAILOUT_TO_CLIENT_SIDE_RENDERING`, `out/index.html`에 `<h1>` 0개). 방문 기록만 작은 `VisitTracker`로 떼어 자기 Suspense로 감싸서(Next 문서 use-search-params 'Prerendering' 방식) 이제 히어로 본문이 정적 HTML에 들어간다. `__tests__/build`에 확인 추가.

## 보는 법

```bash
npm ci
NEXT_PUBLIC_3D_MODE=space npm run dev
# 크롬 157+ (HTML-in-Canvas 지원), 창 768×500 이상, '움직임 줄이기' 꺼짐
# http://localhost:3000/
# 또는 미리보기: NEXT_PUBLIC_ALLOW_PROTO=1 npm run dev → http://localhost:3000/?proto=space
```

빌드(`NEXT_PUBLIC_3D_MODE=space npm run build` → `out/`)에서도 같다.
`?no3d`나 다른 브라우저에서는 원래 2D.

## 어떻게

| 파일 | 역할 |
|---|---|
| `lib/blueprintSpace.ts` | 순수 계산: 플래그, 스크롤 진행도, 패널 놓임새(서 있음 ↔ 평평), 카메라(돌리·틸트), 1:1 거리, 그리기 순서, 타임라인 배치 |
| `lib/mat4.ts` | `rotationX` 추가 |
| `components/space/SpaceCanvas.tsx` | 공용 HTML-in-Canvas 엔진 (WebGL2, paint 이벤트, `texElementSubImage2D`, `updateElementGeometry`, 감시 타이머, 컨텍스트 손실, 그리기 버퍼 상한, 필요할 때만 그리기) |
| `components/space/HeroSpace.tsx` | 3D 히어로 (붙박이 구간 + 패널 3장) |
| `components/space/ExperienceSpace.tsx` | 3D 타임라인 |
| `components/space/useSpaceMode.ts` | 켤지 결정(`useSyncExternalStore`) + 오류 경계 |
| `components/sections/heroParts.tsx` | 히어로 내용 조각 — 2D·3D가 같은 글을 쓰게 Hero.tsx에서 꺼냄(2D 마크업은 그대로) |

- 켜지는 조건은 프로젝트 회랑과 같다: 기능 감지(`supportsHtmlInCanvas`) + 가로 768·세로 500 이상 + 움직임 줄이기 꺼짐 + 3D 모드 `space`·`both`. 서버 스냅샷은 언제나 2D라 정적 HTML에는 원래 히어로·타임라인이 그대로 들어간다(JS 없이 읽힘).
- 실패하면(WebGL2 없음, 설정·그리기 중 예외, 렌더 중 예외 → 오류 경계, 컨텍스트 손실, 보였는데 2.5초 안에 첫 그림 없음) 그 섹션만 원래 2D로.
- 그리기: 스크롤·포인터·크기·내용이 바뀔 때만 `requestPaint()`. IntersectionObserver로 화면 밖이면 아예 멈춘다. 그리기 버퍼는 `backingScale`(최대 2배·4백만 픽셀). 많이 작아진 패널만 밉맵, 그 외는 LINEAR(평평할 때 또렷). 비등방 필터가 있으면 8배까지.
- 3D 패널 안에서는 끝없이 도는 애니메이션(깜빡 커서, 핑)을 끈다 — 내용이 바뀔 때마다 텍스처를 다시 올리기 때문. 카운트업(1.3초)은 그대로.
- 키보드·화면 읽기: 패널은 캔버스 안의 진짜 DOM이라 탭 이동·링크·h1이 그대로다. 타임라인은 `list`/`listitem`, 읽는 순서 = 화면 왼쪽→오른쪽(시간순).

## 테스트

- `__tests__/lib/blueprintSpace.test.ts` — 플래그, 진행도, 바닥에 서 있음, 정면·1:1, 작은 화면에서 다 들어옴, 스크롤할수록 앞·아래로, 포인터 영향 범위, 타임라인 순서.
- `__tests__/components/ProtoSpace.test.tsx` — 3D일 때 h1·링크가 캔버스 안 DOM, 컨텍스트 손실·WebGL2 없음 → 2D, 타임라인 시간순·실패 시 2D.
- `__tests__/components/ProtoSpaceOff.test.tsx` — 플래그 없으면 캔버스 없음.

## 알려진 한계 (프로토타입)

- 히어로 3D는 붙박이 구간 때문에 페이지가 85vh 길어진다. 내비의 `#about` 등 앵커는 그대로 동작한다.
- 2D 히어로의 `reveal` 등장 애니메이션·좌측 세로 라벨·스캔라인은 3D에서 뺐다.
- 3D가 실패해 2D로 돌아갈 때 캔버스 안에 있던 포커스는 문서 처음으로 간다(프로젝트 회랑처럼 제목으로 옮기지 않음).
- 터치 기기는 768×500 이상이어도 포인터 틸트가 없다(마우스만). 스크롤 돌리는 그대로 된다.
- 패널 크기: 소개 680px, 스택 320px, 성과 1032px 고정 너비. 글꼴이 늦게 오면 높이가 바뀌는데 ResizeObserver로 다시 그린다.
- 타임라인 카드는 3장뿐이라 옆걸음 폭이 작다.

## 눈으로 확인할 것 (크롬)

1. 3D 모드 `space` 첫 화면: 패널 3장이 바닥 격자 위에 서 있는지(떠 있거나 바닥을 뚫지 않는지), 글자가 읽히는지.
2. 천천히 스크롤: 끝에서 패널이 정면·평평하고 글자가 2D만큼 또렷한지, 2D 격자로 넘어가는 이음매, 붙박이가 풀릴 때 튀지 않는지.
3. 3D 상태에서 탭 키로 CTA 링크까지 가서 포커스 링이 그려진 패널 위치에 맞는지, 클릭이 맞는 자리에서 되는지.
4. 경력 섹션: 카드가 시간 축 뒤에 서 있고 스크롤에 따라 옆걸음하는지.
5. 히어로를 지나 아래로 내려간 뒤 GPU 사용이 0에 가까운지(작업 관리자), 멈춰 있을 때 그리기가 멈추는지.
6. `?no3d`, 좁은 창(<768), 움직임 줄이기 → 원래 2D.
