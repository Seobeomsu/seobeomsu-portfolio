/**
 * 프로젝트 상세 페이지(/projects/<id>/) 문안.
 *
 * ⚠ DRAFT — 전부 사용자 확인 전 초안이다(2026-12-07 작성, 2026-12-08 읽기 쉽게 다듬음). draft: true인 항목은 카드의 draft와 같은 규칙으로
 *   개발 서버·NEXT_PUBLIC_SHOW_DRAFTS=1 미리보기 빌드에서만 페이지가 생기고, 배포 빌드에서는 페이지도 링크도 빠진다.
 *
 * 원칙 (README '내용 원칙'과 같음)
 * - 저장소 코드·문서와 라이브 사이트에서 확인한 사실만 쓴다. 각 절 위에 출처를 주석으로 남긴다.
 * - 결과(수치)는 카드(data/projects.ts)에 이미 있는 값만 쓴다 — __tests__/data/projectDetails.test.ts가 확인한다.
 *   '한눈에'의 결과 줄도 같다.
 * - 공개 저장소다: 비밀값·개인 연락처·수익/방문자 수치·운영(docs/ops) 자료는 넣지 않는다.
 *
 * 읽는 사람 셋(채용 담당자 · 백엔드 면접관 · 개발자가 아닌 사람)을 위한 규칙 (2026-12-08)
 * - 맨 위 '한눈에' 상자: 무엇 / 내 역할 / 결과 세 줄.
 * - 문단은 4문장 이하. 전문 용어는 페이지에서 처음 나올 때 괄호로 짧게 풀어 쓴다(풀이는 일반 정의일 뿐, 새 사실이 아니다).
 * - 순서는 문제(background) → 해결(design) → 결과(results).
 * - 확인되지 않은 주장은 todo/glanceTodo/resultsTodo에 'TODO(확인 필요)'로 남긴다. 초안(draft)에서만 화면에 보이고,
 *   draft가 빠지는 배포 빌드에는 나가지 않는다. 카드 문구와 어긋나는 곳은 docs/detail-conflicts.md에 모았다(카드는 그대로).
 */

import { allProjects, projects, SHOW_DRAFTS } from './projects'

/** components/project-diagrams/index.tsx 의 그림 이름 */
export type DiagramId =
  | 'byeoldori-architecture'
  | 'byeoldori-edu-engine'
  | 'byeoltokki-worker'
  | 'byeoltokki-jusobox'
  | 'janggi-engine'
  | 'janggi-room'
  | 'farmer-layers'
  | 'farmer-qa-gate'
  | 'lucky-publish'
  | 'lucky-dm'
  | 'raildock-files'
  | 'raildock-origin'

export interface DetailStep {
  /** 단계 제목 (예: "1. 파일 전송과 데이터 처리를 나눈다") */
  title: string
  /** 문단들 (각 4문장 이하) */
  body: string[]
  /** 이 단계 바로 뒤에 넣을 그림 */
  diagram?: DiagramId
  /** 이 단계와 관련해 확인되지 않은 주장 — 초안에서만 'TODO(확인 필요)'로 보인다 */
  todo?: string[]
}

/** 맨 위 '한눈에' 상자 — 세 줄 */
export interface Glance {
  /** 무엇 (개발자가 아닌 사람도 알아듣게) */
  what: string
  /** 내 역할 */
  role: string
  /** 결과 — 수치는 카드와 동일 */
  result: string
}

export interface ProjectDetail {
  /** data/projects.ts 의 id와 같아야 한다 */
  id: string
  /** 사용자 확인 전 초안 */
  draft: boolean
  /** 한 줄 요약 (메타 설명에도 쓴다) */
  summary: string
  /** 한눈에: 무엇 / 내 역할 / 결과 */
  glance: Glance
  /** '한눈에'와 관련해 확인되지 않은 주장 (초안에서만 보임) */
  glanceTodo?: string[]
  /** 배경/문제 */
  background: string[]
  /** 설계와 해결 — 단계별 */
  design: DetailStep[]
  /** 결과 — 수치는 카드와 동일 */
  results: string[]
  /** 결과와 관련해 확인되지 않은 주장 (초안에서만 보임) */
  resultsTodo?: string[]
  /** 기술 스택 (영역별) */
  stack: { area: string; items: string[] }[]
  /** 링크 */
  links: { label: string; url: string }[]
  /** 링크 옆에 붙일 설명 (예: 저장소 비공개) */
  linkNote?: string
}

