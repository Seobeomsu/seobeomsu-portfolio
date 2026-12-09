// 출처: Seobeomsu/byeoltokki(비공개, gh api 읽기) open-next.config.ts·wrangler.jsonc·workers/index.ts·workers/hosts.ts·src/lib/guides.ts·
// src/lib/site.ts·src/app/api/juso/route.ts·src/lib/juso/{juso,fieldMapping,presets}.ts, src/lib/janggi/*, workers/janggi-room.ts (2026-12-07 확인)
import { Arrow, Box, Diagram, Group, Note } from './primitives'

export function ByeoltokkiWorker() {
  const d = 'byeoltokki-worker'
  return (
    <Diagram
      id={d}
      height={440}
      title="별토끼: 전 페이지 SSG를 Cloudflare Worker 하나로"
      desc="도구 라우트 13종과 eumyang·juso·tips 세 갈래의 마크다운 가이드를 next build에서 전부 프리렌더하고, @opennextjs/cloudflare로 Worker 하나에 올린다. Worker 앞단의 호스트 분기가 janggi 하위 도메인 요청을 /janggi로 내부 재작성한다. 같은 Worker 안에 정적 자산, 주소 API 프록시 라우트, 장기 방용 Durable Object가 있다."
    >
      <Box x={10} y={14} w={165} h={52} label="마크다운 가이드" sub={['eumyang · juso · tips']} />
      <Box x={185} y={14} w={165} h={52} label="도구 라우트" sub={['13종 (게임 2종 포함)']} />
      <Arrow d={d} x1={92} y1={66} x2={140} y2={94} />
      <Arrow d={d} x1={268} y1={66} x2={220} y2={94} />
      <Box x={20} y={96} w={320} h={50} label="next build — 전 페이지 SSG" sub={['마크다운 → HTML · 목차 · FAQ 접기']} tone="signal" />
      <Arrow d={d} x1={180} y1={146} x2={180} y2={176} label="@opennextjs/cloudflare" />
      <Group x={6} y={178} w={348} h={176} label="Cloudflare Worker 하나" />
      <Box x={20} y={200} w={320} h={46} label="호스트 분기 (순수 함수)" sub={['janggi.* 의 / → /janggi 로 내부 재작성']} />
      <Arrow d={d} x1={70} y1={246} x2={70} y2={270} />
      <Arrow d={d} x1={180} y1={246} x2={180} y2={270} />
      <Arrow d={d} x1={290} y1={246} x2={290} y2={270} />
      <Box x={16} y={272} w={106} h={66} label="정적 자산" sub={['프리렌더', 'HTML']} />
      <Box x={128} y={272} w={104} h={66} label="/api/juso" sub={['주소 API', '프록시']} />
      <Box x={238} y={272} w={106} h={66} label="장기 방" sub={['Durable', 'Object']} />
      <Arrow d={d} x1={92} y1={384} x2={92} y2={358} label="요청" />
      <Arrow d={d} x1={268} y1={384} x2={268} y2={358} label="요청" />
      <Box x={10} y={386} w={165} h={40} label="byeoltokki.com" />
      <Box x={185} y={386} w={165} h={40} label="janggi.byeoltokki.com" />
    </Diagram>
  )
}

export function ByeoltokkiJusobox() {
  const d = 'byeoltokki-juso'
  const steps: { label: string; sub: string; tone?: 'signal' | 'amber' }[] = [
    { label: '주소박스 화면', sub: '한글 주소 검색어 입력' },
    { label: '서버 라우트 /api/juso', sub: 'API 키는 서버에만 · 6초 넘으면 중단', tone: 'signal' },
    { label: '행안부 영문주소 API', sub: '영문 주소 후보 목록' },
    { label: '응답 정규화', sub: '실패는 400·502·503·504로 구분 · 성공만 캐시' },
    { label: '칸별 매핑 (순수 함수)', sub: 'Line 1 · Line 2 · City · State · ZIP', tone: 'signal' },
    { label: '쇼핑몰 프리셋', sub: '사이트마다 다른 칸 이름으로 바꿔 보여 줌', tone: 'amber' },
  ]
  const top = 14
  const h = 46
  const gap = 18
  return (
    <Diagram
      id={d}
      height={top + steps.length * (h + gap) + 6}
      title="주소박스 요청 흐름: 한글 주소 → 해외 결제용 영문 주소"
      desc="화면이 검색어를 서버 라우트로 보내면, 라우트가 API 키를 숨긴 채 6초 제한으로 행안부 영문주소 API를 부른다. 실패 원인을 상태 코드로 나눠 돌려주고 성공 응답만 캐시한다. 화면에서는 순수 함수가 결과를 해외 결제 양식의 칸별로 나누고, 쇼핑몰 프리셋이 사이트마다 다른 칸 이름으로 바꿔 보여 준다."
    >
      {steps.map((s, i) => {
        const y = top + i * (h + gap)
        return (
          <g key={s.label}>
            <Box x={20} y={y} w={320} h={h} label={s.label} sub={[s.sub]} tone={s.tone} />
            {i < steps.length - 1 && <Arrow d={d} x1={180} y1={y + h} x2={180} y2={y + h + gap - 2} />}
          </g>
        )
      })}
    </Diagram>
  )
}

