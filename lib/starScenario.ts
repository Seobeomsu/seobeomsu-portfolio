/**
 * 별도리 맛보기: "교육 시나리오를 데이터로 정의하고 실행 엔진이 해석한다"는 구조를 아주 작게 흉내 낸 것.
 * 시나리오(SCENARIO)는 단계 목록 데이터이고, stateAt()이 처음부터 n단계까지 차례로 적용해 화면 상태를 만든다.
 * 실제 별도리 콘텐츠가 아니라 북두칠성 → 북극성 찾기 예시다. 순수 함수라 단위 테스트한다.
 * 별 자리는 적경·적위로 두고, 화면 위치는 lib/starMap.ts의 투영으로 구한다.
 */
import type { SkyPoint, View } from '@/lib/starMap'

export interface Star extends SkyPoint {
  id: string
  name: string
  /** 겉보기 등급(작을수록 밝다) */
  mag: number
}

/** 적경(시)·적위(도)는 J2000 근삿값(소수 둘째 자리) */
export const STARS: Star[] = [
  { id: 'alkaid', name: '알카이드', ra: 13.79, dec: 49.31, mag: 1.86 },
  { id: 'mizar', name: '미자르', ra: 13.4, dec: 54.93, mag: 2.23 },
  { id: 'alioth', name: '알리오스', ra: 12.9, dec: 55.96, mag: 1.77 },
  { id: 'megrez', name: '메그레즈', ra: 12.26, dec: 57.03, mag: 3.31 },
  { id: 'phecda', name: '페크다', ra: 11.9, dec: 53.69, mag: 2.44 },
  { id: 'merak', name: '메라크', ra: 11.03, dec: 56.38, mag: 2.37 },
  { id: 'dubhe', name: '두베', ra: 11.06, dec: 61.75, mag: 1.79 },
  { id: 'polaris', name: '북극성', ra: 2.53, dec: 89.26, mag: 1.98 },
]

/** 시나리오가 시야를 옮기는 자리(별도리 EduEngine이 별지도 시야를 제어하는 것을 작게 흉내) */
export const VIEWS = {
  dipper: { ra: 12.4, dec: 55.5 },
  guide: { ra: 11.3, dec: 72.5 },
  polaris: { ra: 11.3, dec: 75 },
} satisfies Record<string, View>

export type Step = (
  | { say: string }
  | { say: string; light: string[] }
  | { say: string; link: [string, string][] }
  | { say: string; focus: string[] }
  | { say: string; guide: [string, string] }
) & { view?: View }

export const SCENARIO: Step[] = [
  { say: '하늘을 끌어 보거나 "다음"을 눌러 따라가 보세요.', view: VIEWS.dipper },
  {
    say: '국자 모양의 일곱 별, 북두칠성이에요.',
    light: ['alkaid', 'mizar', 'alioth', 'megrez', 'phecda', 'merak', 'dubhe'],
    view: VIEWS.dipper,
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
  { say: '메라크에서 두베 쪽으로 쭉 이어 가면…', guide: ['merak', 'polaris'], view: VIEWS.guide },
  { say: '북극성! 북쪽 하늘의 길잡이예요.', light: ['polaris'], view: VIEWS.polaris },
]

export interface SceneState {
  caption: string
  lit: string[]
  links: [string, string][]
  focus: string[]
  guide: [string, string] | null
  /** 지금까지 마지막으로 정한 시야(없으면 null) */
  view: View | null
}

export const EMPTY_SCENE: SceneState = { caption: '', lit: [], links: [], focus: [], guide: null, view: null }

/** 한 단계를 적용한다. 원래 상태는 바꾸지 않는다. focus는 그 단계에서만 유지된다. */
export function applyStep(state: SceneState, step: Step): SceneState {
  const next: SceneState = { ...state, caption: step.say, focus: [] }
  if ('light' in step) next.lit = [...state.lit, ...step.light.filter((id) => !state.lit.includes(id))]
  if ('link' in step) next.links = [...state.links, ...step.link]
  if ('focus' in step) next.focus = [...step.focus]
  if ('guide' in step) next.guide = step.guide
  if (step.view) next.view = step.view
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
