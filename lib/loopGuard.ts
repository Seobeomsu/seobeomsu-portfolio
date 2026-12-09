/**
 * 안전망 (순수 — 단위 테스트한다). 3D가 끝나지 않는 루프에 빠지면 2D로 물러나게 하는 데 쓴다.
 *
 * - frameGuard: rAF 루프가 '진전(입력)' 없이 N프레임 넘게 돌면 false. 정상이면 시차·스프링은 수십~백여 프레임에 멈춘다.
 * - rateGuard: 어떤 일이 시간 창 안에 너무 자주 일어나면 false (paint 폭주, 컨텍스트 주고받기 반복 등).
 */

/** 입력 없이 이만큼 연속으로 프레임이 돌면 비정상(약 10초 @60fps) */
export const MAX_IDLE_FRAMES = 600

export interface FrameGuard {
  /** 한 프레임 돌았다. 한도를 넘으면 false */
  frame(): boolean
  /** 입력·스크롤 등 진전이 있었다 → 다시 센다 */
  progress(): void
  /** 루프가 멈췄다 → 다시 센다 */
  reset(): void
  readonly count: number
}

export function frameGuard(max = MAX_IDLE_FRAMES): FrameGuard {
  let n = 0
  return {
    frame() {
      n += 1
      return n <= max
    },
    progress() {
      n = 0
    },
    reset() {
      n = 0
    },
    get count() {
      return n
    },
  }
}

export interface RateGuard {
  /** 지금(now ms) 한 번 일어났다. 창 안 횟수가 한도를 넘으면 false */
  hit(now: number): boolean
  readonly count: number
}

export function rateGuard(max: number, windowMs: number): RateGuard {
  const times: number[] = []
  return {
    hit(now: number) {
      times.push(now)
      while (times.length && now - times[0] > windowMs) times.shift()
      return times.length <= max
    },
    get count() {
      return times.length
    },
  }
}

/** paint 이벤트: 정상은 프레임당 많아야 1번(2초에 120번). 2초에 300번을 넘으면 폭주로 본다 */
export const PAINT_STORM = { max: 300, windowMs: 2000 }