export function JanggiEngine() {
  const d = 'janggi-engine'
  return (
    <Diagram
      id={d}
      height={330}
      title="증강장기 엔진: 증강을 규칙 플래그로 접어 넣기"
      desc="선택한 증강 카드와 표준 장기 규칙을 foldRules가 하나의 Rules 값으로 접는다. 행마 생성과 AI 탐색이 같은 Rules를 읽으므로 사람이 둘 수 있는 수와 AI가 고려하는 수가 어긋나지 않는다. AI는 알파베타 탐색(기본 3수, 기물이 적은 종반 4수)에 잡는 수만 더 보는 정지 탐색을 더했다."
    >
      <Box x={10} y={14} w={165} h={52} label="선택한 증강" sub={['3티어 20종']} />
      <Box x={185} y={14} w={165} h={52} label="표준 장기 규칙" sub={['대한장기협회 규정 대조']} />
      <Arrow d={d} x1={92} y1={66} x2={140} y2={98} />
      <Arrow d={d} x1={268} y1={66} x2={220} y2={98} />
      <Box x={60} y={100} w={240} h={50} label="foldRules" sub={['증강 → Rules 플래그']} tone="signal" />
      <Arrow d={d} x1={130} y1={150} x2={95} y2={194} />
      <Arrow d={d} x1={230} y1={150} x2={265} y2={194} />
      <Note x={180} y={176} anchor="middle">같은 Rules</Note>
      <Box x={10} y={196} w={165} h={66} label="행마 생성" sub={['movesFor(판, 위치, rules)', '사람의 수 검증']} />
      <Box x={185} y={196} w={165} h={66} label="AI 탐색" sub={['알파베타 3수 · 종반 4수', '+ 정지 탐색']} />
      <Note x={180} y={296} anchor="middle" tone="amber">규칙이 한 곳에만 있어 사람과 AI가 어긋나지 않는다</Note>
    </Diagram>
  )
}

export function JanggiRoom() {
  const d = 'janggi-room'
  return (
    <Diagram
      id={d}
      height={420}
      title="친구 대국: 방 하나 = Durable Object 하나"
      desc="두 플레이어가 6자리 방 코드로 Worker에 접속한다. Worker는 방 생성·접속 빈도를 제한하고 Origin을 확인한 뒤 웹소켓을 그 방의 Durable Object로 넘긴다. Durable Object가 판 상태를 소유하고, 순수 함수 reduce가 이벤트를 받아 다음 상태와 보낼 메시지·타이머를 돌려준다. 증강 비공개 선택 30초, 한 수 90초, 재접속 60초 타이머가 있고, 끝난 방은 저장소를 비운다."
    >
      <Box x={10} y={14} w={165} h={46} label="플레이어 A" sub={['브라우저']} />
      <Box x={185} y={14} w={165} h={46} label="플레이어 B" sub={['6자리 방 코드']} />
      <Arrow d={d} x1={92} y1={60} x2={140} y2={92} both />
      <Arrow d={d} x1={268} y1={60} x2={220} y2={92} both />
      <Box x={20} y={94} w={320} h={52} label="Worker 입구" sub={['방 생성·접속 빈도 제한 · Origin 확인']} />
      <Arrow d={d} x1={180} y1={146} x2={180} y2={176} label="웹소켓 넘김" />
      <Group x={6} y={178} w={348} h={176} label="장기 방 Durable Object (방마다 하나)" />
      <Box x={20} y={200} w={320} h={50} label="판 상태 소유" sub={['저장소 + 알람 · 순서 번호로 늦은 수 거절']} tone="signal" />
      <Arrow d={d} x1={180} y1={250} x2={180} y2={268} />
      <Box x={20} y={270} w={320} h={70} label="reduce(방, 이벤트)" sub={['→ 다음 상태 + 보낼 메시지 · 타이머 · 닫기', '대기 → 증강 선택 → 대국 → 종료']} />
      <Box x={20} y={366} w={320} h={44} label="타이머" sub={['증강 비공개 선택 30초 · 한 수 90초 · 재접속 60초']} tone="amber" />
    </Diagram>
  )
}
