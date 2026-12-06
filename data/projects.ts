export type ProjectType = 'graduation' | 'team' | 'personal'

export interface Project {
  id: string
  title: string
  subtitle: string
  description: string
  story: string
  achievement: string
  stacks: string[]
  githubUrl: string
  /** 운영 중인 서비스 주소. 있으면 카드/모달에 "live ↗" 링크가 붙는다. */
  liveUrl?: string
  /** liveUrl 대신 이름을 붙여 보여 줄 링크들 (예: instagram, tiktok). 있으면 live 링크 자리에 나온다. */
  links?: { label: string; url: string }[]
  type: ProjectType
  featured?: boolean
  /**
   * 사용자 확인 전 임시 문안. 개발 서버(next dev)나 NEXT_PUBLIC_SHOW_DRAFTS=1 빌드에서만 보이고,
   * 배포 빌드(GitHub Actions의 next build)에서는 빠진다. 카드에 '임시' 표시가 붙는다.
   */
  draft?: boolean
}

export const allProjects: Project[] = [
  {
    // 출처(2026-12-07 확인): Astronomy-Software/Byeoldori_App·_Server·_Web 저장소 README·코드·커밋, byeoldori.com.
    // 역할·규모 표현은 사용자가 정리한 이력 자료 기준([이직 준비] 세션 전달).
    id: 'byeoldori',
    title: '⭐ 별도리 (Byeoldori)',
    subtitle: '천체관측 교육 플랫폼 · 졸업작품(팀장)',
    description:
      'Android(Kotlin·Compose) 앱, Kotlin Spring Boot 서버, Next.js 웹으로 구성된 천체관측 교육 서비스. 충북대학교 졸업작품으로 완성한 뒤 웹 서비스(byeoldori.com)로 배포해 운영 중.',
    story:
      '교육 콘텐츠를 코드로 직접 구현하는 방식은 기능이 늘어날수록 유지보수가 어려워진다는 한계를 발견했습니다. 이를 구조적 문제로 보고, 교육 시나리오를 JSON 데이터로 정의한 뒤 이를 해석하는 실행 엔진(EduEngine) 구조를 설계했습니다. 별지도는 Stellarium Web을 WebView에 띄우고 Android 브리지로 연결해 약 20개의 제어 API로 다루고, 기상청 초단기예보 3차원 격자(약 22만 셀)는 O(1)로 조회합니다. 졸업 뒤 운영 단계에서는 기상청 API 혼잡 시 백오프와 누락 시각 재수집, 매일 DB 백업과 복원 연습, 블루그린 무중단 배포로 안정성을 다졌습니다.',
    achievement:
      '평균 30~80단계에 이르는 교육 흐름을 데이터 기반으로 처리 — 앱 업데이트 없이 콘텐츠 추가 가능. 졸업 후 웹 서비스로 운영 중.',
    stacks: ['Kotlin', 'Spring Boot', 'MySQL', 'MongoDB', 'Redis', 'Jetpack Compose', 'Next.js', 'Cloudflare Workers', 'Oracle Cloud'],
    githubUrl: 'https://github.com/Astronomy-Software/Byeoldori_App',
    liveUrl: 'https://byeoldori.com',
    type: 'graduation',
    featured: true,
  },
  {
    // 역할·수치 표현은 사용자가 정리한 이력 자료 기준([이직 준비] 세션 전달, 2026-12-07).
    // 비동기 파이프라인은 설계 참여만 했으므로 구현했다고 쓰지 않는다.
    id: 'raildock',
    title: '🚂 레일독 (Raildock)',
    subtitle: 'AI 기반 철도 시설물 유지보수 플랫폼 · KT 에이블스쿨 빅프로젝트 최우수상',
    description: '철도 시설물 결함 이미지·영상 분석 AI 플랫폼. 백엔드 리드로 AI 결과물 전달 구조와 챗봇 LLM API 연동을 맡음 (8주, 2026.01~02).',
    story: '대용량 이미지·영상 파일을 백엔드 서버가 모두 처리하는 구조에서 성능 저하가 발생했습니다. 이를 트래픽 병목과 책임 과다 문제로 정의하고, AI 결과물은 S3에 두고 CloudFront로 바로 전달하도록 파일 전송과 데이터 처리를 분리하는 구조를 설계·구축했습니다.',
    achievement: '파일 트래픽 약 80% 감소 · AI 모델 파일 접근 지연 40% 단축 · 최우수상(2026.03)',
    stacks: ['Kotlin', 'Spring Boot', 'AWS S3', 'CloudFront', 'RAG/LLM', 'React'],
    githubUrl: 'https://github.com/AIVLE-08-14/raildock-server',
    type: 'team',
  },
  {
    id: 'club-homepage',
    title: '🏛 동아리 홈페이지',
    subtitle: '학과 동아리 커뮤니티 플랫폼',
    description: '족보 공유, 공지, 자유게시판 기능을 갖춘 학과 동아리 전용 커뮤니티 사이트.',
    story: '배포 후 족보 게시판 이용률이 매우 낮다는 것을 확인했습니다. 요구사항 1순위가 족보 공유였기에 사용자 인터뷰를 진행했고, 작성자 이름 노출에 대한 부담감이 주요 원인임을 파악했습니다.',
    achievement: '작성자 이름을 가리는 익명 기능을 제안·반영한 뒤 게시글 업로드 수 약 3배 증가',
    stacks: ['Spring Boot', 'JPA', 'MySQL', 'React'],
    githubUrl: 'https://github.com/Seobeomsu',
    type: 'personal',
  },

  // ── 2026 하반기 ───────────────────────────────────────────────
  // 출처: Seobeomsu/byeoltokki 저장소 코드와 라이브 사이트에서 확인한 사실만 기재.
  // byeoltokki, rabbit-farmer 저장소는 비공개라 githubUrl은 raildock처럼 프로필 URL로 두고,
  // 운영 사이트(liveUrl)를 주 링크로 노출한다.
  // 주소박스·음양력 변환기는 별토끼 안의 도구라 별토끼 카드 하나로 합쳤다(사용자 지시, 2026-12-06).
  // 증강장기만 따로 카드로 둔다.
  {
    // 출처(2026-12-07 확인): Seobeomsu/byeoltokki src/lib/site.ts(TOOLS)·커밋, byeoltokki.com 메뉴와 sitemap.xml.
    // 방문자·수익·색인 수치는 비공개(docs/ops)라 쓰지 않는다.
    id: 'byeoltokki',
    title: '🐰 별토끼 (byeoltokki.com)',
    subtitle: '생활 도구 모음 + 꿀팁 블로그',
    description:
      '음양력 변환기, 주소박스(한글 주소 → 해외결제 영문주소), 비밀번호·아이디 생성기, 나이 계산기, D-Day, 글자수 세기, 더치페이, 단위 변환기, QR코드 생성기 등 도구 13종(게임 2종 포함)과 가이드 글 62편을 한 도메인에 모은 사이트. Next.js SSG를 Cloudflare Workers에 올려 운영 중.',
    story:
      '도구마다 사이트를 따로 두면 도메인, 배포, 검색 색인이 흩어집니다. 하나의 Next.js 앱에 도구별 라우트와 네임스페이스로 분리한 마크다운 가이드를 모아 전부 빌드 시점에 프리렌더하고, @opennextjs/cloudflare로 단일 Worker에 배포했습니다. 기존 Vercel 주소(jusobox, eumyang)는 영구 리디렉트(308)로 통합 도메인에 연결했습니다. 주소박스는 행안부 영문주소 API를 서버 라우트에서 키를 숨긴 채 프록시(6초 타임아웃)하고 응답을 순수 함수로 필드별 매핑합니다. 음양력 변환기는 상태를 갖는 korean-lunar-calendar를 호출마다 새 인스턴스를 만들고 범위를 검증해, 실패하면 null을 돌려주는 순수 함수 래퍼로 감쌌고(KASI 역법 기준 1391~2050년), 역법 글은 1차 자료와 대조해 고쳤습니다.',
    achievement:
      '도구 13종 · 가이드 글 62편(사이트맵 URL 92개), 1차 자료 대조로 음양력 글 18곳 정정, 쇼핑몰 주소 프리셋, 음력 날짜 .ics 내보내기.',
    stacks: ['Next.js 16', 'React 19', 'TypeScript', 'Tailwind CSS v4', 'Cloudflare Workers', '@opennextjs/cloudflare', '행안부 주소 API', 'korean-lunar-calendar', 'Vitest'],
    githubUrl: 'https://github.com/Seobeomsu',
    liveUrl: 'https://byeoltokki.com',
    type: 'personal',
  },
  {
    // 출처(2026-12-07 확인): 별토끼 저장소 src/lib/janggi·커밋, janggi.byeoltokki.com 라이브 페이지.
    id: 'augment-janggi',
    title: '♟️ 증강장기',
    subtitle: '증강 카드를 얹은 웹 장기 게임 (AI 대국 · 친구 대국)',
    description:
      '표준 장기에 TFT식 증강 카드 20종을 얹은 무료 웹 장기 게임. AI와 두거나 6자리 방 코드로 친구와 실시간으로 대국할 수 있음. 별토끼 사이트에서 운영 중.',
    story:
      '표준 장기 엔진 위에 증강을 Rules 플래그로 접어 넣는 구조(foldRules)로 설계해, 행마 생성과 AI 평가가 같은 규칙을 공유하도록 했습니다. AI는 알파베타 탐색(기본 3수, 종반 4수)에 정지 탐색을 더했습니다. 친구 대국은 Cloudflare Durable Object 방 하나가 판 상태를 소유하는 구조로 만들고, 증강 동시 비공개 선택(30초)·한 수 90초·재접속 60초를 지원하며, 방 생성·접속 빈도 제한과 Origin 확인, 빈 방 자동 정리로 남용을 막았습니다.',
    achievement:
      '3티어 20종 증강(병졸 8 · 맹장 6 · 대장군 6, 시작·20수·40수에 선택), 상차림 4종, AI 대국과 온라인 친구 대국. 규칙은 대한장기협회 규정과 대조해 정정.',
    stacks: ['Next.js 16', 'React 19', 'TypeScript', 'Cloudflare Workers', 'Cloudflare Durable Objects', 'Vitest'],
    githubUrl: 'https://github.com/Seobeomsu',
    liveUrl: 'https://janggi.byeoltokki.com',
    type: 'personal',
  },
  {
    // 출처(2026-12-07 확인): 비공개 저장소 Seobeomsu/rabbit-farmer(ui/restructure 브랜치) docs/spec·docs/plan·qa·테스트.
    // 2026-11-06 이름 변경(래빗 파머 → 파머 버니). 미출시, 결제·광고는 모의.
    id: 'rabbit-farmer',
    title: '🥕 파머 버니 (Farmer Bunny)',
    subtitle: 'Unity 6.3 방치형 토끼 농장 게임 (개발 중, 미출시)',
    description:
      '낮에는 토끼 일꾼들이 밭을 갈고 밤에는 달에서 떡을 찧는 방치형 농장 게임. 웨이브 4개와 수확 축제 보스로 이어지는 스테이지, 확장(환생)으로 영구 강화. Android·Windows 빌드, 비공개 개발 중.',
    story:
      '방치형 게임은 무작위 보상·시간 보상·세이브가 꼬이면 신뢰가 무너집니다. 게임 규칙을 엔진과 분리된 순수 C# Core에 모으고(.NET Standard 빌드로 엔진 참조 차단), 모든 무작위는 세이브에 함께 저장되는 시드 RNG에서, 모든 시간 보상은 신뢰 시각에서만 계산하게 했습니다. 세이브는 SHA-256 검증·백업 회전·손상본 격리로 지키고, 경제 곡선은 파이썬 시뮬레이터로 먼저 검증했습니다. 1080×2400 캡처 99장을 자동으로 재는 시각 게이트(글자 대비·최소 글자 크기 등)로 화면 결함을 머지 전에 걸러 냅니다.',
    achievement:
      'EditMode 테스트 약 1,200건(테스트 960개 + TestCase 273개), 시각 QA 게이트 자동화, 뽑기 확률 표시를 실제 추첨 표본 테스트로 고정, 결제 순서(지급 → 저장 → 저장 확인 → 구매 완료) 보강(모의 결제).',
    stacks: ['Unity 6000.3', 'C#', 'uGUI', 'TextMesh Pro', 'NUnit', 'Python'],
    githubUrl: 'https://github.com/Seobeomsu',
    type: 'personal',
  },

  // ── 2026-12-06 추가 (사용자 확인 후 공개) ────────────────────────
  // 행운토끼: 출처는 비공개 저장소 Seobeomsu/lucky-rabbit-campaign(게시)과 instagram-auto-send의
  // lucky-daily 브랜치(engine/lucky_daily.py, docs/lucky-daily-safety.md, 테스트)에서 확인한 사실.
  // 사용자 결정(2026-12-06): DM 자동화는 기능·안전 설계 수준으로 적는다.
  // 쓰지 않는 것: 발송 규모(건수), 받는 사람을 고르는 기준, 탐지 회피로 읽힐 수 있는 동작, 계정 운영 세부.
  {
    id: 'lucky-rabbit',
    title: '🍀 행운토끼 (Lucky Rabbit)',
    subtitle: '인스타그램 DM 자동화 + 토끼 크리에이터 소개 캠페인 운영',
    description:
      '회차마다 토끼 크리에이터 한 명을 "오늘의 행운토끼"로 소개하는 SNS 캠페인. 사진 선정 → 검증 → 게시 흐름과, 공식 API로는 할 수 없는 소개 안내 DM 발송을 안드로이드 앱 화면 자동화로 만들어 운영 중.',
    story:
      '게시 쪽은 사람이 매번 사진을 고르고 확인하면 중복 사진, 토끼가 아닌 동물 사진, 캡션 형식 실수가 반복돼, 게시 전 검증을 5단계로 나누고 중복·유사 사진을 이미지 해시(aHash/dHash)로 걸러 낸 뒤 Instagram Graph API로 예약 게시합니다. DM은 공식 API가 계정이 먼저 대화를 시작하는 것을 허용하지 않아, 안드로이드 에뮬레이터 속 인스타그램 앱을 ADB·uiautomator2로 조작하는 화면 자동화로 만들었습니다. 목표는 "지켜보지 않아도 잘못 보내지 않는 것"입니다. 발송 기록에 더해 대화창에 이전 메시지가 하나라도 있으면 건너뛰어 기록이 사라져도 두 번 보내지 않고, 입력된 문구가 맞을 때만 전송한 뒤 화면을 다시 읽어 전송을 확인하며, 확인되지 않은 건은 성공으로 치지 않습니다. 하루 상한은 발송 기록으로 계산해 다시 실행해도 넘지 않습니다. 실제 발송은 승인된 커밋·변경 없는 작업 트리에서만 돌고(모의 실행 모드 별도), GPU 과열·속도 제한·감시 기록 끊김, 연속 실패, 차단 안내가 보이면 스스로 멈추고 멈춤 표시를 남겨 사람이 확인하기 전에는 다시 돌지 않습니다.',
    achievement:
      '게시: 5단계 검증 + 이미지 해시 중복 사진 차단. DM 자동화: 중복 발송 방지, 전송 뒤 화면 재확인, 이상 징후 시 자동 중단을 갖춘 안전장치 중심 설계, 발송 경로 테스트 57개.',
    stacks: ['Python', 'ADB', 'uiautomator2', 'Android 에뮬레이터', 'Instagram Graph API', 'Notion API', 'Oracle Cloud Object Storage', 'PowerShell'],
    githubUrl: 'https://github.com/Seobeomsu',
    links: [
      { label: 'instagram', url: 'https://www.instagram.com/lucky_rabbit_0710/' },
      { label: 'tiktok', url: 'https://www.tiktok.com/@lucky_rabbit_0710' },
    ],
    type: 'personal',
  },
  // 바이엇: 사용자 지시(2026-12-06) "기본적인 바이엇의 내용만". 출처는 공식 사이트 byaht.com의 소개 문구와
  // 공개 기사(wowtale.net 2025-05-24). 사용자가 맡은 업무·성과는 받지 않았으므로 쓰지 않는다.
  {
    id: 'byaht',
    title: '💼 바이엇 (BYAHT)',
    subtitle: '인플루언서 마케팅 자동화 스타트업 · 글로우비(Glow.B)',
    description:
      '인플루언서 마케팅 대행사를 위한 AI 캠페인 운영 플랫폼 글로우비(Glow.B)를 만드는 스타트업(2023년 설립, 서울).',
    story:
      '글로우비는 크리에이터 모집과 협업 제안부터 콘텐츠 검수, 클라이언트 보고까지 캠페인 운영 과정을 자동화하고, 대행사 로고를 단 화이트라벨 고객 포털로 캠페인을 운영하게 해 주는 서비스입니다.',
    achievement: '글로우비: 크리에이터 모집·협업 제안·콘텐츠 검수·클라이언트 보고 자동화, 화이트라벨 고객 포털 (서비스 소개).',
    stacks: [],
    githubUrl: 'https://github.com/Seobeomsu',
    liveUrl: 'https://www.byaht.com',
    type: 'team',
  },
]

/** 임시 문안을 보일지: 개발 서버, 또는 미리보기 빌드에서 NEXT_PUBLIC_SHOW_DRAFTS=1일 때만 */
export const SHOW_DRAFTS =
  process.env.NODE_ENV === 'development' || process.env.NEXT_PUBLIC_SHOW_DRAFTS === '1'

/** 화면에 내보내는 프로젝트 목록. 배포 빌드에서는 draft가 빠진다. */
export const projects: Project[] = SHOW_DRAFTS ? allProjects : allProjects.filter((p) => !p.draft)
