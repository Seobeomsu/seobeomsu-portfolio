import { FILES, RANKS, at, initialBoard, legalMoves, movePiece, posName, type Board, type Piece } from '@/lib/janggiMoves'

const empty = (): (Piece | null)[] => Array(FILES * RANKS).fill(null)
const place = (b: (Piece | null)[], x: number, y: number, p: Piece) => {
  b[y * FILES + x] = p
  return b
}
const set = (ps: readonly (readonly [number, number])[] | null) => new Set((ps ?? []).map(([x, y]) => `${x},${y}`))

describe('표준 첫 배치', () => {
  const b = initialBoard()
  it('말 32개, 양쪽 16개씩', () => {
    const pieces = b.filter(Boolean) as Piece[]
    expect(pieces).toHaveLength(32)
    expect(pieces.filter((p) => p.side === 'han')).toHaveLength(16)
  })
  it('한은 마상상마, 초는 상마상마', () => {
    expect([1, 2, 6, 7].map((x) => at(b, x, 0)!.kind)).toEqual(['ma', 'sang', 'sang', 'ma'])
    expect([1, 2, 6, 7].map((x) => at(b, x, 9)!.kind)).toEqual(['sang', 'ma', 'sang', 'ma'])
    expect(at(b, 4, 1)).toEqual({ side: 'han', kind: 'gung' })
    expect(at(b, 4, 8)).toEqual({ side: 'cho', kind: 'gung' })
  })
})

describe('첫 배치에서의 행마', () => {
  const b = initialBoard()
  it('초 차(왼쪽 아래)는 자기 졸에 막혀 위로 두 칸만', () => {
    expect(set(legalMoves(b, 0, 9))).toEqual(set([[0, 8], [0, 7]]))
  })
  it('초 마(왼쪽): 오른쪽 위 한 곳(왼쪽 위는 자기 포가 있음)', () => {
    expect(set(legalMoves(b, 2, 9))).toEqual(set([[3, 7]]))
  })
  it('초 마(오른쪽): 위로 두 곳', () => {
    expect(set(legalMoves(b, 7, 9))).toEqual(set([[6, 7], [8, 7]]))
  })
  it('한 마(왼쪽): 아래로 두 곳', () => {
    expect(set(legalMoves(b, 1, 0))).toEqual(set([[0, 2], [2, 2]]))
  })
  it('차·마가 아니거나 빈 칸이면 null', () => {
    expect(legalMoves(b, 4, 8)).toBeNull() // 궁
    expect(legalMoves(b, 1, 7)).toBeNull() // 포
    expect(legalMoves(b, 4, 4)).toBeNull() // 빈 칸
  })
})

describe('차', () => {
  it('곧게 미끄러지다가 상대 말은 잡고 멈추고, 자기 말 앞에서 멈춘다', () => {
    const b = empty()
    place(b, 0, 5, { side: 'cho', kind: 'cha' })
    place(b, 0, 3, { side: 'han', kind: 'byeong' })
    place(b, 2, 5, { side: 'cho', kind: 'byeong' })
    const m = set(legalMoves(b, 0, 5))
    expect(m).toEqual(set([[0, 4], [0, 3], [0, 6], [0, 7], [0, 8], [0, 9], [1, 5]]))
  })

  it('상대 궁은 잡을 수 없는 칸(장군 규칙은 생략)', () => {
    const b = empty()
    place(b, 4, 5, { side: 'cho', kind: 'cha' })
    place(b, 4, 1, { side: 'han', kind: 'gung' })
    const m = set(legalMoves(b, 4, 5))
    expect(m.has('4,2')).toBe(true)
    expect(m.has('4,1')).toBe(false)
    expect(m.has('4,0')).toBe(false)
  })

  it('궁성 모서리에서는 대각선을 따라 반대쪽 모서리까지', () => {
    const b = empty()
    place(b, 3, 7, { side: 'cho', kind: 'cha' })
    const m = set(legalMoves(b, 3, 7))
    expect(m.has('4,8')).toBe(true)
    expect(m.has('5,9')).toBe(true)
    expect(m.has('4,6')).toBe(false) // 궁성 밖 대각선은 없음
  })

  it('궁성 가운데에서는 네 모서리로, 가운데가 막히면 대각선으로 못 넘는다', () => {
    const b = empty()
    place(b, 4, 1, { side: 'han', kind: 'cha' })
    const m = set(legalMoves(b, 4, 1))
    for (const k of ['3,0', '5,0', '3,2', '5,2']) expect(m.has(k)).toBe(true)

    const c = empty()
    place(c, 3, 7, { side: 'cho', kind: 'cha' })
    place(c, 4, 8, { side: 'cho', kind: 'gung' })
    const n = set(legalMoves(c, 3, 7))
    expect(n.has('4,8')).toBe(false)
    expect(n.has('5,9')).toBe(false)
  })

  it('궁성 대각선이 아닌 변의 가운데(4,0)에서는 대각선이 없다', () => {
    const b = empty()
    place(b, 4, 0, { side: 'han', kind: 'cha' })
    const m = set(legalMoves(b, 4, 0))
    expect(m.has('3,1')).toBe(false)
    expect(m.has('5,1')).toBe(false)
  })
})

describe('마', () => {
  it('빈 판 가운데에서 여덟 곳', () => {
    const b = empty()
    place(b, 4, 4, { side: 'cho', kind: 'ma' })
    expect(legalMoves(b, 4, 4)).toHaveLength(8)
  })

  it('곧은 첫 칸이 막히면(멱) 그쪽 두 곳을 못 간다', () => {
    const b = empty()
    place(b, 4, 4, { side: 'cho', kind: 'ma' })
    place(b, 4, 3, { side: 'han', kind: 'byeong' })
    const m = set(legalMoves(b, 4, 4))
    expect(m.size).toBe(6)
    expect(m.has('3,2')).toBe(false)
    expect(m.has('5,2')).toBe(false)
  })

  it('판 모서리에서는 두 곳, 자기 말 자리는 못 가고 상대 말은 잡는다', () => {
    const b = empty()
    place(b, 0, 0, { side: 'han', kind: 'ma' })
    place(b, 1, 2, { side: 'han', kind: 'byeong' })
    place(b, 2, 1, { side: 'cho', kind: 'byeong' })
    expect(set(legalMoves(b, 0, 0))).toEqual(set([[2, 1]]))
  })
})

describe('옮기기', () => {
  it('갈 수 있는 칸이면 옮기고 잡힌 말은 사라진다', () => {
    const b = empty()
    place(b, 0, 5, { side: 'cho', kind: 'cha' })
    place(b, 0, 3, { side: 'han', kind: 'byeong' })
    const next = movePiece(b, [0, 5], [0, 3])
    expect(at(next, 0, 3)).toEqual({ side: 'cho', kind: 'cha' })
    expect(at(next, 0, 5)).toBeNull()
    expect(next.filter(Boolean)).toHaveLength(1)
    expect(at(b, 0, 3)!.kind).toBe('byeong') // 원래 판은 그대로
  })

  it('갈 수 없는 칸이면 원래 판', () => {
    const b: Board = initialBoard()
    expect(movePiece(b, [0, 9], [0, 6])).toBe(b)
    expect(movePiece(b, [4, 8], [4, 7])).toBe(b)
  })

  it('자리 이름', () => {
    expect(posName([0, 9])).toBe('위에서 10째 줄 왼쪽에서 1째 칸')
  })
})
