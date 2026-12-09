/**
 * 증강장기 맛보기: 표준 장기판 위에서 차(車)·마(馬)의 행마만 계산한다(증강·AI 없음).
 * 실제 증강장기 엔진을 옮긴 것이 아니라 카드 안 시연용 작은 행마 생성기다. 순수 함수라 단위 테스트한다.
 *
 * 좌표: x = 세로줄 0~8(왼쪽부터), y = 가로줄 0~9(위가 한(漢), 아래가 초(楚)).
 * 단순화: 자기 궁이 장군을 받게 되는 수인지는 따지지 않고, 상대 궁은 잡을 수 없는 칸으로 둔다.
 */

export type Side = 'han' | 'cho'
export type Kind = 'cha' | 'ma' | 'sang' | 'sa' | 'gung' | 'po' | 'byeong'
export interface Piece {
  side: Side
  kind: Kind
}
export type Board = readonly (Piece | null)[]
export type Pos = readonly [number, number]

export const FILES = 9
export const RANKS = 10
/** 이 맛보기에서 움직일 수 있는 말 */
export const MOVABLE: readonly Kind[] = ['cha', 'ma']

export const KIND_NAME: Record<Kind, string> = {
  cha: '차',
  ma: '마',
  sang: '상',
  sa: '사',
  gung: '궁',
  po: '포',
  byeong: '졸',
}
export const SIDE_NAME: Record<Side, string> = { han: '한', cho: '초' }

export const onBoard = (x: number, y: number) => x >= 0 && x < FILES && y >= 0 && y < RANKS
export const at = (b: Board, x: number, y: number): Piece | null => (onBoard(x, y) ? b[y * FILES + x] : null)

/** 표준 첫 배치. 한(위)은 마상상마, 초(아래)는 상마상마 */
export function initialBoard(): Board {
  const b: (Piece | null)[] = Array(FILES * RANKS).fill(null)
  const put = (x: number, y: number, side: Side, kind: Kind) => {
    b[y * FILES + x] = { side, kind }
  }
  const back = (y: number, side: Side, order: Kind[]) => order.forEach((k, x) => k && put(x, y, side, k))
  back(0, 'han', ['cha', 'ma', 'sang', 'sa', '' as Kind, 'sa', 'sang', 'ma', 'cha'])
  back(9, 'cho', ['cha', 'sang', 'ma', 'sa', '' as Kind, 'sa', 'sang', 'ma', 'cha'])
  put(4, 1, 'han', 'gung')
  put(4, 8, 'cho', 'gung')
  put(1, 2, 'han', 'po')
  put(7, 2, 'han', 'po')
  put(1, 7, 'cho', 'po')
  put(7, 7, 'cho', 'po')
  for (const x of [0, 2, 4, 6, 8]) {
    put(x, 3, 'han', 'byeong')
    put(x, 6, 'cho', 'byeong')
  }
  return b
}

/** 궁성 대각선 두 줄씩(위·아래 궁성). 각 줄은 끝-가운데-끝 세 점 */
const PALACE_DIAGONALS: Pos[][] = [0, 7].flatMap((t) => [
  [
    [3, t],
    [4, t + 1],
    [5, t + 2],
  ],
  [
    [5, t],
    [4, t + 1],
    [3, t + 2],
  ],
])

/** 칸에 갈 수 있는지: 비었거나 상대 말(상대 궁 제외) */
function canLand(b: Board, me: Piece, x: number, y: number) {
  if (!onBoard(x, y)) return false
  const p = at(b, x, y)
  return !p || (p.side !== me.side && p.kind !== 'gung')
}

function chaMoves(b: Board, me: Piece, x: number, y: number): Pos[] {
  const out: Pos[] = []
  for (const [dx, dy] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
    for (let cx = x + dx, cy = y + dy; onBoard(cx, cy); cx += dx, cy += dy) {
      const p = at(b, cx, cy)
      if (canLand(b, me, cx, cy)) out.push([cx, cy])
      if (p) break
    }
  }
  // 궁성 안 대각선: 지금 점이 대각선 위에 있으면 그 줄을 따라 양쪽으로
  for (const line of PALACE_DIAGONALS) {
    const i = line.findIndex(([lx, ly]) => lx === x && ly === y)
    if (i < 0) continue
    for (const dir of [1, -1]) {
      for (let j = i + dir; j >= 0 && j < line.length; j += dir) {
        const [cx, cy] = line[j]
        const p = at(b, cx, cy)
        if (canLand(b, me, cx, cy)) out.push([cx, cy])
        if (p) break
      }
    }
  }
  return out
}

function maMoves(b: Board, me: Piece, x: number, y: number): Pos[] {
  const out: Pos[] = []
  for (const [dx, dy] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
    // 한 칸 곧게(막히면 그쪽은 못 감 = 멱), 그다음 바깥쪽 대각선 한 칸
    if (!onBoard(x + dx, y + dy) || at(b, x + dx, y + dy)) continue
    const sides = dx === 0 ? [[1, 0], [-1, 0]] : [[0, 1], [0, -1]]
    for (const [sx, sy] of sides) {
      const tx = x + 2 * dx + sx
      const ty = y + 2 * dy + sy
      if (canLand(b, me, tx, ty)) out.push([tx, ty])
    }
  }
  return out
}

/** 차·마의 갈 수 있는 칸. 빈 칸이나 다른 종류의 말이면 null */
export function legalMoves(b: Board, x: number, y: number): Pos[] | null {
  const me = at(b, x, y)
  if (!me) return null
  if (me.kind === 'cha') return sortPos(chaMoves(b, me, x, y))
  if (me.kind === 'ma') return sortPos(maMoves(b, me, x, y))
  return null
}

const sortPos = (ps: Pos[]) => ps.sort((a, c) => a[1] - c[1] || a[0] - c[0])

/** from의 말을 to로 옮긴 새 판(잡힌 말은 사라진다). 갈 수 없는 칸이면 원래 판 */
export function movePiece(b: Board, from: Pos, to: Pos): Board {
  const moves = legalMoves(b, from[0], from[1])
  if (!moves?.some(([x, y]) => x === to[0] && y === to[1])) return b
  const next = b.slice()
  next[to[1] * FILES + to[0]] = b[from[1] * FILES + from[0]]
  next[from[1] * FILES + from[0]] = null
  return next
}

/** 화면 읽기용 자리 이름(위에서 몇째 줄, 왼쪽에서 몇째 칸) */
export const posName = ([x, y]: Pos) => `위에서 ${y + 1}째 줄 왼쪽에서 ${x + 1}째 칸`
