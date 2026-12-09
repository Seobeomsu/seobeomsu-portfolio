/**
 * 글자수 세기 (시안 A — 살아 있는 카드의 별토끼 맛보기). DOM과 떨어진 순수 함수라 단위 테스트한다.
 *
 * - 글자 수: 사람이 보는 한 글자(그래핌) 기준. 이모지·결합 문자도 한 글자로 센다.
 * - 공백 제외: 띄어쓰기·탭·줄바꿈을 모두 뺀 글자 수.
 * - 바이트: UTF-8 기준 (한글 한 글자 = 3바이트, 이모지 = 4바이트).
 */

type Segmenter = { segment(input: string): Iterable<unknown> }

let segmenterCache: Segmenter | null | undefined
function graphemeSegmenter(): Segmenter | null {
  if (segmenterCache === undefined) {
    const Ctor = (Intl as unknown as { Segmenter?: new (locale: string, opts: object) => Segmenter }).Segmenter
    segmenterCache = typeof Ctor === 'function' ? new Ctor('ko', { granularity: 'grapheme' }) : null
  }
  return segmenterCache
}

/** 보이는 글자 수 (Intl.Segmenter가 없으면 코드 포인트 수) */
export function countChars(text: string): number {
  if (!text) return 0
  const seg = graphemeSegmenter()
  if (!seg) return Array.from(text).length
  let n = 0
  for (const _ of seg.segment(text)) n++ // eslint-disable-line @typescript-eslint/no-unused-vars
  return n
}

/** 공백(띄어쓰기·탭·줄바꿈)을 뺀 글자 수 */
export function countCharsNoSpace(text: string): number {
  return countChars(text.replace(/\s+/gu, ''))
}

/** UTF-8로 저장했을 때의 바이트 수. 짝이 없는 서로게이트는 U+FFFD(3바이트)로 센다(TextEncoder와 같음). */
export function utf8Bytes(text: string): number {
  let bytes = 0
  for (const ch of text) {
    const cp = ch.codePointAt(0) ?? 0
    bytes += cp < 0x80 ? 1 : cp < 0x800 ? 2 : cp < 0x10000 ? 3 : 4
  }
  return bytes
}

export interface CharStats {
  chars: number
  noSpace: number
  bytes: number
}

export function charStats(text: string): CharStats {
  return { chars: countChars(text), noSpace: countCharsNoSpace(text), bytes: utf8Bytes(text) }
}
