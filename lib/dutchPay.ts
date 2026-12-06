/**
 * 더치페이 (별토끼 맛보기의 두 번째 도구). 별토끼 사이트의 도구를 옮긴 것이 아니라 카드 안 시연용 계산기다.
 * 1인당 금액은 고른 단위(1·10·100·1000원)로 올림하고, 그만큼 걷으면 남는 돈을 함께 보여 준다.
 */

export const DUTCH_UNITS = [1, 10, 100, 1000] as const
export type DutchUnit = (typeof DUTCH_UNITS)[number]

export const MAX_TOTAL = 100_000_000
export const MAX_PEOPLE = 99

export interface DutchSplit {
  /** 1인당 낼 돈(단위로 올림) */
  perPerson: number
  /** 모두 내면 걷히는 돈 */
  collected: number
  /** 걷힌 돈 - 총액 */
  leftover: number
}

/** "12,000원", " 12000 " 같은 입력 → 12000. 숫자가 없거나 음수·소수면 null */
export function parseWon(text: string): number | null {
  const s = text.replace(/[,\s원₩]/g, '')
  if (!/^\d+$/.test(s)) return null
  const n = Number(s)
  return Number.isSafeInteger(n) ? n : null
}

/** 잘못된 입력(총액 0 이하·상한 초과, 인원 1 미만·상한 초과·소수)이면 null */
export function splitBill(total: number, people: number, unit: DutchUnit = 1): DutchSplit | null {
  if (!Number.isInteger(total) || total <= 0 || total > MAX_TOTAL) return null
  if (!Number.isInteger(people) || people < 1 || people > MAX_PEOPLE) return null
  if (!DUTCH_UNITS.includes(unit)) return null
  const perPerson = Math.ceil(total / people / unit) * unit
  const collected = perPerson * people
  return { perPerson, collected, leftover: collected - total }
}

export function clampPeople(n: number): number {
  if (!Number.isFinite(n)) return 1
  return Math.max(1, Math.min(MAX_PEOPLE, Math.round(n)))
}
