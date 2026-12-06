import { charStats, countChars, countCharsNoSpace, utf8Bytes } from '@/lib/charCount'

describe('글자수 세기', () => {
  it('빈 글은 모두 0', () => {
    expect(charStats('')).toEqual({ chars: 0, noSpace: 0, bytes: 0 })
  })

  it('영문·숫자는 한 글자 1바이트', () => {
    expect(charStats('abc 123')).toEqual({ chars: 7, noSpace: 6, bytes: 7 })
  })

  it('한글 한 글자는 UTF-8로 3바이트', () => {
    expect(charStats('별토끼')).toEqual({ chars: 3, noSpace: 3, bytes: 9 })
  })

  it('공백 제외는 띄어쓰기·탭·줄바꿈을 모두 뺀다', () => {
    expect(countCharsNoSpace('가 나\t다\n라\r\n마')).toBe(5)
    expect(countChars('가 나\t다\n라')).toBe(7)
  })

  it('이모지는 한 글자, 4바이트', () => {
    expect(countChars('🐰')).toBe(1)
    expect(utf8Bytes('🐰')).toBe(4)
  })

  it('여러 코드 포인트로 된 이모지(가족, 피부색)도 보이는 대로 한 글자', () => {
    expect(countChars('👨‍👩‍👧')).toBe(1)
    expect(countChars('👍🏽')).toBe(1)
  })

  it('2바이트 영역(라틴 확장 등)', () => {
    expect(utf8Bytes('é')).toBe(2)
    expect(utf8Bytes('Ω')).toBe(2)
  })

  it('UTF-8 바이트 수는 Buffer 계산과 같다', () => {
    for (const s of ['', 'hello', '안녕하세요 🐰', 'é—中🙂\n', '👨‍👩‍👧 가족']) {
      expect(utf8Bytes(s)).toBe(Buffer.byteLength(s, 'utf8'))
    }
  })

  it('짝 없는 서로게이트는 U+FFFD처럼 3바이트', () => {
    expect(utf8Bytes('\ud83d')).toBe(3)
  })
})
