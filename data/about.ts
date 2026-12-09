/** 강조 종류: strong(굵게), signal(틸 강조), amber(수치 강조). 인쇄용 이력서에서는 모두 굵게만 쓴다. */
export type Emphasis = 'strong' | 'signal' | 'amber'

/** 일부 구절만 강조하는 문단. 문자열은 그대로, 객체는 강조 구절. */
export type RichText = (string | { text: string; em: Emphasis })[]

/** 소개 문단 — 홈 About 섹션과 /resume/ 이 같이 쓴다 */
export const aboutParagraphs: RichText[] = [
  [
    '충북대학교 천문우주학과·소프트웨어학과(복수전공)를 졸업하고 ',
    { text: 'Java · Spring Boot 기반 백엔드 개발', em: 'strong' },
    '에 집중해왔습니다. 단순히 기능을 구현하는 것을 넘어, 문제의 ',
    { text: '본질을 정확히 정의', em: 'signal' },
    '하고 구조적으로 해결하는 것을 중요하게 생각합니다.',
  ],
  [
    '졸업 프로젝트 별도리에서는 ',
    { text: 'JSON 기반 실행 엔진', em: 'strong' },
    '을 설계했고, 레일독 프로젝트에서는 ',
    { text: 'S3/CloudFront 아키텍처 재설계', em: 'strong' },
    '로 파일 트래픽을 ',
    { text: '약 80%', em: 'amber' },
    '(추정) 줄였습니다.',
  ],
  [
    '오케스트라 동아리(라인필하모닉)에서 배운 ',
    { text: '팀워크와 호흡', em: 'strong' },
    '을 개발 협업에서도 실천합니다.',
  ],
]

export interface Strength {
  tag: string
  title: string
  desc: string
}

export const strengths: Strength[] = [
  { tag: 'DEFINE', title: '문제 정의 역량', desc: '사용자·서비스·시스템 레벨에서 문제를 다각도로 분석하고 본질을 파악합니다.' },
  { tag: 'DESIGN', title: '아키텍처 설계', desc: '확장성과 유지보수성을 고려한 구조 설계. 책임 분리 원칙을 실제 프로젝트에 적용합니다.' },
  { tag: 'PROVE', title: '결과로 확인', desc: '파일 트래픽 약 80% 감소(추정), 게시글 업로드 약 3배 증가처럼 실제로 무엇이 바뀌었는지 확인합니다.' },
]
