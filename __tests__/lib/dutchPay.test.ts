import { MAX_PEOPLE, MAX_TOTAL, clampPeople, parseWon, splitBill } from '@/lib/dutchPay'

describe('더치페이', () => {
  it('딱 나누어떨어지면 남는 돈이 없다', () => {
    expect(splitBill(30000, 3)).toEqual({ perPerson: 10000, collected: 30000, leftover: 0 })
  })

  it('안 나누어떨어지면 1원 단위로 올림', () => {
    expect(splitBill(10000, 3)).toEqual({ perPerson: 3334, collected: 10002, leftover: 2 })
  })

  it('단위를 고르면 그 단위로 올림', () => {
    expect(splitBill(10000, 3, 10)).toEqual({ perPerson: 3340, collected: 10020, leftover: 20 })
    expect(splitBill(10000, 3, 100)).toEqual({ perPerson: 3400, collected: 10200, leftover: 200 })
    expect(splitBill(47500, 4, 1000)).toEqual({ perPerson: 12000, collected: 48000, leftover: 500 })
  })

  it('한 명이면 총액 그대로(단위 올림만)', () => {
    expect(splitBill(12345, 1, 100)).toEqual({ perPerson: 12400, collected: 12400, leftover: 55 })
  })

  it('걷힌 돈은 언제나 총액 이상이고 남는 돈은 (단위 × 인원) 미만', () => {
    for (const unit of [1, 10, 100, 1000] as const) {
      for (let people = 1; people <= 12; people++) {
        for (const total of [1, 999, 10001, 33333, 1234567]) {
          const s = splitBill(total, people, unit)!
          expect(s.collected).toBeGreaterThanOrEqual(total)
          expect(s.leftover).toBeLessThan(unit * people)
          expect(s.perPerson % unit).toBe(0)
        }
      }
    }
  })

  it('잘못된 입력은 null', () => {
    expect(splitBill(0, 3)).toBeNull()
    expect(splitBill(-100, 3)).toBeNull()
    expect(splitBill(1000.5, 3)).toBeNull()
    expect(splitBill(MAX_TOTAL + 1, 3)).toBeNull()
    expect(splitBill(1000, 0)).toBeNull()
    expect(splitBill(1000, MAX_PEOPLE + 1)).toBeNull()
    expect(splitBill(1000, 2.5)).toBeNull()
    expect(splitBill(1000, 2, 5 as never)).toBeNull()
  })

  it('금액 입력은 쉼표·공백·원 표시를 무시한다', () => {
    expect(parseWon('12,000원')).toBe(12000)
    expect(parseWon(' 3 500 ')).toBe(3500)
    expect(parseWon('₩48,000')).toBe(48000)
    expect(parseWon('')).toBeNull()
    expect(parseWon('12.5')).toBeNull()
    expect(parseWon('-300')).toBeNull()
    expect(parseWon('abc')).toBeNull()
  })

  it('인원은 1~99로 자른다', () => {
    expect(clampPeople(0)).toBe(1)
    expect(clampPeople(150)).toBe(MAX_PEOPLE)
    expect(clampPeople(3.4)).toBe(3)
    expect(clampPeople(NaN)).toBe(1)
  })
})
