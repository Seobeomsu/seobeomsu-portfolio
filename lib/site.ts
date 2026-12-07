/**
 * 사이트 주소·소개 문구 한곳 모음 (메타데이터, JSON-LD, sitemap, robots, 이력서 페이지가 함께 쓴다).
 *
 * GitHub Pages 주소는 https://seobeomsu.github.io/seobeomsu-portfolio/ 이다.
 * - metadataBase에는 origin만 넣는다. Next가 파일 규칙 이미지(opengraph-image.png 등) 주소에 basePath를
 *   스스로 붙이므로, metadataBase에 basePath까지 넣으면 /seobeomsu-portfolio/ 가 두 번 붙는다.
 * - 그래서 canonical·og:url처럼 직접 쓰는 주소는 BASE_PATH를 앞에 붙여 쓴다.
 * - BASE_PATH는 next.config.ts의 repoBasePath와 같아야 한다.
 */
export const SITE_ORIGIN = 'https://seobeomsu.github.io'
export const BASE_PATH = '/seobeomsu-portfolio'
/** 배포 주소(끝 슬래시 포함, trailingSlash: true와 맞춤) */
export const SITE_URL = `${SITE_ORIGIN}${BASE_PATH}/`
export const RESUME_URL = `${SITE_URL}resume/`

export const GITHUB_URL = 'https://github.com/Seobeomsu'

export const PERSON_NAME = '서범수'
export const JOB_TITLE = '백엔드 개발자'

export const SITE_TITLE = '서범수 | 백엔드 개발자 포트폴리오'
export const SITE_DESCRIPTION =
  'Java · Spring Boot 백엔드 개발자 서범수의 포트폴리오. 문제를 정의하고 구조로 해결합니다 — 별도리(졸업작품), 레일독(KT 에이블스쿨 최우수상) 등 프로젝트와 경력.'
export const SITE_KEYWORDS = [
  '서범수',
  '백엔드 개발자',
  '백엔드',
  '포트폴리오',
  'Java',
  'Spring Boot',
  'Kotlin',
  'JPA',
  'MySQL',
  'AWS',
  'GCP',
  '신입 개발자',
  'KT 에이블스쿨',
  '충북대학교',
]
