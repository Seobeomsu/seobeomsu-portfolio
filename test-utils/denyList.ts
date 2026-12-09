/**
 * 공개 문안에 나오면 안 되는 이름들(데이터 테스트의 금지어 목록).
 *
 * 왜 base64인가: 이 저장소는 공개다. 금지어 자체가 운영 도구·내부 이름이라, 테스트 파일에 글자 그대로 적으면
 * 테스트가 그 이름을 공개해 버린다. 그래서 여기서는 base64로만 두고, 테스트가 돌 때 풀어서 정규식을 만든다.
 * (숨기기가 목적이 아니라 검색·훑어보기에 걸리지 않게 하는 것. 새 이름을 더할 때도 base64로 넣는다.)
 */
import { Buffer } from 'node:buffer'

function decode(list: readonly string[]): string[] {
  return list.map((b64) => Buffer.from(b64, 'base64').toString('utf8'))
}

/** 운영 도구 제품명 (영문·한글 표기) */
export const TOOL_NAMES = decode(['Qmx1ZVN0YWNrcw==', '67iU66Oo7Iqk7YOd'])
/** 영문 표기만 (영어 문안 검사용) */
export const TOOL_NAMES_EN = decode(['Qmx1ZVN0YWNrcw=='])
/** 운영 계정 아이디 */
export const ACCOUNT_IDS = decode(['bHVja3lfcmFiYml0XzA3MTA='])
/** 내부 이름 */
export const INTERNAL_NAMES = decode(['SUFH'])

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** 평문 단어(정규식 조각 그대로)와 풀어 낸 이름들(글자 그대로 일치)을 하나의 정규식으로 */
export function denyPattern(plain: readonly string[], names: readonly string[], flags = 'i'): RegExp {
  return new RegExp([...plain, ...names.map(escape)].join('|'), flags)
}
