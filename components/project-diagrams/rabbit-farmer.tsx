// 출처: Seobeomsu/rabbit-farmer(비공개, ui/restructure 브랜치) docs/spec/architecture.md(§1·§3·§4·§7), asmdef들,
// tools/CoreCompat/CoreCompat.csproj, qa/README.md, tools/qa-capture/README.md, qa/visual_gates.py,
// qa/baseline/gates-v1.4.10-cartoon-1080x2400.json (2026-12-07 확인)
import { Arrow, Box, Diagram, Group, Note } from './primitives'

export function FarmerLayers() {
  const d = 'farmer-layers'
  return (
    <Diagram
      id={d}
      height={470}
      title="파머 버니 구조: 엔진과 분리한 순수 C# Core"
      desc="화면(uGUI·TextMesh Pro)은 명령만 보내고, 명령 라우터가 그 상태를 가진 시스템에 넘긴다. 게임 규칙, 시드 난수, 신뢰 시각, 세이브 코덱은 엔진 참조가 없는 RabbitFarmer.Core에 있다. Unity 쪽 Game 어셈블리는 시계·파일 저장·모의 결제 같은 어댑터만 맡는다. Core만 .NET Standard 2.1로 따로 컴파일하는 검사가 있어 엔진 API를 쓰면 빌드가 실패한다."
    >
      <Box x={20} y={14} w={320} h={46} label="화면 (uGUI · TextMesh Pro)" sub={['명령만 보내고, 변경 표시는 프레임마다 확인']} />
      <Arrow d={d} x1={180} y1={60} x2={180} y2={88} label="ICommand" />
      <Group x={6} y={90} w={348} h={226} label="RabbitFarmer.Core — 순수 C#, 엔진 참조 없음" />
      <Box x={20} y={112} w={320} h={40} label="명령 라우터 → 상태를 가진 시스템" sub={['한 상태는 한 시스템만 바꾼다']} tone="signal" />
      <Box x={20} y={164} w={156} h={66} label="시드 난수" sub={['Pcg32 스트림 8개', '상태를 세이브에 저장']} />
      <Box x={184} y={164} w={156} h={66} label="신뢰 시각" sub={['게임은 GameTime만 읽음', '되감기·조작 판정']} />
      <Box x={20} y={240} w={320} h={62} label="세이브 코덱" sub={['SHA-256 확인 · 백업 1벌 · 손상본 격리', '읽은 뒤 값 정리(범위·음수·NaN)']} />
      <Arrow d={d} x1={180} y1={346} x2={180} y2={318} label="Core만 참조" />
      <Box x={20} y={348} w={320} h={52} label="RabbitFarmer.Game — Unity 어댑터" sub={['UnityClock · FileSaveStore · MockIapService']} />
      <Box x={20} y={414} w={320} h={44} label="CoreCompat 검사" sub={['Core만 netstandard2.1로 컴파일 → 엔진 API면 실패']} tone="amber" />
      <Note x={180} y={466} anchor="middle">EditMode 테스트도 Core만 참조한다</Note>
    </Diagram>
  )
}

export function FarmerQaGate() {
  const d = 'farmer-qa'
  return (
    <Diagram
      id={d}
      height={420}
      title="시각 QA 게이트: 캡처 99장을 자동으로 잰다"
      desc="QA용 개발 빌드를 고정 시계·고정 시드의 결정론 모드로 실행해 1080×2400 화면 99장을 캡처하고, 캡처마다 UI 요소의 위치·색·글자 크기·글리프 수를 담은 정보 파일을 함께 남긴다. visual_gates.py가 글자 대비, 안전 영역 침범, 글자가 비어 있는 라벨, 요소 겹침, 두 번 실행한 결과의 유사도(SSIM) 등을 재고, 막는 항목이 하나라도 실패하면 종료 코드 1과 실패 부분을 잘라 낸 보고서를 낸다."
    >
      <Box x={20} y={14} w={320} h={50} label="QA 빌드 · 결정론 모드" sub={['고정 시계 · 고정 시드']} />
      <Arrow d={d} x1={180} y1={64} x2={180} y2={88} />
      <Box x={20} y={90} w={320} h={50} label="캡처 99장 · 1080×2400" sub={['PNG + UI 정보(위치·색·글자 크기·글리프 수)']} />
      <Arrow d={d} x1={180} y1={140} x2={180} y2={164} />
      <Box
        x={20}
        y={166}
        w={320}
        h={96}
        label="visual_gates.py"
        sub={['글자 대비 4.5:1 (큰 글자 3:1)', '안전 영역 침범 0 · 빈 라벨 0 · 겹침 0', '두 번 실행 SSIM ≥ 0.98']}
        tone="signal"
      />
      <Arrow d={d} x1={120} y1={262} x2={95} y2={300} />
      <Arrow d={d} x1={240} y1={262} x2={265} y2={300} />
      <Box x={10} y={302} w={165} h={56} label="통과" sub={['머지 진행']} />
      <Box x={185} y={302} w={165} h={56} label="실패" sub={['종료 코드 1 · 잘라 낸 보고서']} tone="amber" />
      <Note x={180} y={392} anchor="middle">CI가 아니라 머지 전에 돌리는 로컬 게이트</Note>
    </Diagram>
  )
}