export const projectDetails: ProjectDetail[] = [
  // ───────────────────────────────────────────────────────────────
  // 별도리 — 출처: 공개 저장소 Astronomy-Software/Byeoldori_App·Byeoldori_Server·Byeoldori_Web (기본 브랜치 HEAD, 2026-12-07),
  // byeoldori.com. 팀장·졸업작품은 카드(사용자 제공 이력) 기준.
  // 카드의 "평균 30~80단계", "약 20개 제어 API", "약 22만 셀", "O(1)"은 저장소에서 그대로 확인되지 않아 여기서는 쓰지 않는다
  // → TODO(확인 필요): 사용자에게 근거 확인. 화면에는 해당 단계의 todo로 표시한다.
  // ───────────────────────────────────────────────────────────────
  {
    id: 'byeoldori',
    draft: true,
    // 출처: 카드 description·story, Byeoldori_App eduprogram/EduEngine.kt
    summary:
      '천체관측 교육 콘텐츠를 코드가 아니라 JSON 데이터로 정의하고 실행 엔진이 해석하게 만든 졸업작품을, 졸업 뒤 웹 서비스로 운영하며 안정성을 다진 프로젝트.',
    // 출처: 카드 subtitle·description·story·achievement (사용자 제공 이력)
    glance: {
      what: '별지도에서 실제 하늘을 보며 캐릭터의 안내로 천체관측을 배우는 교육 서비스 (Android 앱 · 서버 · 웹). 충북대학교 졸업작품.',
      role: '팀장. 교육 시나리오를 데이터로 실행하는 엔진 구조를 설계했고, 졸업 뒤 운영 단계의 안정화(재시도·백업·무중단 배포)를 이어 갔습니다.',
      result: '교육 흐름을 데이터(JSON)로 처리해 앱 업데이트 없이 콘텐츠 추가 · 졸업 후 웹 서비스(byeoldori.com)로 운영 중',
    },
    glanceTodo: ['개발 3인(사용자 답, 2026-12-09). 내가 직접 구현한 범위를 더 적을지 사용자 확인.'],
    // 출처: Server README(도메인 구성), App EduEngine.kt(live2d·sky), Web 라우트(별지도·커뮤니티·교육 편집기/플레이어), 카드 story
    background: [
      '별도리는 Android 앱, Kotlin Spring Boot 서버, Next.js 웹으로 이루어진 천체관측 교육 서비스입니다. 사용자는 별지도에서 실제 하늘을 보며 캐릭터의 안내를 따라 관측을 배웁니다. 관측지·일정·커뮤니티 기능도 함께 씁니다.',
      '처음에는 교육 콘텐츠를 화면 코드로 직접 만들었습니다. 그러다 보니 수업 하나를 고치거나 늘릴 때마다 앱 코드를 고치고 다시 배포해야 했습니다. 기능이 늘수록 유지보수가 어려워지는 구조의 문제였습니다.',
      '졸업 뒤 실제 서비스로 운영하면서는 다른 문제가 생겼습니다. 기상청 API가 혼잡하면 예보 수집이 빠졌고, 서버 한 대에 배포하는 동안에는 서비스가 멈췄습니다. 데이터를 잃었을 때 되돌릴 방법도 필요했습니다.',
    ],
    design: [
      {
        // 출처: Server README·docker-compose.oci.yml, App data/di/NetworkModule.kt, Web src/app/api/[...path]/route.ts·package.json
        title: '1. 전체 구성',
        body: [
          '앱은 Retrofit(안드로이드용 HTTP 클라이언트)으로 서버의 REST API를 부릅니다. 토큰 갱신은 인터셉터와 Authenticator가 맡습니다(JWT 액세스·리프레시 토큰 — JWT는 서버가 서명해 준 로그인 증표). 웹은 Cloudflare Workers(사용자와 가까운 곳에서 코드를 돌리는 서버리스 환경)에서 돌고, 같은 출처의 /api 프록시(중계 경로)로 서버를 부릅니다.',
          '서버는 Oracle Cloud VM 한 대에서 Docker Compose(여러 컨테이너를 설정 파일 하나로 함께 띄우는 도구)로 돕니다. 저장소는 용도별로 나눴습니다. 회원·커뮤니티·일정·관측지는 MySQL(Flyway로 스키마 변경 이력 관리), 구조가 자주 바뀌는 교육 프로그램과 퀴즈는 MongoDB(문서형 DB), 캐시와 예보 격자 스냅샷은 Redis(메모리 저장소)에 둡니다.',
        ],
        diagram: 'byeoldori-architecture',
      },
      {
        // 출처: App eduprogram/EduEngine.kt, EduViewModel.openProgram, JsonLoader.loadFromUrl, assets/edu/test.json
        title: '2. 교육 시나리오를 데이터로 — EduEngine',
        body: [
          '수업을 코드 대신 JSON(구조를 가진 텍스트 데이터)으로 정의했습니다. init에는 프로그램 제목·시야·카메라 방향·표시 옵션을, scenario에는 단계 목록을 둡니다. 각 단계는 캐릭터 대사·표정(live2d), 하늘 지시(sky: 카메라 방향, 시야, 천체 선택, 적경·적위, 확대), 머무는 시간(duration)으로 이루어집니다.',
          '앱은 이 JSON을 서버의 파일 URL에서 내려받아 EduEngine에 넘깁니다. 엔진은 Loading → Ready → Started → Ended를 오가는 작은 상태 기계(정해진 상태 사이만 옮겨 다니는 구조)입니다. 단계마다 대사는 Live2D 캐릭터로, 하늘 지시는 별지도 컨트롤러로 보냅니다. 자동 재생이면 duration 타이머로, 아니면 이전·다음 버튼으로 넘어갑니다.',
          '덕분에 수업을 추가하거나 고칠 때 앱을 다시 배포하지 않아도 됩니다.',
        ],
        diagram: 'byeoldori-edu-engine',
      },
      {
        // 출처: App StellariumController.kt(공개 제어 함수 18개, evaluateJavascript), AppBridge.kt(JS→앱 메시지 5종), StellariumServer.kt
        title: '3. 별지도 — Stellarium Web을 앱 안에서 조종하기',
        body: [
          '별지도는 Stellarium Web(브라우저용 천체 시뮬레이터)을 앱 자산에서 로컬 서버로 띄워 WebView(앱 안의 브라우저 화면)에 올렸습니다. StellariumController의 제어 함수 18개가 자바스크립트를 호출해 카메라·천체 선택·시야를 바꾸고, 반대 방향은 AppBridge가 JS → 앱 메시지 5종으로 받습니다. 교육 엔진은 이 컨트롤러만 알면 되므로, 별지도 구현을 바꿔도 시나리오 형식은 그대로입니다.',
        ],
        todo: [
          "카드의 '약 20개 제어 API' — 저장소에서 센 공개 제어 함수는 18개(+ JS → 앱 메시지 5종)입니다. 어느 숫자를 쓸지 확인 필요.",
          "별지도의 천체 수('천체 약 10만')는 근거를 찾지 못해 쓰지 않았습니다.",
        ],
      },
      {
        // 출처: Web src/types/education.ts·src/lib/education-engine.ts(executeStep), Server education/program/domain/EducationProgram.kt·
        // QuizSteps.kt·LegacyEducationMigration.kt
        title: '4. 웹으로 넓히며 형식을 다듬기',
        body: [
          '웹 서비스에서는 교육 형식을 평평한 단계 목록(steps[])과 타입이 있는 단계로 정리했습니다. 단계 타입은 카메라 이동, 바라보기, 별 강조, 선 긋기, 글·이미지 표시, 시각 설정, 별자리 표시, 대기, 묶음, 퀴즈 등입니다. 프로그램은 MongoDB에 형식 버전과 상태(초안·미리보기·공개)를 함께 저장하고, 예전 JSON 파일은 마이그레이션(옛 형식 데이터를 새 형식으로 옮기는 작업)으로 옮겼습니다. 웹에는 이 형식을 쓰는 교육 프로그램 편집기와 플레이어가 있습니다.',
        ],
      },
      {
        // 출처: Server forecast/scheduler/GridForecastScheduler.kt, utils/forecasts/GridDataParser.kt(149×253),
        // service/UltraGridForecastService.kt, GridCellLookup.kt, forecast/snapshot/ForecastSnapshotStore.kt
        title: '5. 기상청 예보 격자를 메모리에서 바로 읽기',
        body: [
          '관측 가능 여부는 위치별 날씨 예보에 달려 있습니다. 서버는 기상청 초단기예보를 10분마다 수집해 149×253 격자를 예보 시각별로 메모리에 들고 있습니다. 새 데이터가 오면 새 맵을 다 만든 뒤 참조를 한 번에 바꿔, 읽는 쪽이 반쯤 바뀐 중간 상태를 보지 않게 했습니다.',
          '조회는 좌표를 격자 칸으로 바꿔 배열을 바로 읽습니다. 그 칸이 비어 있으면 5칸(25km) 안에서 가장 가까운 칸을 씁니다. 격자는 Redis에 스냅샷으로도 남겨, 새 컨테이너가 떠도 바로 응답할 수 있습니다.',
        ],
        todo: [
          "카드의 '약 22만 셀'·'O(1)로 조회' — 149×253 격자에 예보 시각 수를 곱한 값인지 근거 확인 필요. 빈 칸이면 주변 칸을 찾는 경우도 있어 'O(1)' 표현도 확인 필요.",
        ],
      },
      {
        // 출처: Server forecast 재시도 설정(retryDelayMillis), KmaLoadGovernor, KmaRetryBudget, KmaCallCircuit·KmaReachability,
        // ShortGridForecastService.refillMissing
        title: '6. 기상청 API가 혼잡할 때',
        body: [
          '연결이 실패하면 지수 백오프(실패할 때마다 기다리는 시간을 두 배로 늘려 다시 시도하는 방식)로 재시도합니다. 60초에서 시작해 최대 30분까지 기다립니다. 혼잡이 감지되면 동시 요청 수를 절반으로 줄이고, 수집 주기마다 재전송 예산을 둡니다. 계속 실패하면 그 주기를 일찍 끝내고, 다음 주기 전에는 확인 요청 하나만 보냅니다.',
          '빠진 시각은 따로 메웁니다. 단기예보는 정기 수집 1시간·2시간 뒤에 빠진 시각만 다시 요청하고, 초단기예보는 빠진 시각에 이전 값을 유지합니다.',
        ],
      },
      {
        // 출처: Server scripts/backup.sh·install-backup-cron.sh·check-backup-freshness.sh, .github/workflows/backup-check.yml·uptime.yml·deploy.yml,
        // scripts/deploy-bluegreen.sh·docker-compose.bluegreen.yml·rollback-previous.sh, scripts/tests/, README 복원 절차·복원 연습 기록
        title: '7. 무중단 배포와 백업',
        body: [
          '배포는 블루(8080)·그린(8081) 두 벌로 하는 블루그린 방식(새 버전을 옆에 띄워 확인한 뒤 트래픽을 넘기는 방식)입니다. 새 쪽이 헬스 체크와 "예보 격자 준비 완료" 확인을 모두 통과해야 nginx(앞단 웹 서버)의 업스트림을 바꾸고, 실패하면 기존 쪽을 그대로 둡니다. 이전 버전으로 되돌리는 스크립트도 있고, 배포 스크립트들은 테스트로 검증합니다.',
          '매일 새벽 MySQL·MongoDB·업로드 파일을 백업하고 체크섬(파일이 온전한지 확인하는 값)을 남깁니다. 별도 워크플로가 매일 백업 신선도를 확인해, 26시간 안에 완전한 백업이 없으면 알립니다. README에는 복원 절차와 임시 컨테이너로 실제 복원해 본 기록을 남겼습니다.',
          '서비스 상태는 15분마다 점검하고 Prometheus·Grafana·Loki(지표 수집·대시보드·로그 수집 도구)로 지켜봅니다.',
        ],
      },
    ],
    // 출처: 카드 achievement. "평균 30~80단계"는 저장소에서 확인되지 않아 뺐다 — TODO(확인 필요)
    results: [
      '교육 흐름을 데이터(JSON) 기반으로 처리 — 앱 업데이트 없이 콘텐츠 추가 가능',
      '졸업 후 웹 서비스(byeoldori.com)로 운영 중',
    ],
    resultsTodo: ["카드의 '평균 30~80단계에 이르는 교육 흐름'은 저장소에서 확인되지 않아 결과에 쓰지 않았습니다. 근거 확인 필요."],
    // 출처: 카드 stacks, Server README·build 설정, App NetworkModule.kt, Web package.json, docker-compose.monitoring.yml
    stack: [
      { area: '앱', items: ['Kotlin', 'Jetpack Compose', 'Retrofit · OkHttp', 'WebView (Stellarium Web)', 'Live2D'] },
      { area: '서버', items: ['Kotlin', 'Spring Boot', 'MySQL (Flyway)', 'MongoDB', 'Redis', 'JWT'] },
      { area: '웹', items: ['Next.js', 'Cloudflare Workers'] },
      { area: '운영', items: ['Oracle Cloud', 'Docker Compose', 'nginx 블루그린', 'GitHub Actions', 'Prometheus · Grafana · Loki'] },
    ],
    links: [
      { label: 'byeoldori.com', url: 'https://byeoldori.com' },
      { label: 'Byeoldori_App', url: 'https://github.com/Astronomy-Software/Byeoldori_App' },
      { label: 'Byeoldori_Server', url: 'https://github.com/Astronomy-Software/Byeoldori_Server' },
      { label: 'Byeoldori_Web', url: 'https://github.com/Astronomy-Software/Byeoldori_Web' },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 별토끼 — 출처: 비공개 저장소 Seobeomsu/byeoltokki main(gh api 읽기 전용, 2026-12-07) src/lib/site.ts·src/lib/guides.ts·
  // open-next.config.ts·wrangler.jsonc·workers/hosts.ts·src/app/api/juso/route.ts·src/lib/juso/*·src/lib/eumyang/*·커밋 기록,
  // byeoltokki.com sitemap.xml(curl). docs/ops(GA4·Search Console·광고) 자료는 쓰지 않는다.
  // ───────────────────────────────────────────────────────────────
  {
    id: 'byeoltokki',
    draft: true,
    // 출처: 카드 description·story
    summary:
      '흩어지기 쉬운 생활 도구와 가이드 글을 Next.js 앱 하나에 모아 전부 빌드 때 프리렌더하고, Cloudflare Worker 하나로 운영하는 사이트.',
    // 출처: 카드 description·achievement, type(개인)
    glance: {
      what: '음양력 변환기, 주소박스(한글 주소 → 해외결제용 영문 주소) 등 생활 도구 13종과 가이드 글을 한 도메인에 모은 사이트 (byeoltokki.com).',
      role: '개인 프로젝트 — 기획·개발·배포·운영.',
      result: '도구 13종 · 가이드 글 62편(사이트맵 URL 92개) · 1차 자료 대조로 음양력 글 18곳 정정',
    },
    // 출처: 카드 description, src/lib/site.ts(TOOLS 13개), 기존 Vercel 주소(라이브 308 확인)
    background: [
      '별토끼는 음양력 변환기, 주소박스, 비밀번호·아이디 생성기, 나이 계산기, D-Day, 글자수 세기, 더치페이, 단위 변환기, QR코드 생성기 등 도구 13종(게임 2종 포함)과 가이드 글을 한 도메인에 모은 사이트입니다.',
      '처음에는 주소박스와 음양력 변환기가 각각 따로 배포된 사이트였습니다. 도구마다 사이트를 두면 도메인·배포·검색 색인이 흩어지고, 도구가 늘수록 관리할 곳도 늘어납니다.',
      '도구마다 고유한 위험도 있었습니다. 주소박스는 외부 API 키를 브라우저에 노출하면 안 되고, 외부 API가 느릴 때 화면이 멈춰서도 안 됐습니다. 음양력 변환기는 상태를 갖는 라이브러리를 안전하게 써야 했고, 역법 글은 틀리면 신뢰를 잃습니다.',
    ],
    design: [
      {
        // 출처: src/app(도구별 폴더), src/lib/guides.ts(src/content/<ns>/*.md, gray-matter → marked, 목차·FAQ 접기, generateStaticParams)
        title: '1. 앱 하나에 도구별 라우트와 네임스페이스 가이드',
        body: [
          '도구마다 라우트(주소별 페이지) 폴더를 하나씩 두고, 가이드 글은 eumyang·juso·tips 세 네임스페이스(주제별 묶음)의 마크다운 파일로 관리합니다. 빌드 때 파일을 읽어 머리말(frontmatter)을 해석하고 HTML로 바꾼 뒤, 목차용 제목 id를 달고 FAQ를 접어 넣습니다. 글마다 정적 경로를 만들어 모든 글이 빌드 시점에 HTML로 나옵니다.',
        ],
      },
      {
        // 출처: open-next.config.ts(전 페이지 SSG, ISR 없음), wrangler.jsonc(assets·커스텀 도메인·Durable Object), workers/hosts.ts(routeHost),
        // eumyang/jusobox.vercel.app → byeoltokki.com 308(라이브 확인, 설정은 이 저장소 밖)
        title: '2. 전 페이지 SSG를 Worker 하나로',
        body: [
          '모든 페이지를 빌드 때 미리 HTML로 만들고(SSG, 정적 사이트 생성), 요청 때 페이지를 다시 만드는 ISR은 쓰지 않았습니다. 이것을 @opennextjs/cloudflare(Next.js 앱을 Cloudflare에 올리는 어댑터)로 Cloudflare Worker(엣지에서 도는 서버리스 함수) 하나에 올렸습니다.',
          'byeoltokki.com과 janggi.byeoltokki.com이 같은 Worker로 들어옵니다. 앞단의 순수 함수(같은 입력에 늘 같은 결과를 내고 바깥 상태를 바꾸지 않는 함수) routeHost가 호스트를 보고, janggi 하위 도메인의 / 를 /janggi로 내부 재작성합니다. 본 도메인의 /janggi는 하위 도메인으로 보냅니다.',
          '기존 Vercel 주소(jusobox, eumyang)는 경로를 유지한 채 영구 리디렉트(308)로 통합 도메인에 연결했습니다.',
        ],
        diagram: 'byeoltokki-worker',
      },
      {
        // 출처: src/app/api/juso/route.ts(400·503·502·504, AbortController 6000ms, s-maxage=600·stale-while-revalidate, 오류는 no-store)
        title: '3. 주소박스 — 키를 숨긴 서버 라우트 프록시',
        body: [
          '브라우저는 /api/juso에만 검색어를 보내고, 서버 라우트가 행안부 영문주소 API를 대신 부르는 프록시(중계) 역할을 합니다. API 키는 서버 환경변수에만 있습니다. 6초가 지나면 요청을 끊어 화면이 기다리기만 하지 않게 했습니다.',
          '실패는 원인별로 나눠 돌려줍니다 — 검색어 없음(400), 키 없음(503), 외부 API 오류(502), 시간 초과(504). 성공 응답만 엣지(사용자와 가까운 서버)에 10분 캐시하고, 오류 응답은 캐시하지 않습니다.',
        ],
        diagram: 'byeoltokki-jusobox',
      },
      {
        // 출처: src/lib/juso/fieldMapping.ts(mapToFields·buildLine1·romanizeDetailAddress), src/lib/juso/presets.ts(PRESETS)
        title: '4. 해외결제 양식 칸으로 나누는 순수 함수',
        body: [
          '해외 쇼핑몰 주소 양식은 Line 1·Line 2·City·State·ZIP처럼 칸이 나뉘어 있습니다. API 결과를 이 칸들로 나누는 일은 순수 함수로 만들었습니다. 도로명과 읍·면으로 Line 1을 만들고, 도·광역시 여부로 City·State를 정하며, 상세 주소는 로마자로 바꿔 Line 2에 넣습니다. 그 위에 쇼핑몰 프리셋이 사이트마다 다른 칸 이름으로 바꿔 보여 줍니다.',
        ],
      },
      {
        // 출처: src/lib/eumyang/lunar.ts(호출마다 새 KoreanLunarCalendar, setSolarDate/setLunarDate 검증, 실패 시 null, LUNAR_RANGE 1391~2050),
        // src/lib/eumyang/ics.ts(buildIcs), 커밋 2026-12-03 "음양력 글 23편 1차 자료 대조 — 18곳(13편) 바로잡음"
        title: '5. 음양력 — 상태 있는 라이브러리를 순수 함수로 감싸기',
        body: [
          '음력 변환 라이브러리(korean-lunar-calendar)는 인스턴스 안에 상태를 갖습니다. 그래서 호출마다 새 인스턴스를 만들고, 날짜를 넣은 결과로 범위를 검증해 실패하면 null을 돌려주는 순수 함수로 감쌌습니다(1391~2050년). 음력 기념일은 해마다 반복되는 종일 일정으로 내보낼 수 있습니다(.ics — 캘린더 앱이 읽는 일정 파일).',
          '역법 글은 1차 자료와 대조해 고쳤습니다. 음양력 글 23편을 대조해 13편에서 18곳을 바로잡았습니다.',
        ],
      },
      {
        // 출처: vitest.config.ts, __tests__/**/*.test.ts (파일 61개, 실행하지 않고 파일 수만 셈)
        title: '6. 테스트',
        body: [
          '도구 로직은 Vitest(자바스크립트 테스트 도구)로 검증합니다. 주소 매핑, 음양력 변환, 가이드 처리, 게임 규칙 등 테스트 파일이 61개 있습니다.',
        ],
      },
    ],
    // 출처: 카드 achievement 그대로
    results: [
      '도구 13종 · 가이드 글 62편 (사이트맵 URL 92개)',
      '1차 자료 대조로 음양력 글 18곳 정정',
      '쇼핑몰 주소 프리셋, 음력 날짜 .ics 내보내기',
    ],
    // 출처: 카드 stacks, package.json
    stack: [
      { area: '프런트·빌드', items: ['Next.js 16', 'React 19', 'TypeScript', 'Tailwind CSS v4', 'gray-matter · marked'] },
      { area: '배포', items: ['Cloudflare Workers', '@opennextjs/cloudflare'] },
      { area: '도구', items: ['행안부 주소 API', 'korean-lunar-calendar'] },
      { area: '테스트', items: ['Vitest'] },
    ],
    links: [{ label: 'byeoltokki.com', url: 'https://byeoltokki.com' }],
    linkNote: '저장소는 비공개입니다.',
  },

  // ───────────────────────────────────────────────────────────────
  // 증강장기 — 출처: 비공개 저장소 Seobeomsu/byeoltokki main src/lib/janggi/{augments,moves,engine,ai,board}.ts,
  // src/lib/janggi/online/{protocol,room,draft,ratelimit}.ts, workers/{index,janggi-room}.ts, wrangler.jsonc,
  // __tests__/janggi/kja-rules.test.ts (gh api 읽기 전용, 2026-12-07). 라이브: janggi.byeoltokki.com.
  // ───────────────────────────────────────────────────────────────
  {
    id: 'augment-janggi',
    draft: true,
    // 출처: 카드 description·story
    summary:
      '표준 장기에 증강 카드 20종을 얹되, 규칙을 한 곳에 접어 넣어 사람의 수·AI·온라인 대국이 모두 같은 규칙을 쓰게 만든 웹 장기 게임.',
    // 출처: 카드 description·achievement, type(개인)
    glance: {
      what: '표준 장기에 증강 카드 20종을 얹은 무료 웹 장기 게임. AI와 두거나 6자리 방 코드로 친구와 실시간으로 둡니다 (janggi.byeoltokki.com).',
      role: '개인 프로젝트 — 규칙 엔진·AI·온라인 대국 서버를 설계하고 만들었습니다.',
      result: '3티어 20종 증강 · 상차림 4종 · AI 대국과 온라인 친구 대국 · 대한장기협회 규정과 대조해 규칙 정정',
    },
    // 출처: 카드 description, augments.ts
    background: [
      '증강장기는 표준 장기에 TFT식 증강 카드(대국 중간중간 골라 능력을 얹는 카드)를 더한 무료 웹 장기 게임입니다. 대국 중 정해진 때에 증강을 골라 기물의 행마나 규칙을 바꿉니다. AI와 두거나, 6자리 방 코드로 친구와 실시간으로 둘 수 있습니다.',
      '증강마다 규칙 예외가 생깁니다. 이 예외를 행마 생성·AI 평가·온라인 서버가 각자 구현하면 서로 어긋나기 쉽습니다. 사람이 둘 수 있는 수와 AI가 생각하는 수가 다르면 게임이 무너집니다.',
      '온라인 대국에는 다른 문제가 있었습니다. 판 상태를 누가 가지는지, 두 사람이 동시에 고르는 증강을 어떻게 공정하게 공개하는지, 남용을 어떻게 막는지입니다.',
    ],
    design: [
      {
        // 출처: augments.ts(foldRules, RULE_FLAG → Rules, 티어 8/6/6, DRAFT_MOVES [0,20,40]), moves.ts(movesFor(b,x,y,rules)), engine.ts·ai.ts의 foldRules 호출
        title: '1. 증강을 규칙 플래그로 접어 넣기 (foldRules)',
        body: [
          '증강 하나하나를 특별한 코드로 다루지 않았습니다. 선택한 증강들을 foldRules가 하나의 Rules 값(규칙 플래그 묶음)으로 접습니다. 행마 생성은 movesFor(판, 위치, rules)처럼 항상 이 Rules를 받고, 엔진과 AI도 같은 함수를 거칩니다. 규칙이 한 곳에만 있으니 사람과 AI가 어긋날 수 없습니다.',
          '증강은 병졸 8종, 맹장 6종, 대장군 6종의 3티어 20종이고, 시작·20수·40수에 고릅니다.',
        ],
        diagram: 'janggi-engine',
      },
      {
        // 출처: __tests__/janggi/kja-rules.test.ts(대한장기협회 「기물 행마법」·「대국 규칙」), board.ts(SETUP_IDS 4종)
        title: '2. 기본 규칙은 공식 규정과 대조',
        body: [
          '증강의 바탕이 되는 표준 규칙은 대한장기협회의 기물 행마법·대국 규칙과 대조하는 테스트로 고정하고, 어긋난 곳을 정정했습니다. 상차림(시작할 때의 기물 배치)은 4종을 지원합니다.',
        ],
      },
      {
        // 출처: ai.ts(searchDepth: 기물 14개 이하 4, 아니면 3; quiesce: 잡는 수만, 깊이 4, 잡히는 기물 가치로 정렬)
        title: '3. AI — 알파베타 + 정지 탐색',
        body: [
          'AI는 알파베타 탐색(더 볼 필요가 없는 수는 끝까지 읽지 않고 건너뛰는 게임 트리 탐색)으로 기본 3수를 읽습니다. 기물이 14개 이하로 줄어든 종반에는 4수를 읽습니다. 탐색 끝에서 기물을 주고받는 중이면 평가가 크게 흔들리므로, 잡는 수만 더 따라가는 정지 탐색을 붙였습니다. 잡히는 기물의 가치 순으로 수를 정렬해 가지치기 효율도 높였습니다.',
        ],
      },
      {
        // 출처: workers/index.ts(POST /api/janggi/rooms, 6자리 코드 충돌 시 최대 5회 재시도, /ws 업그레이드 넘김), workers/janggi-room.ts(JanggiRoom,
        // hibernation WebSocket, storage·alarm), online/room.ts(reduce → effects, 단계, seq), src/lib/janggi/core(서버·브라우저 공용)
        title: '4. 방 하나 = Durable Object 하나',
        body: [
          '방을 만들면 6자리 코드를 받고(겹치면 다시 뽑음), 접속은 웹소켓(서버와 계속 열려 있는 양방향 연결)으로 그 방의 Durable Object에 넘어갑니다. Durable Object는 Cloudflare에서 이름마다 하나만 존재하고 자기 저장소를 가진 객체입니다. 판 상태는 이 객체 하나가 소유하고 저장소에 남기므로, 두 사람이 서로 다른 판을 보는 일이 없습니다.',
          '방 로직은 순수 함수 reduce(방, 이벤트)로 만들었습니다. 이 함수는 다음 상태와 함께 "보낼 메시지·타이머·닫기" 같은 효과 목록을 돌려주고, Durable Object는 이 효과를 실행만 합니다. 수마다 순서 번호를 붙여 늦게 도착한 수는 거절합니다. 장기 엔진 코드는 서버와 브라우저가 같은 모듈을 씁니다.',
        ],
        diagram: 'janggi-room',
      },
      {
        // 출처: online/protocol.ts(DraftView는 자기 선택만), online/draft.ts(applyDraftPicks 동시 적용), online/room.ts(TIMING 30s·90s·60s, 대기 10분·종료 1시간)
        title: '5. 동시 비공개 선택과 타이머',
        body: [
          '증강은 두 사람이 동시에, 서로 보지 못한 채 고릅니다. 각자는 자기 선택만 볼 수 있고, 둘 다 고른 뒤에 한꺼번에 적용·공개합니다. 30초 안에 고르지 않으면 자동으로 골라 줍니다.',
          '한 수는 90초, 연결이 끊기면 60초 안에 다시 들어와야 하고, 넘기면 시간패·기권패로 끝납니다. 아무도 오지 않는 방과 끝난 방도 정해진 시간이 지나면 정리합니다.',
        ],
      },
      {
        // 출처: wrangler.jsonc·workers/index.ts(방 생성 분당 6회·접속 분당 40회/IP, sameOrigin 403), online/ratelimit.ts(연결별 토큰 버킷),
        // 메시지 4096바이트 제한, close 효과의 storage.deleteAll()
        title: '6. 남용 방지',
        body: [
          'IP마다 방 생성과 접속 빈도를 제한하고, 다른 사이트에서 연 웹소켓은 Origin(요청을 보낸 사이트 주소) 확인으로 막습니다. 연결마다 메시지 빈도를 토큰 버킷(일정 속도로 채워지는 허용량만큼만 받는 방식)으로 제한하고, 메시지 크기에도 상한을 두었습니다. 방이 닫히면 저장소를 모두 비웁니다.',
        ],
      },
    ],
    // 출처: 카드 achievement 그대로
    results: [
      '3티어 20종 증강 (병졸 8 · 맹장 6 · 대장군 6, 시작·20수·40수에 선택)',
      '상차림 4종, AI 대국과 온라인 친구 대국',
      '규칙은 대한장기협회 규정과 대조해 정정',
    ],
    // 출처: 카드 stacks, wrangler.jsonc
    stack: [
      { area: '게임', items: ['TypeScript', 'React 19', 'Next.js 16'] },
      { area: '온라인', items: ['Cloudflare Workers', 'Cloudflare Durable Objects', 'WebSocket'] },
      { area: '테스트', items: ['Vitest'] },
    ],
    links: [{ label: 'janggi.byeoltokki.com', url: 'https://janggi.byeoltokki.com' }],
    linkNote: '저장소는 비공개입니다.',
  },

  // ───────────────────────────────────────────────────────────────
  // 파머 버니 — 출처: 비공개 저장소 Seobeomsu/rabbit-farmer ui/restructure 브랜치(gh api 읽기 전용, 2026-12-07)
  // docs/spec/game-design.md·docs/spec/architecture.md·docs/plan/rename-farmer-bunny.md, asmdef들, tools/CoreCompat,
  // tools/balance/econ_sim.py, qa/README.md·qa/visual_gates.py·qa/baseline/*, Assets/**/Tests(OddsSamplingTests·PurchaseFlowTests 등).
  // 미출시, 결제·광고는 모의. 참고한 다른 게임은 언급하지 않는다.
  // '최소 글자 크기'·'머지 전 차단'은 근거가 부족해 쓰지 않는다 (카드 문구는 content/refresh-1207 bfbcb89에서 정정됨).
  // ───────────────────────────────────────────────────────────────
  {
    id: 'rabbit-farmer',
    draft: true,
    // 출처: 카드 subtitle·story
    summary:
      '무작위 보상·시간 보상·세이브가 꼬이지 않도록 규칙을 엔진 밖 순수 C#에 모으고, 화면 결함은 캡처 99장을 자동으로 재는 게이트로 거르는 Unity 방치형 게임 (개발 중, 미출시).',
    // 출처: 카드 description·achievement, type(개인)
    glance: {
      what: '낮에는 토끼 일꾼이 밭을 갈고 밤에는 달에서 떡을 찧는 Unity 방치형 농장 게임 (개발 중, 미출시).',
      role: '개인 프로젝트 — 게임 구조와 규칙 코드, 테스트, 시각 QA 자동화를 만들었습니다.',
      result: 'EditMode 테스트 약 1,200건 · 시각 QA 게이트 자동화 · 뽑기 확률 표시와 결제 순서(모의)를 테스트로 고정',
    },
    // 출처: game-design.md §1(한 줄 소개·원칙), §2.1(웨이브 4개 + S-5 보스), §2.4·§2.6(확장·달조각), §9.B(낮·밤 주기), 카드 story
    background: [
      '파머 버니는 낮에는 토끼 일꾼들이 밭을 갈고 밤에는 달에서 떡을 찧는 방치형(켜 두지 않아도 흐른 시간만큼 보상이 쌓이는 장르) 농장 게임입니다. 스테이지마다 웨이브 4개를 지나 수확 축제 보스와 30초 승부를 합니다. 더 나아가기 어려워지면 확장(환생)해 처음 스테이지부터 다시 시작하고, 받은 달조각으로 공격력·공격 속도·당근 수확량을 영구 강화합니다.',
      '방치형 게임은 무작위 보상, 시간이 흐른 만큼 주는 보상, 세이브(저장 데이터)가 조금만 꼬여도 신뢰가 무너집니다. 다시 불러와서 뽑기를 바꾸거나, 기기 시계를 돌려 보상을 받거나, 저장이 깨져 진행을 잃는 일이 생기면 안 됩니다.',
      '화면이 52개나 되고 비율도 여러 가지라, 사람이 눈으로만 확인해서는 결함을 매번 잡기 어려웠습니다. 글자 대비나 안전 영역(노치·둥근 모서리에 가리지 않는 영역) 침범 같은 것들입니다.',
    ],
    design: [
      {
        // 출처: architecture.md §1·§3·A1·A13·§2.1(금지 API), RabbitFarmer.Core.asmdef(noEngineReferences), tools/CoreCompat/CoreCompat.csproj(netstandard2.1, C# 9)
        title: '1. 규칙은 엔진과 분리한 순수 C# Core에',
        body: [
          '게임 규칙은 엔진 참조가 없는 RabbitFarmer.Core 어셈블리(따로 컴파일되는 코드 묶음)에 모았습니다. Core만 .NET Standard 2.1로 따로 컴파일하는 검사가 있어, 실수로 엔진 API를 쓰면 빌드가 실패합니다. Core 안에서는 System.Random, 현재 시각을 직접 읽는 DateTime, 사전 순서에 기대는 로직처럼 결과를 흔드는 API도 금지했습니다.',
          '화면은 명령(ICommand)만 보내고, 명령 라우터가 그 상태를 가진 시스템에 넘깁니다. 한 상태는 한 시스템만 바꾸고, 화면은 프레임마다 변경 표시만 확인합니다. Unity 쪽 Game 어셈블리에는 시계, 파일 저장, 모의 결제 같은 어댑터(엔진 기능을 Core에 이어 주는 얇은 코드)만 남겼습니다.',
        ],
        diagram: 'farmer-layers',
      },
      {
        // 출처: architecture.md §4(Pcg32·RngStream 8개·SplitMix64, GameState.Rng), DeterminismTests
        title: '2. 모든 무작위는 세이브에 함께 저장되는 시드 난수에서',
        body: [
          '난수는 시드 난수(시작값이 같으면 늘 같은 순서로 나오는 난수)인 Pcg32 스트림 8개로 나누고, 그 상태를 게임 상태와 함께 세이브에 저장합니다. 무작위 보상은 정해지는 순간 굴려서 결과를 저장하므로, 다시 불러와도 다시 굴릴 수 없습니다. 같은 시드·같은 명령·가짜 시계로 한 시간을 돌리면 저장 결과가 바이트 단위로 같은지 테스트로 확인합니다.',
        ],
      },
      {
        // 출처: architecture.md §6.7·§8, game-design.md §2.8·§11(TimeGuardSystem.EvaluateResume, 경고 누적·벌칙, 오프라인 보상 상한)
        title: '3. 시간 보상은 신뢰 시각에서만',
        body: [
          '게임 코드는 기기 시계를 직접 읽지 않고, 보정값을 더한 신뢰 시각(GameTime)만 읽습니다. 다시 켤 때는 시계가 되감겼는지, 같은 부팅 안에서 벽시계가 실제 경과 시간보다 너무 많이 흘렀는지를 보고 인정할 시간을 정합니다. 의심스러우면 경고를 쌓고, 짧은 기간에 경고가 반복되면 일정 시간 오프라인 보상을 주지 않습니다.',
          '오프라인 보상은 인정된 시간에 레벨별 상한과 효율을 곱해 계산합니다. 시간을 조작해도 상한 이상은 얻을 수 없습니다.',
        ],
      },
      {
        // 출처: architecture.md §7·§9.4, Core/Save/*(SaveCodec·SaveManager·SaveMigrator·GameStateSanitizer), Game/Platform/FileSaveStore.cs, 세이브 테스트
        title: '4. 세이브 — 깨져도 잃지 않게',
        body: [
          '저장할 때는 내용과 SHA-256 해시(내용이 조금만 바뀌어도 달라지는 지문 값)를 함께 담습니다. 임시 파일에 쓴 뒤 옮겨 놓아, 쓰다 끊겨도 반쪽 파일이 남지 않게 했습니다. 기존 저장본이 정상일 때만 백업으로 돌립니다. 해시는 손상 감지용이고, 보안 장치로 내세우지 않습니다.',
          '불러올 때 저장본이 깨졌으면 그 파일을 격리하고 백업에서 복구합니다. 둘 다 깨졌으면 새 게임을 시작하되 깨진 파일은 남겨 둡니다. 읽은 뒤에는 버전 이전과 값 정리(배열 길이, 잘못된 id, 음수·NaN 재화)를 거칩니다.',
          '1바이트를 바꾼 파일이 백업에서 복구되는지, 무작위로 망가뜨린 입력에도 예외가 나지 않는지를 테스트합니다.',
        ],
      },
      {
        // 출처: tools/balance/econ_sim.py·tune.py, game-design.md 머리말·§0·§2.7
        title: '5. 경제 곡선은 시뮬레이터로 먼저',
        body: [
          '숫자를 바꾸기 전에 파이썬 시뮬레이터로 먼저 검증합니다. 시뮬레이터는 게임의 밸런스 공식을 그대로 옮겨, 손대지 않고 방치할 때 업그레이드를 사는 흐름, 웨이브 제한 시간, 도구 뽑기·합성 일정을 돌려 봅니다. 그리고 첫 확장까지 걸리는 시간과, 연속 확장이 멈추거나 폭주하지 않는지를 확인합니다.',
        ],
      },
      {
        // 출처: qa/README.md, tools/qa-capture/README.md, qa/visual_gates.py, qa/baseline/gates-v1.4.10-cartoon-1080x2400.json(99장)
        title: '6. 시각 QA 게이트 — 캡처 99장을 자동으로 잰다',
        body: [
          'QA용 개발 빌드를 고정 시계·고정 시드로 돌려 1080×2400 화면 99장을 캡처합니다. 캡처마다 UI 요소의 위치·색·글자 크기·글리프(글자 모양) 수를 담은 정보 파일을 함께 남깁니다.',
          '게이트 스크립트는 글자 대비(4.5:1, 큰 글자 3:1), 안전 영역 침범, 글자가 비어 있는 라벨, 형제 요소 겹침, 튜토리얼 화면의 강조 요소 수를 잽니다. 두 번 실행한 결과가 같은지도 SSIM(두 이미지가 얼마나 비슷한지 재는 지표)으로 봅니다. 막는 항목이 하나라도 실패하면 종료 코드 1과 실패 부분을 잘라 낸 보고서를 냅니다.',
          '그림체 기준값은 원본 그림이 모두 통과하는 가장 엄격한 값으로 정했습니다.',
        ],
        diagram: 'farmer-qa-gate',
      },
      {
        // 출처: Assets/Tests/EditMode/Tools/OddsSamplingTests.cs(시드 추첨 표본, 표준오차 범위), Game/UI/Kit/Tests/PurchaseFlowTests.cs, MockIapService
        title: '7. 확률 표시와 결제 순서를 테스트로 고정',
        body: [
          '뽑기 화면에 표시하는 확률은 실제 추첨 함수를 시드로 많이 돌린 표본과 비교하는 테스트로 고정했습니다. 표시 값과 실제 추첨이 어긋나면 테스트가 실패합니다.',
          '결제(모의)는 지급 → 즉시 저장 → 저장 확인 → 구매 완료 순서를 지키게 했습니다. 저장 실패, 저장 전에 앱이 종료되는 경우, 같은 결제 알림이 두 번 오는 경우를 테스트하고, 지급은 거래 id로 중복을 막습니다. 결제와 광고는 모두 모의 구현입니다.',
        ],
      },
    ],
    // 출처: 카드 achievement 그대로
    results: [
      'EditMode 테스트 약 1,200건 (테스트 960개 + TestCase 273개)',
      '시각 QA 게이트 자동화',
      '뽑기 확률 표시를 실제 추첨 표본 테스트로 고정',
      '결제 순서(지급 → 저장 → 저장 확인 → 구매 완료) 보강 (모의 결제)',
    ],
    // 출처: 카드 stacks, ProjectSettings/ProjectVersion.txt, asmdef, qa/run_qa.ps1
    stack: [
      { area: '게임', items: ['Unity 6000.3', 'C#', 'uGUI', 'TextMesh Pro'] },
      { area: '검증', items: ['NUnit (EditMode)', 'Python (경제 시뮬레이터·시각 게이트)', 'PowerShell (QA 캡처)'] },
    ],
    links: [],
    linkNote: '미출시 · 저장소 비공개입니다. 결제와 광고는 모의 구현입니다.',
  },

  // ───────────────────────────────────────────────────────────────
  // 레일독 — 출처: 공개 저장소 AIVLE-08-14/raildock-server README(기여자 표·주요 기능·상세 기술구현),
  // file/service/FileServiceImpl.kt, file/entity/FileEntity.kt, integration/llm/chatbot/*,
  // raildock-front README, raildock_Vision_AI README, raildock_RAG_LLM README.
  // 최우수상·백엔드 리드·80%/40%는 카드에 있는 사용자 제공 값만 되풀이한다.
  // 비동기 파이프라인은 README상 팀원 담당이고 사용자는 설계에만 참여 → 구현했다고 쓰지 않는다.
  // ───────────────────────────────────────────────────────────────
  {
    id: 'raildock',
    draft: true,
    // 출처: 카드(subtitle·description), raildock-server README 프로젝트 개요
    summary:
      '철도 주행 영상에서 결함을 찾는 AI 플랫폼에서, 대용량 AI 결과물이 백엔드를 거치지 않고 CDN으로 바로 전달되도록 파일 구조를 바꾼 백엔드 리드 경험.',
    // 출처: 카드 subtitle·description·achievement, raildock-server README 기여자 표·프로젝트 개요
    glance: {
      what: '철도 주행 영상에서 선로·애자·둥지 같은 시설물 결함을 AI가 찾고, 점검 보고서까지 만들어 주는 유지보수 지원 플랫폼 (KT 에이블스쿨 8기 빅프로젝트, 8주, 2026.01~02).',
      role: '백엔드 리드. S3 + CloudFront 파일 구조 설계·구축, 세션 로그인과 프런트엔드 배포 자동화, 결함·피드백·문서·사용자 도메인, 챗봇 LLM API 연동을 맡았습니다.',
      result: '파일 트래픽 약 80% 감소(추정) · AI 모델 파일 접근 지연 약 40% 단축(추정) · 최우수상(2026.03)',
    },
    glanceTodo: ['팀 인원은 적지 않았습니다. 적을지 사용자 확인.'],
    // 출처: raildock-front README(선로/애자/둥지 탐지), raildock_RAG_LLM README(보고서 자동 생성·챗봇),
    // raildock-server README 'File 시스템 설계 배경'·'통합 파이프라인 설계 배경'
    background: [
      '레일독은 철도 주행 영상을 올리면 Vision 모델(이미지·영상을 알아보는 AI)이 선로·애자·둥지 같은 시설물의 이상을 찾고, LLM(대규모 언어 모델)이 규정 문서를 참고해 점검 보고서를 만들어 주는 유지보수 의사결정 지원 플랫폼입니다. 백엔드는 프런트엔드, Vision 추론 서버, LLM 서버 사이의 흐름을 묶는 자리에 있습니다.',
      '문제는 AI가 만들어 내는 결과물이었습니다. 탐지 결과는 영상·이미지·JSON 같은 대용량 정적 리소스입니다. 이를 백엔드 서버가 직접 저장하고 내려 주면 서버 부하와 네트워크 병목이 생기고, AI·LLM 서버가 파일을 받아 갈 때도 지연이 쌓였습니다. 탐지 파일이 늘어날수록 이 구조는 확장하기 어려웠습니다.',
      '저는 이것을 "백엔드가 파일 전송까지 책임지는 책임 과다" 문제로 보았습니다. 그래서 파일 전송과 데이터 처리를 분리하는 쪽으로 구조를 다시 잡았습니다.',
    ],
    design: [
      {
        // 출처: README 'File 시스템 구현' 1)·3), FileServiceImpl.kt(S3Client.putObject), FileEntity.kt(@Table files)
        title: '1. 파일은 S3에, 백엔드는 메타데이터만',
        body: [
          '실제 파일은 AWS S3(파일을 통째로 보관하는 클라우드 저장소)에 두고, 데이터베이스(MySQL)에는 files 테이블로 메타데이터(파일에 대한 정보)만 남겼습니다. 한 행에는 S3 키, 파일 종류, 콘텐츠 타입, 크기, 원래 파일 이름, 버킷, 상태(사용 중/삭제)와 파생 파일을 묶는 부모 id가 들어갑니다.',
          '업로드는 백엔드가 받아 S3에 올리고(putObject) 메타데이터 행을 만드는 한 경로로 모았습니다. 이후 도메인 로직은 파일 바이트가 아니라 이 메타데이터만 다룹니다.',
        ],
        diagram: 'raildock-files',
      },
      {
        // 출처: README 'File 시스템 구현' 2)·4) (Presigned URL을 쓰지 않은 이유)
        title: '2. CloudFront 고정 URL로 누구나 직접 받게',
        body: [
          '클라이언트, Vision 서버, LLM 서버가 모두 CloudFront(AWS의 CDN — 파일을 여러 지역에 캐시해 두고 빠르게 전달하는 망)의 고정 URL로 S3 파일을 직접 받게 했습니다. 같은 파일을 여러 곳이 반복해서 읽는 구조라 CDN 캐시가 S3 접근을 줄여 줍니다.',
          'Presigned URL(잠시만 유효한 서명된 임시 주소)도 검토했습니다. 접근 제어에는 유리하지만 요청마다 URL이 새로 만들어져 CDN 캐시를 쓸 수 없고, 백엔드가 URL 발급 지점이 되어 다시 병목이 됩니다. 그래서 접근 제어의 편의보다 확장성·성능·트래픽 분산을 우선해 고정 URL 구조를 골랐습니다.',
        ],
      },
      {
        // 출처: README 'Session 로그인 FrontEnd CI/CD 배포 환경' 1.
        title: '3. 인증은 서버 세션으로',
        body: [
          '레일독은 외부에 열린 대규모 서비스가 아니라 내부 운영용 관리 시스템이고, 여러 AI 서버 호출을 중앙 백엔드가 통제합니다. 그래서 JWT(서버가 서명한 토큰을 클라이언트가 들고 다니는 방식) 대신 Spring Security의 HttpSession 세션 인증(로그인 상태를 서버가 기억하는 방식)을 택했습니다. 서버가 인증 상태를 직접 관리하고, 필요하면 바로 무효화할 수 있습니다.',
        ],
      },
      {
        // 출처: README 'Session 로그인 FrontEnd CI/CD 배포 환경' 2.~4., '전체 시스템 배포 환경'(FrontEnd 열)
        title: '4. 배포 뒤 세션 쿠키가 끊긴 문제 — 한 도메인으로 묶기',
        body: [
          '프런트엔드(React SPA)는 S3에 올리고 CloudFront로 서빙하며, CodePipeline·CodeBuild(AWS의 빌드·배포 자동화 서비스)로 빌드·업로드와 캐시 무효화까지 자동화했습니다.',
          '로컬에서는 개발 서버 프록시 덕분에 문제가 없었습니다. 하지만 배포하자 프런트(CloudFront)와 백엔드(EC2)의 도메인이 달라져 세션 쿠키가 전달되지 않았습니다. CloudFront Behavior(경로별 전달 규칙)로 / 는 S3 정적 파일로, /api/* 는 EC2 백엔드로 보내 프런트와 백엔드를 같은 도메인 아래 두었습니다. 덕분에 별도의 CORS(다른 도메인 사이 요청을 허용하는 규칙) 우회 없이 세션 인증을 유지했습니다.',
        ],
        diagram: 'raildock-origin',
      },
      {
        // 출처: README 기여자 표·주요 기능 4·5, integration/llm/chatbot/ChatbotService.kt(LlmClient.chatbot.ask),
        // raildock_RAG_LLM README(규정 RAG → 보고서 RAG → 웹검색 순서, Gemini 2.5 Flash)
        title: '5. 도메인 설계와 챗봇 연동',
        body: [
          '결함(Problem), 엔지니어 피드백(Feedback), 규정 문서(Document), 사용자(User) 도메인을 설계·구현했습니다. 엔지니어가 탐지 결과를 고친 내용은 원본 탐지 결과와 분리해 저장해, 원본을 잃지 않으면서 피드백 데이터를 쌓을 수 있게 했습니다. 규정 문서는 등록·수정·삭제·조회 API로 관리해 RAG(문서를 찾아 근거로 붙여 답하게 하는 방식) 쪽에서 쓸 수 있게 했습니다.',
          '챗봇은 백엔드가 LLM 서버의 챗봇 API를 호출하는 클라이언트로 연동했습니다. LLM 서버는 규정 문서 RAG, 보고서 RAG, 웹 검색 순서로 근거를 찾아 답합니다.',
        ],
      },
      {
        // 출처: README '철도 주행 영상 기반 결함 분석 통합 파이프라인'(기여자 표상 팀원 담당).
        // 사용자는 설계 참여만 — 구현했다고 쓰지 않는다.
        title: '6. (설계 참여) 상태 기반 비동기 분석 파이프라인',
        body: [
          'Vision 추론과 LLM 분석은 오래 걸리는 작업이라, 동기 호출(응답이 올 때까지 기다리는 호출)로는 서버 스레드가 막히고 진행 상황을 알 수 없었습니다. 팀은 분석 작업에 CREATED → PENDING → RUNNING → COMPLETED/FAILED 상태를 두고, 스케줄러가 상태를 보고 추론 담당 워커와 LLM 담당 워커에 나눠 맡기는 구조를 택했습니다. 저는 이 설계 논의에 참여했고, 구현은 팀원이 맡았습니다.',
        ],
      },
    ],
    // 출처: 카드 achievement 그대로
    results: ['파일 트래픽 약 80% 감소(추정)', 'AI 모델 파일 접근 지연 약 40% 단축(추정)', 'KT 에이블스쿨 빅프로젝트 최우수상(2026.03)'],
    resultsTodo: [
      "'파일 트래픽 약 80% 감소'·'파일 접근 지연 40% 단축'의 측정 근거(무엇을, 어떤 조건에서 전후 비교했는지)를 저장소에서 찾지 못했습니다. 확인 필요.",
      "'최우수상'이 어느 등급인지(위에 대상이 따로 있었는지) 확인 필요.",
    ],
    // 출처: 카드 stacks + raildock-server README 기술 스택, raildock-front README 개발환경
    stack: [
      { area: '백엔드', items: ['Kotlin', 'Spring Boot', 'Spring Security (세션)', 'MySQL'] },
      { area: '파일·배포', items: ['AWS S3', 'CloudFront', 'EC2', 'CodePipeline · CodeBuild · CodeDeploy', 'Docker'] },
      { area: 'AI 연동', items: ['RAG/LLM 서버 API', 'Vision 추론 서버 API'] },
      { area: '프런트엔드', items: ['React', 'TypeScript', 'Vite'] },
    ],
    links: [
      { label: 'raildock-server (백엔드)', url: 'https://github.com/AIVLE-08-14/raildock-server' },
      { label: 'raildock-front', url: 'https://github.com/AIVLE-08-14/raildock-front' },
      { label: 'raildock_RAG_LLM', url: 'https://github.com/AIVLE-08-14/raildock_RAG_LLM' },
      { label: 'raildock_Vision_AI', url: 'https://github.com/AIVLE-08-14/raildock_Vision_AI' },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 행운토끼 — 출처: 비공개 캠페인 저장소 README(어떻게 돌아가나·게시 전 검증·운영 원칙·
  // 운영하며 배운 것), 게시·검증·선정 코드.
  // DM 자동화는 카드에 이미 공개한 기능·안전장치 수준만 쓴다(사용자 결정 2026-12-06).
  // 쓰지 않는 것: 게시 횟수·발송 규모, 받는 사람을 고르는 기준, 발송 간격 등 탐지 회피로 읽힐 수 있는 동작,
  // 에뮬레이터 제품명, 계정 아이디(링크 제외), DM 스크립트의 출처.
  // ───────────────────────────────────────────────────────────────
  {
    id: 'lucky-rabbit',
    draft: true,
    // 출처: 카드 description, README 첫 문단
    summary:
      '토끼 크리에이터 소개 캠페인을 "게시 전에 모든 실수를 걸러 내는" 5단계 검증 흐름과, 지켜보지 않아도 잘못 보내지 않는 DM 자동화로 운영한다.',
    // 출처: 카드 subtitle·description·achievement, type(개인)
    glance: {
      what: '회차마다 토끼 크리에이터 한 명을 "오늘의 행운토끼"로 소개하는 인스타그램·틱톡 캠페인과, 그 게시·소개 안내 DM을 돕는 자동화 도구.',
      role: '개인 프로젝트 — 게시 검증 흐름과 DM 자동화를 설계·개발하고 운영합니다.',
      result: '게시 전 5단계 검증 + 이미지 해시 중복 사진 차단 · 안전장치 중심 DM 자동화 · 발송 경로 테스트 57개',
    },
    // 출처: README '왜 하이브리드인가'·'게시 전 검증'·'운영하며 배운 것', 게시 코드 설명
    background: [
      '행운토끼는 회차마다 토끼 크리에이터 한 명을 "오늘의 행운토끼"로 소개하는 인스타그램·틱톡 캠페인입니다. 사진 다섯 장과 소개 캡션으로 한 회차가 이루어집니다.',
      '한 번 올라간 글은 고치기 어렵습니다. Graph API(인스타그램의 공식 게시 API)로는 게시 뒤 이미지를 고치거나 지울 수 없고, 다시 올리면 이미 안내한 링크가 끊깁니다.',
      '그런데 사람이 매번 고르고 확인하는 방식에서는 실수가 반복됐습니다. 기니피그·고양이 계정을 토끼로 잘못 고르거나, 작은 원본을 키운 사진이 해상도 검사를 통과하거나, Notion이 캡션을 마크다운으로 해석해 계정 이름의 밑줄이 사라지는 식이었습니다.',
      '소개 안내 DM은 또 다른 문제였습니다. 인스타그램 공식 API는 계정이 먼저 대화를 시작하는 것을 허용하지 않아 화면 자동화가 필요했습니다. 무인으로 돌 때 가장 큰 위험은 "잘못 보내는 것"이었습니다.',
    ],
    design: [
      {
        // 출처: README '왜 하이브리드인가'
        title: '1. 게시와 DM을 나눈다 (하이브리드)',
        body: [
          '피드 게시는 공식 Graph API로 안정적으로 합니다. 공식 API가 허용하지 않는 DM만 안드로이드 에뮬레이터(PC에서 돌리는 가상 안드로이드 기기) 속 앱을 ADB(PC에서 안드로이드를 조작하는 명령 도구)·uiautomator2(화면 요소를 찾아 누르는 자동화 도구)로 조작하는 화면 자동화로 맡겼습니다. 두 경로를 나눠 두면 게시 쪽은 API 계약대로 검증할 수 있고, 화면 자동화의 불확실성은 DM 쪽 안전장치에 모을 수 있습니다.',
        ],
      },
      {
        // 출처: 선정 코드(1080 정사각 크롭·원본 크기 경고·Object Storage 업로드·캡션 템플릿), README 운영 원칙
        title: '2. 선정 단계에서 미리 막기',
        body: [
          '선별한 사진은 스크립트가 1080 정사각으로 잘라 저장소(Oracle Cloud Object Storage)에 올리고, 게시에 쓸 URL을 만듭니다. 원본이 작으면 키우기 전에 경고를 남겨, 해상도 검사를 "통과만 하는" 사진을 걸러 냅니다.',
          '캡션은 템플릿으로 만들고, 모든 글에 사진 출처와 "원치 않으시면 DM 주세요, 즉시 내려드립니다" 안내를 넣습니다. 세상을 떠난 토끼는 소개하지 않도록 프로필을 끝까지 확인합니다.',
        ],
      },
      {
        // 출처: README '게시 전 검증' 표(A~E)·'검사 항목 전체 보기', 검증 코드(PASS/WARN/FAIL, aHash·dHash)
        title: '3. 게시 전 5단계 검증 (A~E)',
        body: [
          'A 자동검사는 사진 수, 이미지 URL 접근, 해상도, 비율 혼재, 영상 섞임을 봅니다. 완전 중복과 비슷한 사진은 이미지 해시(aHash·dHash — 사진을 작은 지문 값으로 줄여 비교하는 방법)로 찾습니다. 캡션은 첫 줄 형식·계정 표기·오타·출처 표기·게시 거부 안내·길이·Notion 마크다운 잔재를 봅니다. 결과는 PASS/WARN/FAIL로 나오고, 인스타그램이 자동으로 지우는 멘션처럼 고칠 수 없는 것은 WARN으로 분리했습니다.',
          'B 육안검사는 해시로 잡히지 않는 것 — 사람·자막, 대상 일치, 화질, 같은 장면 반복, 커버, 광고·합성, 캡션과 사진의 일치(V1~V8) — 를 봅니다. 검토 에이전트가 판정하고, 반박 에이전트가 다시 따져 확정합니다.',
          'C Notion 큐에 등록할 때는 캡션의 밑줄을 이스케이프(글자 그대로 보이게 표시)합니다. D 저장값 재검사에서는 Notion에 저장된 값을 다시 읽어 A를 한 번 더 돌립니다. E 게시 전날에는 사진 링크가 만료되거나 바뀌지 않았는지 다시 확인합니다.',
        ],
        diagram: 'lucky-publish',
      },
      {
        // 출처: 게시 코드 (preflight → children → CAROUSEL → media_publish, --dry-run)
        title: '4. 게시 직전에도 한 번 더',
        body: [
          '게시 스크립트는 올리기 직전에 자동검사를 다시 돌려 FAIL이 하나라도 있으면 멈춥니다. 검증만 하는 모의 실행(--dry-run)을 따로 두었습니다. 통과하면 사진마다 캐러셀(여러 장을 넘겨 보는 게시물) 항목을 만든 뒤, 캐러셀 컨테이너를 만들어 게시합니다.',
        ],
      },
      {
        // 출처: 카드 story·achievement에 이미 공개한 안전장치만 (중복 방지·기존 대화 건너뛰기·전송 뒤 재확인·하루 상한·
        // 승인된 커밋+모의 실행·이상 징후 자동 중단·발송 경로 테스트 57개)
        title: '5. DM 자동화 — 지켜보지 않아도 잘못 보내지 않기',
        body: [
          '발송 기록에 더해, 대화창에 이전 메시지가 하나라도 있으면 건너뜁니다. 기록이 사라져도 같은 사람에게 두 번 보내지 않기 위해서입니다. 입력된 문구가 맞을 때만 전송하고, 전송 뒤 화면을 다시 읽어 확인된 건만 성공으로 셉니다. 하루 상한은 발송 기록으로 계산해 다시 실행해도 넘지 않습니다.',
          '실제 발송은 승인된 커밋과 변경 없는 작업 트리에서만 돌고, 모의 실행 모드를 따로 둡니다. GPU 과열·속도 제한, 감시 기록 끊김, 연속 실패, 차단 안내가 보이면 스스로 멈추고 멈춤 표시를 남깁니다. 사람이 확인하기 전에는 다시 돌지 않고, 이 발송 경로는 테스트 57개로 고정했습니다.',
        ],
        diagram: 'lucky-dm',
      },
    ],
    // 출처: 카드 achievement 그대로
    results: [
      '게시: 5단계 검증 + 이미지 해시 중복 사진 차단',
      'DM 자동화: 중복 발송 방지, 전송 뒤 화면 재확인, 이상 징후 시 자동 중단을 갖춘 안전장치 중심 설계',
      '발송 경로 테스트 57개',
    ],
    // 출처: 카드 stacks, README 배지(Python·Graph API·Notion·Oracle Cloud), 검증 코드(Pillow)
    stack: [
      { area: '게시', items: ['Python', 'Instagram Graph API', 'Notion API', 'Oracle Cloud Object Storage', 'Pillow (이미지 해시)'] },
      { area: 'DM 자동화', items: ['ADB', 'uiautomator2', 'Android 에뮬레이터', 'PowerShell'] },
    ],
    links: [
      { label: 'instagram', url: 'https://www.instagram.com/lucky_rabbit_0710/' },
      { label: 'tiktok', url: 'https://www.tiktok.com/@lucky_rabbit_0710' },
    ],
    linkNote: '저장소는 비공개입니다.',
  },
]

// ── 고르기 ──────────────────────────────────────────────────────────

export { detailPath } from '@/lib/detailPath'

/**
 * 내용까지 내보내는 상세: 화면에 보이는 프로젝트이고, draft가 아니거나 draft를 보이는 빌드일 때.
 * 배포 빌드(draft 숨김)에서는 비어 있을 수 있다 → 카드·상세 창에 '자세히 보기' 링크가 붙지 않는다.
 */
export function publishedDetails(showDrafts = SHOW_DRAFTS): ProjectDetail[] {
  const visible = new Set(projects.map((p) => p.id))
  return projectDetails.filter((d) => visible.has(d.id) && (showDrafts || !d.draft))
}

/** 정적 경로로 만들 id 전부. output: export는 generateStaticParams가 빈 배열이면 빌드를 막으므로(E87)
 *  draft도 경로는 만들되, 배포 빌드에서는 내용 없는 '준비 중' 페이지(noindex)로 낸다. */
export function detailRouteIds(): string[] {
  const known = new Set(allProjects.map((p) => p.id))
  return projectDetails.filter((d) => known.has(d.id)).map((d) => d.id)
}
