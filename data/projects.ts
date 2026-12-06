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
    id: 'byeoldori',
    title: '⭐ 별도리 (Byeoldori)',
    subtitle: '천체관측 교육 플랫폼',
    description: 'Android · Spring Boot · Unity · Next.js로 구성된 천체관측 교육 풀스택 서비스. 충북대학교 졸업작품.',
    story: '교육 콘텐츠를 코드로 직접 구현하는 방식은 기능이 늘어날수록 유지보수가 어려워진다는 한계를 발견했습니다. 이를 구조적 문제로 인식하고, 교육 시나리오를 JSON 데이터로 정의하고 이를 해석하는 실행 엔진 구조를 설계했습니다.',
    achievement: '평균 30~80단계에 이르는 복잡한 흐름을 데이터 기반으로 처리 — 코드 수정 없이 콘텐츠 추가 가능한 확장 아키텍처 구현',
    stacks: ['Java', 'Spring Boot', 'Cloud Run', 'Flutter', 'Unity', 'Next.js'],
    githubUrl: 'https://github.com/Astronomy-Software/Byeoldori_App',
    type: 'graduation',
    featured: true,
  },
  {
    id: 'raildock',
    title: '🚂 레일독 (Raildock)',
    subtitle: 'AI 기반 철도 시설물 유지보수 플랫폼',
    description: '철도 시설물 결함 이미지/영상 분석 AI 플랫폼. RAG/LLM 연동 + 대용량 미디어 처리 파이프라인.',
    story: '대용량 이미지·영상 파일을 백엔드 서버가 모두 처리하는 구조에서 성능 저하가 발생했습니다. 이를 트래픽 병목과 책임 과다 문제로 정의하고, 파일 전송과 데이터 처리를 분리하는 방향으로 구조를 재설계했습니다.',
    achievement: '파일 트래픽 약 80% 감소 · AI 데이터 접근 속도 40% 단축',
    stacks: ['Spring Boot', 'AWS S3', 'CloudFront', 'RAG/LLM', 'React'],
    githubUrl: 'https://github.com/Seobeomsu',
    type: 'team',
  },
  {
    id: 'club-homepage',
    title: '🏛 동아리 홈페이지',
    subtitle: '학과 동아리 커뮤니티 플랫폼',
    description: '족보 공유, 공지, 자유게시판 기능을 갖춘 학과 동아리 전용 커뮤니티 사이트.',
    story: '배포 후 족보 게시판 이용률이 매우 낮다는 것을 확인했습니다. 요구사항 1순위가 족보 공유였기에 사용자 인터뷰를 진행했고, 작성자 이름 노출에 대한 부담감이 주요 원인임을 파악했습니다.',
    achievement: '익명 마스킹 기능 구현 후 게시글 업로드 수 약 3배 증가',
    stacks: ['Spring Boot', 'JPA', 'MySQL', 'React'],
    githubUrl: 'https://github.com/Seobeomsu/club-homepage',
    type: 'personal',
  },

  // ── 2026 하반기 ───────────────────────────────────────────────
  // 출처: Seobeomsu/byeoltokki 저장소 코드와 라이브 사이트에서 확인한 사실만 기재.
  // byeoltokki, rabbit-farmer 저장소는 비공개라 githubUrl은 raildock처럼 프로필 URL로 두고,
  // 운영 사이트(liveUrl)를 주 링크로 노출한다.
  // 주소박스·음양력 변환기는 별토끼 안의 도구라 별토끼 카드 하나로 합쳤다(사용자 지시, 2026-12-06).
  // 증강장기만 따로 카드로 둔다.
  {
    id: 'byeoltokki',
    title: '🐰 별토끼 (byeoltokki.com)',
    subtitle: '생활 도구 모음 + 꿀팁 블로그',
    description:
      '음양력 변환기, 주소박스(한글 주소 → 해외결제 영문주소 필드 변환), 비밀번호/아이디 생성기, 요트 다이스 점수판과 도구별 가이드 글을 한 도메인에 모은 사이트. Next.js SSG를 Cloudflare Workers에 올려 운영 중.',
    story:
      '도구마다 사이트를 따로 두면 도메인, 배포, 검색 색인이 흩어집니다. 하나의 Next.js 앱에 도구별 라우트(/eumyang, /juso, /pw, /id, /yacht)와 네임스페이스로 분리한 마크다운 가이드를 모아 전부 빌드타임에 프리렌더하고, @opennextjs/cloudflare로 단일 Worker에 배포했습니다. 기존 Vercel 주소(jusobox, eumyang)는 301로 통합 도메인에 연결했습니다. 주소박스는 행안부 영문주소 API를 서버 라우트에서 키를 숨긴 채 프록시(6초 타임아웃)하고 응답을 순수 함수로 필드별 매핑합니다. 음양력 변환기는 상태를 갖는 korean-lunar-calendar를 호출마다 새 인스턴스 + 범위 검증 후 실패 시 null을 돌려주는 순수 함수 래퍼로 감쌌고(KASI 역법 기준 1391~2050년), 내용이 얇은 템플릿 페이지는 허브 페이지로 301 통합해 색인 품질을 관리했습니다.',
    achievement:
      '488개 페이지 전부 SSG, 재검증 없이 Workers 정적 자산을 읽기 전용 캐시로 서빙(R2/KV 등 추가 리소스 없음). 주소 가이드 20편·역법 가이드 19편, 쇼핑몰 프리셋, 음력 날짜 .ics 내보내기. 방문자/수익 수치는 TODO(확인 필요).',
    stacks: ['Next.js 16', 'React 19', 'TypeScript', 'Tailwind CSS v4', 'Cloudflare Workers', '@opennextjs/cloudflare', '행안부 주소 API', 'korean-lunar-calendar', 'Vitest'],
    githubUrl: 'https://github.com/Seobeomsu',
    liveUrl: 'https://byeoltokki.com',
    type: 'personal',
  },
  {
    // 출처: 별토끼 저장소 코드(위 별토끼 항목과 같은 출처)와 라이브 사이트 제목.
    // byeoltokki.com/janggi는 janggi.byeoltokki.com으로 연결된다(2026-12-06 확인).
    id: 'augment-janggi',
    title: '♟️ 증강장기',
    subtitle: '증강 카드를 얹은 웹 장기 게임 (별토끼)',
    description:
      '표준 장기에 TFT식 증강 카드 20종을 얹은 무료 웹 장기 게임. AI와 대국할 수 있고, 별토끼 사이트에서 운영 중.',
    story:
      '표준 장기 엔진 위에 증강을 Rules 플래그로 접어 넣는 구조(foldRules)로 설계해, 행마 생성과 AI 평가가 같은 규칙을 공유하도록 했습니다.',
    achievement:
      '3티어 20종 증강, 상차림 4종, 증강을 인식하는 평가 함수 기반 AI 대국 지원. 이용자 수치는 TODO(확인 필요).',
    stacks: ['Next.js 16', 'React 19', 'TypeScript', 'Cloudflare Workers', 'Vitest'],
    githubUrl: 'https://github.com/Seobeomsu',
    liveUrl: 'https://janggi.byeoltokki.com',
    type: 'personal',
  },
  {
    id: 'rabbit-farmer',
    title: '🥕 래빗 파머 (Rabbit Farmer)',
    subtitle: 'Unity 6.3 방치형 토끼 농장 게임 (개발 중)',
    description:
      'Unity 6000.3(6.3)으로 만드는 방치형 토끼 농장 게임. 비공개 저장소로 개발 진행 중. 모바일 타깃 여부와 공개 일정은 TODO(확인 필요).',
    story:
      '저장소에 README가 없어 기획 의도와 핵심 설계는 TODO(확인 필요)입니다. 저장소에는 docs/spec(architecture, game-design, modules), docs/plan, Assets/Tests, qa, tools 디렉터리가 있어 설계 문서와 테스트를 두고 개발하는 구조라는 점만 확인했습니다.',
    achievement: 'TODO(확인 필요): 공개 README가 없어 성과 서술 보류. 저장소 공개 또는 README 작성 후 채울 것.',
    stacks: ['Unity 6000.3.25f1', 'C#', 'TextMesh Pro'],
    githubUrl: 'https://github.com/Seobeomsu',
    type: 'personal',
  },

  // ── 임시(draft) — 사용자 확인 전 ───────────────────────────────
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
    achievement: '회사·서비스 소개만 기재. 맡은 업무와 성과는 공개 범위를 정한 뒤 추가.',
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
