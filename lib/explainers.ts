/**
 * 레일독·동아리 홈페이지 맛보기: 카드에 이미 적힌 사실만으로 만든 작은 비교 도식의 데이터.
 * 새 수치를 만들지 않는다(레일독은 카드의 "약 80%", 동아리는 카드의 "약 3배"만).
 */

// ── 레일독: AI 결과물 전달 경로 ─────────────────────────────────────
export type DeliveryMode = 'server' | 'direct'
export type NodeId = 'user' | 'server' | 's3' | 'cdn'
export interface Edge {
  from: NodeId
  to: NodeId
  /** file: 대용량 이미지·영상 / data: 그 밖의 데이터 처리 */
  carries: 'file' | 'data'
}

export const NODE_LABEL: Record<NodeId, string> = {
  user: '사용자',
  server: '백엔드 서버',
  s3: 'S3 (AI 결과물)',
  cdn: 'CloudFront',
}

/** 화살표 방향은 파일·데이터가 흘러가는 쪽 */
export function deliveryPath(mode: DeliveryMode): Edge[] {
  if (mode === 'server') {
    return [
      { from: 's3', to: 'server', carries: 'file' },
      { from: 'server', to: 'user', carries: 'file' },
      { from: 'server', to: 'user', carries: 'data' },
    ]
  }
  return [
    { from: 's3', to: 'cdn', carries: 'file' },
    { from: 'cdn', to: 'user', carries: 'file' },
    { from: 'server', to: 'user', carries: 'data' },
  ]
}

/** 파일이 백엔드 서버를 지나가는지 */
export const filesThroughServer = (mode: DeliveryMode) =>
  deliveryPath(mode).some((e) => e.carries === 'file' && (e.from === 'server' || e.to === 'server'))

export const DELIVERY_TEXT: Record<DeliveryMode, { title: string; body: string }> = {
  server: {
    title: '서버 경유',
    body: '대용량 이미지·영상 파일을 백엔드 서버가 모두 처리 → 트래픽 병목과 책임 과다.',
  },
  direct: {
    title: 'S3 + CloudFront 직접 전달',
    body: 'AI 결과물은 S3에 두고 CloudFront로 바로 전달, 서버는 데이터 처리만 → 파일 트래픽 약 80% 감소(추정).',
  },
}

// ── 동아리 홈페이지: 작성자 이름 익명 마스킹 ────────────────────────────
export interface MockPost {
  title: string
  author: string
}

/** 예시 글. 이름은 흔히 쓰는 예시 이름이다. */
export const MOCK_POSTS: MockPost[] = [
  { title: '[족보] 자료구조 기말 정리', author: '홍길동' },
  { title: '[족보] 운영체제 중간 문제 복기', author: '김철수' },
  { title: '[족보] 컴퓨터구조 과제 풀이', author: '이영희' },
]

export const ANON = '익명'

export function displayAuthor(author: string, anonymous: boolean): string {
  return anonymous ? ANON : author
}
