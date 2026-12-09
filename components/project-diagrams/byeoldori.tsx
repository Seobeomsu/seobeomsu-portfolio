// 출처: Astronomy-Software/Byeoldori_Server README·docker-compose.oci.yml·docker-compose.bluegreen.yml·scripts/deploy-bluegreen.sh·
// scripts/backup.sh·forecast/*, Byeoldori_App data/di/NetworkModule.kt·eduprogram/EduEngine.kt·StellariumController.kt·AppBridge.kt,
// Byeoldori_Web package.json·src/app/api/[...path]/route.ts (2026-12-07 확인)
import { Arrow, Box, Diagram, Group, Note } from './primitives'

export function ByeoldoriArchitecture() {
  const d = 'byeoldori-arch'
  return (
    <Diagram
      id={d}
      height={430}
      title="별도리 시스템 구성"
      desc="안드로이드 앱(Kotlin·Compose)과 Next.js 웹(Cloudflare Workers, 같은 출처 프록시)이 Spring Boot 서버의 REST API를 쓴다. 서버는 Oracle Cloud VM의 Docker Compose에서 nginx 뒤 블루·그린 두 벌로 돌고, 기상청 API에서 예보를 주기적으로 수집한다. MySQL에는 회원·커뮤니티·일정·관측지, MongoDB에는 교육 프로그램과 퀴즈, Redis에는 캐시와 예보 격자 스냅샷을 둔다. 매일 DB와 업로드 파일을 백업한다."
    >
      <Box x={8} y={14} w={108} h={52} label="Android 앱" sub={['Kotlin · Compose']} />
      <Box x={126} y={14} w={108} h={52} label="웹 (Workers)" sub={['Next.js']} />
      <Box x={244} y={14} w={108} h={52} label="기상청 API" sub={['초단기·단기·중기']} dashed />
      <Arrow d={d} x1={62} y1={66} x2={110} y2={124} label="REST·JWT" lx={-52} ly={-4} />
      <Arrow d={d} x1={180} y1={66} x2={180} y2={124} label="/api 프록시" ly={-4} />
      <Arrow d={d} x1={298} y1={66} x2={250} y2={124} label="주기 수집" lx={4} ly={-4} />
      <Group x={6} y={98} w={348} h={262} label="Oracle Cloud VM · Docker Compose" />
      <Box x={20} y={126} w={320} h={40} label="nginx" sub={['블루 ↔ 그린 전환 (헬스·예보 준비 확인 뒤)']} />
      <Arrow d={d} x1={180} y1={166} x2={180} y2={182} />
      <Box x={20} y={184} w={320} h={52} label="Spring Boot 서버 (Kotlin)" sub={['회원 · 커뮤니티 · 교육 · 예보 · 관측지']} tone="signal" />
      <Arrow d={d} x1={70} y1={236} x2={70} y2={262} />
      <Arrow d={d} x1={180} y1={236} x2={180} y2={262} />
      <Arrow d={d} x1={290} y1={236} x2={290} y2={262} />
      <Box x={18} y={264} w={104} h={80} label="MySQL" sub={['회원·커뮤니티', '일정·관측지']} />
      <Box x={128} y={264} w={104} h={80} label="MongoDB" sub={['교육 프로그램', '퀴즈']} />
      <Box x={238} y={264} w={104} h={80} label="Redis" sub={['캐시', '예보 스냅샷']} />
      <Arrow d={d} x1={180} y1={360} x2={180} y2={376} dashed />
      <Box x={40} y={378} w={280} h={40} label="매일 백업" sub={['MySQL · MongoDB · 업로드 파일 + 신선도 점검']} tone="amber" />
    </Diagram>
  )
}

export function ByeoldoriEduEngine() {
  const d = 'byeoldori-edu'
  return (
    <Diagram
      id={d}
      height={400}
      title="EduEngine: JSON 교육 시나리오를 실행하는 엔진"
      desc="교육 프로그램 JSON(init과 scenario의 단계 목록)을 서버 파일 URL에서 내려받아 EduEngine이 읽는다. 엔진은 Loading, Ready, Started, Ended 상태를 오가며 단계마다 대사와 표정은 Live2D 캐릭터로, 카메라·천체·시야 지시는 StellariumController로 보낸다. 컨트롤러는 WebView 속 Stellarium Web을 자바스크립트로 조작한다."
    >
      <Box x={30} y={10} w={300} h={58} label="교육 프로그램 JSON" sub={['init + scenario[ steps ]', '단계 = live2d · sky · duration']} />
      <Arrow d={d} x1={180} y1={68} x2={180} y2={102} label="파일 URL에서 내려받기" />
      <Box x={30} y={104} w={300} h={52} label="EduEngine" sub={['Loading → Ready → Started → Ended']} tone="signal" />
      <Arrow d={d} x1={120} y1={156} x2={95} y2={200} />
      <Arrow d={d} x1={240} y1={156} x2={265} y2={200} />
      <Note x={180} y={180} anchor="middle">단계마다</Note>
      <Box x={8} y={202} w={152} h={56} label="Live2D 캐릭터" sub={['대사 · 표정 (live2d)']} />
      <Box x={170} y={202} w={182} h={56} label="StellariumController" sub={['카메라·천체·시야 (sky)']} />
      <Arrow d={d} x1={266} y1={258} x2={266} y2={292} label="JS 호출" lx={-52} />
      <Box x={150} y={294} w={196} h={56} label="WebView · Stellarium Web" sub={['앱 안 로컬 서버로 띄움']} />
      <Arrow d={d} x1={150} y1={322} x2={110} y2={322} />
      <Box x={14} y={300} w={94} h={44} label="AppBridge" sub={['JS → 앱 메시지']} />
      <Note x={180} y={380} anchor="middle" tone="amber">진행: duration 타이머 또는 이전·다음 버튼</Note>
    </Diagram>
  )
}
