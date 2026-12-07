/**
 * 화면 고정 문구(섹션 제목, 버튼, 접근성 이름 등) — 한국어.
 * 영어판은 data/en/ui.tsx. 구성 요소는 문구를 직접 쓰지 않고 useContent().ui 로 받는다.
 */
import type { ReactNode } from 'react'
import type { ProjectType } from '@/data/projects'
import { aboutParagraphs, strengths, type Emphasis, type RichText } from '@/data/about'

const EM_CLASS: Record<Emphasis, string> = {
  strong: 'text-fg font-medium',
  signal: 'text-signal font-medium',
  amber: 'text-amber font-medium',
}

/** data/about.ts의 강조 문단을 화면용 노드로 */
function renderRich(parts: RichText): ReactNode {
  return (
    <>
      {parts.map((part, i) =>
        typeof part === 'string' ? (
          part
        ) : (
          <strong key={i} className={EM_CLASS[part.em]}>
            {part.text}
          </strong>
        ),
      )}
    </>
  )
}

export interface UiStrings {
  /** <html lang> 값과 같다 */
  lang: string
  ownerName: string
  nav: {
    links: { label: string; href: string }[]
    resume: string
    /** 이력서 버튼 뒤에 화면 읽기 프로그램에만 붙는 설명 (영어판: 이력서가 한국어뿐임을 알림) */
    resumeNote?: string
    /** 언어 전환 묶음의 접근성 이름 */
    languageLabel: string
  }
  hero: {
    status: string
    tagline: string
    headline: ReactNode
    subcopy: string[]
    metrics: { value: number; prefix: string; suffix: string; label: string; dir: string; ctx: string }[]
    provenLabel: string
    ctaProjects: string
  }
  about: {
    heading: ReactNode
    paragraphs: ReactNode[]
    strengths: { tag: string; title: string; desc: string }[]
  }
  skills: { heading: ReactNode }
  projects: {
    heading: ReactNode
    hint3d: string
    hint2d: string
    viewLabel: string
    view3d: string
    view2d: string
  }
  gallery: {
    regionLabel: string
    prevLabel: string
    prev: string
    nextLabel: string
    next: string
  }
  card: {
    typeLabel: Record<ProjectType, string>
    draftBadge: string
    /** 링크 접근성 이름 뒤에 붙는 "(새 창)" */
    newWindow: string
    detailLabel: (title: string) => string
    detail: string
  }
  modal: {
    typeLabel: Record<ProjectType, string>
    close: string
    visitSite: string
    viewGithub: string
  }
  experience: { heading: ReactNode }
  contact: { heading: ReactNode; intro: string; resumeLabel: string }
}

export const uiKo: UiStrings = {
  lang: 'ko',
  ownerName: '서범수',
  nav: {
    links: [
      { label: '소개', href: '#about' },
      { label: '기술', href: '#skills' },
      { label: '프로젝트', href: '#projects' },
      { label: '경력', href: '#experience' },
      { label: '연락처', href: '#contact' },
    ],
    resume: '이력서',
    languageLabel: '언어',
  },
  hero: {
    status: '// 백엔드 개발자 · 구직 중',
    tagline: '01 — 문제를 구조로.',
    headline: (
      <>
        <span className="reveal block" style={{ ['--d' as string]: '0.18s' }}>문제를 정의하고</span>
        <span className="reveal block" style={{ ['--d' as string]: '0.26s' }}>
          구조로{' '}
          <span className="relative whitespace-nowrap text-signal">
            <span className="text-signal/60 font-mono font-normal">[</span>
            해결
            <span className="text-signal/60 font-mono font-normal">]</span>
          </span>
          합니다
          <span className="cursor-blink text-signal font-normal ml-1">▊</span>
        </span>
      </>
    ),
    subcopy: ['Java · Spring Boot 백엔드 개발자', '사용자 관점의 문제 정의부터 시스템 아키텍처 설계까지 직접 이어냅니다.'],
    metrics: [
      { value: 80, prefix: '−', suffix: '%', label: '파일 트래픽', dir: 'S3/CloudFront 재설계', ctx: 'RAILDOCK' },
      { value: 3, prefix: '×', suffix: '', label: '게시글 업로드', dir: '익명 마스킹 도입', ctx: 'CLUB' },
      { value: 40, prefix: '−', suffix: '%', label: 'AI 파일 접근 지연', dir: '데이터 접근 분리', ctx: 'RAILDOCK' },
    ],
    provenLabel: '측정된 성과',
    ctaProjects: '프로젝트 보기',
  },
  about: {
    heading: (
      <>
        저는 이런 <span className="text-signal">개발자</span>입니다
      </>
    ),
    // 소개 문단·강점은 data/about.ts 한곳에서 — 인쇄용 이력서(/resume/)와 같은 문구
    paragraphs: aboutParagraphs.map(renderRich),
    strengths,
  },
  skills: {
    heading: (
      <>
        기술 <span className="text-signal">스택</span>
      </>
    ),
  },
  projects: {
    heading: (
      <>
        주요 <span className="text-signal">프로젝트</span>
      </>
    ),
    hint3d: '드래그하거나 ← → 키로 넘겨 보세요 · 카드를 누르면 상세',
    hint2d: '모든 프로젝트를 한눈에',
    viewLabel: '보기 방식',
    view3d: '3D 회랑',
    view2d: '목록',
  },
  gallery: {
    regionLabel: '프로젝트 3D 회랑',
    prevLabel: '이전 프로젝트',
    prev: '이전',
    nextLabel: '다음 프로젝트',
    next: '다음',
  },
  card: {
    typeLabel: { graduation: '졸업작품 · 팀', team: '팀 프로젝트', personal: '개인 프로젝트' },
    draftBadge: '임시 · 확인 필요',
    newWindow: '(새 창)',
    detailLabel: (title) => `${title} 상세 보기`,
    detail: '상세',
  },
  modal: {
    typeLabel: { graduation: '졸업작품', team: '팀 프로젝트', personal: '개인 프로젝트' },
    close: '닫기',
    visitSite: '사이트 보기',
    viewGithub: 'github에서 보기',
  },
  experience: {
    heading: (
      <>
        경력 / <span className="text-signal">학력</span>
      </>
    ),
  },
  contact: {
    heading: (
      <>
        함께 <span className="text-signal">일해요</span>
      </>
    ),
    intro: '새로운 기회와 도전에 언제나 열려 있습니다.',
    resumeLabel: '이력서 (인쇄 · PDF로 저장)',
  },
}
