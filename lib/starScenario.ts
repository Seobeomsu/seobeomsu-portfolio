/**
 * 별도리 맛보기: "교육 시나리오를 데이터로 정의하고 실행 엔진이 해석한다"는 구조를 아주 작게 흉내 낸 것.
 * 시나리오(SCENARIO)는 단계 목록 데이터이고, stateAt()이 처음부터 n단계까지 차례로 적용해 화면 상태를 만든다.
 * 실제 별도리 콘텐츠가 아니라 북두칠성 → 북극성 찾기 예시다. 순수 함수라 단위 테스트한다.
 */

export interface Star {
  id: string
  name: string
  x: number
  y: number
  /** 밝기에 따른 반지름 */
  r: number
}

/** viewBox 0 0 280 150 기준의 도식(실제 각거리 비율이 아님) */
export const STARS: Star[] = [
  { id: 'alkaid', name: '알카이드', x: 18, y: 112, r: 2.6 },
  { id: 'mizar', name: '미자르', x: 42, y: 100, r: 2.6 },
  { id: 'alioth', name: '알리오스', x: 64, y: 98, r: 2.8 },
  { id: 'megrez', name: '메그레즈', x: 84, y: 102, r: 2 },
  { id: 'phecda', name: '페크다', x: 90, y: 126, r: 2.4 },
  { id: 'merak', name: '메라크', x: 116, y: 132, r: 2.5 },
  { id: 'dubhe', name: '두베', x: 124, y: 106, r: 2.8 },
  { id: 'polaris', name: '북극성', x: 160, y: 18, r: 3 },
]

export type Step =
  | { say: string }
  | { say: string; light: string[] }
  | { say: string; link: [string, string][] }
  | { say: string; focus: string[] }
  | { say: string; guide: [string, string] }

export const SCENARIO: Step[] = [
  { say: '밤하늘을 같이 볼까요? "다음"을 눌러 따라가 보세요.' },
  {
    say: '국자 모양의 일곱 별, 북두칠성이에요.',
    light: ['alkaid', 'mizar', 'alioth', 'megrez', 'phecda', 'merak', 'dubhe'],
  },
  {
    say: '별을 이어 국자를 그려요.',
    link: [
      ['alkaid', 'mizar'],
      ['mizar', 'alioth'],
      ['alioth', 'megrez'],
      ['megrez', 'phecda'],
      ['phecda', 'merak'],
      ['merak', 'dubhe'],
      ['dubhe', 'megrez'],
    ],
  },
  { say: '국자 끝의 두 별, 메라크와 두베를 봐요.', focus: ['merak', 'dubhe'] },
  { say: '메라크에서 두베 쪽으로 쭉 이어 가면…', guide: ['merak', 'polaris'] },
  { say: '북극성! 북쪽 하늘의 길잡이예요.', light: ['polaris'] },
]

export interface SceneState {
  caption: string
  lit: string[]
  links: [string, string][]
  focus: string[]
  guide: [string, string] | null
}

export const EMPTY_SCENE: SceneState = { caption: '', lit: [], links: [], focus: [], guide: null }

/** 한 단계를 적용한다. 원래 상태는 바꾸지 않는다. focus는 그 단계에서만 유지된다. */
export function applyStep(state: SceneState, step: Step): SceneState {
  const next: SceneState = { ...state, caption: step.say, focus: [] }
  if ('light' in step) next.lit = [...state.lit, ...step.light.filter((id) => !state.lit.includes(id))]
  if ('link' in step) next.links = [...state.links, ...step.link]
  if ('focus' in step) next.focus = [...step.focus]
  if ('guide' in step) next.guide = step.guide
  return next
}

/** 0..n단계까지 적용한 상태. n은 범위 밖이면 잘라 낸다. */
export function stateAt(steps: Step[], n: number): SceneState {
  if (steps.length === 0) return EMPTY_SCENE
  const last = clampStep(n, steps.length)
  return steps.slice(0, last + 1).reduce(applyStep, EMPTY_SCENE)
}

export function clampStep(n: number, len: number) {
  return Math.max(0, Math.min(len - 1, Math.floor(n)))
}

/** 배경의 작은 별들: 같은 씨앗이면 언제나 같은 자리(서버·브라우저 결과가 같도록) */
export function backgroundStars(count: number, seed = 7, w = 280, h = 150) {
  let s = seed >>> 0
  const rand = () => {
    // mulberry32
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  return Array.from({ length: count }, () => ({
    x: Math.round(rand() * w * 10) / 10,
    y: Math.round(rand() * h * 10) / 10,
    r: 0.5 + Math.round(rand() * 8) / 10,
  }))
}

const LEVELS = [0.35, 0.6, 1] as const

/**
 * 반짝임: tick(정수)마다 별 i의 밝기. 한 번에 일부 별만 바뀌므로 화면 변화(=텍스처 다시 올리기)가 적다.
 * 결정적이라 테스트·재현이 쉽다.
 */
export function twinkle(i: number, tick: number): number {
  const phase = Math.floor((tick + i * 3) / 4)
  const h = Math.imul(phase ^ (i * 2654435761), 2246822519) >>> 0
  return LEVELS[h % LEVELS.length]
}
