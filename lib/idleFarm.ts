/**
 * 파머 버니 맛보기: 아주 작은 방치형 밭. 실제 게임 규칙이 아니라 카드 안에서 도는 시연용 상태 기계다.
 *
 * 밭 한 칸: 빈 땅 → (누르기) 간 땅 → (누르기) 심음 → (시간) 자람 → 다 자람 → (토끼 일꾼 또는 누르기) 수확 → 간 땅
 * 토끼 일꾼은 한 틱마다 다 자란 칸 하나를 거두고 WORKER_REST 틱 쉰다. 모든 함수는 순수 함수라 단위 테스트한다.
 */

export const GROW_TICKS = 3
export const WORKER_REST = 1

export type Tile =
  | { state: 'empty' }
  | { state: 'tilled' }
  | { state: 'growing'; age: number }
  | { state: 'ripe' }

export interface Farm {
  tiles: Tile[]
  carrots: number
  /** 토끼 일꾼이 서 있는 칸 */
  worker: number
  /** 일꾼이 다시 일할 때까지 남은 틱 */
  rest: number
}

export type TapAction = 'till' | 'plant' | 'harvest' | 'wait'

const EMPTY: Tile = { state: 'empty' }
const TILLED: Tile = { state: 'tilled' }
const RIPE: Tile = { state: 'ripe' }

export function newFarm(size = 8): Farm {
  return { tiles: Array.from({ length: size }, () => EMPTY), carrots: 0, worker: 0, rest: 0 }
}

/** 맛보기를 열었을 때의 밭: 곧바로 일꾼이 거두는 모습이 보이도록 몇 칸을 채워 둔다 */
export function demoFarm(): Farm {
  return {
    tiles: [RIPE, { state: 'growing', age: 1 }, TILLED, EMPTY, EMPTY, { state: 'growing', age: 0 }, TILLED, EMPTY],
    carrots: 0,
    worker: 3,
    rest: 0,
  }
}

/** 시간이 흘러도 아무것도 바뀌지 않는 밭(자라는 칸도, 다 자란 칸도 없음). 이때는 시계를 돌리지 않는다. */
export function isIdle(farm: Farm): boolean {
  return farm.tiles.every((t) => t.state === 'empty' || t.state === 'tilled')
}

/** 칸을 눌렀을 때. 범위 밖이면 그대로. */
export function tapTile(farm: Farm, i: number): { farm: Farm; action: TapAction } {
  const tile = farm.tiles[i]
  if (!tile) return { farm, action: 'wait' }
  const put = (t: Tile, extra: Partial<Farm> = {}) => ({
    ...farm,
    ...extra,
    tiles: farm.tiles.map((old, j) => (j === i ? t : old)),
  })
  switch (tile.state) {
    case 'empty':
      return { farm: put(TILLED), action: 'till' }
    case 'tilled':
      return { farm: put({ state: 'growing', age: 0 }), action: 'plant' }
    case 'ripe':
      return { farm: put(TILLED, { carrots: farm.carrots + 1 }), action: 'harvest' }
    case 'growing':
      return { farm, action: 'wait' }
  }
}

/** 일꾼과 가장 가까운 다 자란 칸(같으면 앞 칸). 없으면 -1 */
export function nearestRipe(farm: Farm): number {
  let best = -1
  farm.tiles.forEach((t, i) => {
    if (t.state !== 'ripe') return
    if (best < 0 || Math.abs(i - farm.worker) < Math.abs(best - farm.worker)) best = i
  })
  return best
}

/**
 * 한 틱. 먼저 일꾼이 (쉬는 중이 아니면) 이미 다 자란 칸 하나를 거두고, 그다음 심은 칸이 한 단계 자란다.
 * 그래서 막 다 자란 칸은 적어도 한 틱 동안 보인다. 아무것도 바뀌지 않으면 같은 객체를 돌려준다.
 */
export function tick(farm: Farm): Farm {
  if (isIdle(farm)) return farm
  let { carrots, worker, rest } = farm
  let tiles = farm.tiles
  if (rest > 0) {
    rest -= 1
  } else {
    const r = nearestRipe(farm)
    if (r >= 0) {
      tiles = tiles.map((t, j) => (j === r ? TILLED : t))
      carrots += 1
      worker = r
      rest = WORKER_REST
    }
  }
  tiles = tiles.map((t) => {
    if (t.state !== 'growing') return t
    return t.age + 1 >= GROW_TICKS ? RIPE : { state: 'growing', age: t.age + 1 }
  })
  return { tiles, carrots, worker, rest }
}

export function tileLabel(tile: Tile, i: number): string {
  const n = `밭 ${i + 1}`
  switch (tile.state) {
    case 'empty':
      return `${n}: 빈 땅. 눌러서 갈기`
    case 'tilled':
      return `${n}: 간 땅. 눌러서 당근 심기`
    case 'growing':
      return `${n}: 자라는 중 (${tile.age + 1}/${GROW_TICKS})`
    case 'ripe':
      return `${n}: 다 자란 당근. 눌러서 수확`
  }
}

export const ACTION_TEXT: Record<TapAction, string> = {
  till: '밭을 갈았어요.',
  plant: '당근을 심었어요.',
  harvest: '당근을 거뒀어요.',
  wait: '아직 자라는 중이에요.',
}
