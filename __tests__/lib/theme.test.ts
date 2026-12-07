import fs from 'node:fs'
import path from 'node:path'
import {
  THEME_BOOT_SCRIPT,
  THEME_KEY,
  contrastRatio,
  mix,
  parseCssColor,
  parseThemePref,
  readThemePref,
  resolveTheme,
  writeThemePref,
  type Rgb,
} from '@/lib/theme'

const css = fs.readFileSync(path.join(process.cwd(), 'app/globals.css'), 'utf8')

/** 블록 안의 --color-* 값 */
function tokens(block: string): Record<string, Rgb> {
  const out: Record<string, Rgb> = {}
  for (const m of block.matchAll(/--color-([a-z0-9-]+):\s*([^;]+);/g)) {
    const c = parseCssColor(m[2])
    if (c) out[m[1]] = c
  }
  return out
}
const dark = tokens(css.match(/@theme\s*\{([\s\S]*?)\n\}/)![1])
const light = { ...dark, ...tokens(css.match(/:root\[data-theme="light"\]\s*\{([\s\S]*?)\n\}/)![1]) }

const TEXT = ['fg', 'fg-dim', 'muted', 'signal', 'amber'] as const
const SURFACES = ['ink', 'ink-2'] as const

describe('밝은 테마 토큰 (app/globals.css)', () => {
  it('어두운 테마와 같은 토큰을 모두 바꾼다', () => {
    for (const k of [...TEXT, ...SURFACES, 'line', 'line-2']) expect(light[k]).not.toEqual(dark[k])
  })

  // 표: 글자 토큰 × 배경 토큰 대비 (WCAG AA 4.5:1)
  const rows = TEXT.flatMap((t) => SURFACES.map((s) => [t, s] as const))
  it.each(rows)('밝은 테마 %s 글자 / %s 배경 ≥ 4.5:1', (t, s) => {
    expect(contrastRatio(light[t], light[s])).toBeGreaterThanOrEqual(4.5)
  })
  it.each(rows)('어두운 테마 %s 글자 / %s 배경 ≥ 4.5:1 (지금 그대로)', (t, s) => {
    expect(contrastRatio(dark[t], dark[s])).toBeGreaterThanOrEqual(4.5)
  })

  it('색 배경 위 글자도 4.5:1 이상 (버튼 hover:bg-signal text-ink, 강조 칩 bg-signal/15 text-signal, bg-amber/10 text-amber)', () => {
    for (const T of [light, dark]) {
      expect(contrastRatio(T.ink, T.signal)).toBeGreaterThanOrEqual(4.5)
      expect(contrastRatio(T.ink, T.amber)).toBeGreaterThanOrEqual(4.5)
      for (const s of SURFACES) {
        expect(contrastRatio(T.signal, mix(T.signal, T[s], 0.15))).toBeGreaterThanOrEqual(4.5)
        expect(contrastRatio(T.amber, mix(T.amber, T[s], 0.1))).toBeGreaterThanOrEqual(4.5)
      }
    }
  })

  it('어두운 테마의 시그널 색은 3D 바닥 격자에 박혀 있던 색과 같다 (어두운 모습 그대로)', () => {
    const [r, g, b] = dark.signal
    expect(r).toBeCloseTo(0.243, 2)
    expect(g).toBeCloseTo(0.878, 2)
    expect(b).toBeCloseTo(0.816, 2)
  })
})

describe('색 읽기·대비', () => {
  it('parseCssColor', () => {
    expect(parseCssColor('#fff')).toEqual([1, 1, 1])
    expect(parseCssColor(' #000000 ')).toEqual([0, 0, 0])
    expect(parseCssColor('rgb(255, 0, 0)')).toEqual([1, 0, 0])
    expect(parseCssColor('rgb(0 255 0 / 50%)')).toEqual([0, 1, 0])
    expect(parseCssColor('oklch(0.7 0.1 180)')).toBeNull()
    expect(parseCssColor('')).toBeNull()
  })
  it('contrastRatio: 흰/검 21, 같은 색 1', () => {
    expect(contrastRatio([1, 1, 1], [0, 0, 0])).toBeCloseTo(21, 5)
    expect(contrastRatio([0.5, 0.5, 0.5], [0.5, 0.5, 0.5])).toBe(1)
  })
})

describe('테마 고르기', () => {
  afterEach(() => window.localStorage.clear())

  it('system은 기기 설정을 따르고, dark·light는 그대로', () => {
    expect(resolveTheme('system', true)).toBe('light')
    expect(resolveTheme('system', false)).toBe('dark')
    expect(resolveTheme('dark', true)).toBe('dark')
    expect(resolveTheme('light', false)).toBe('light')
  })
  it('저장 값: 모르면 system, system은 지운다', () => {
    expect(parseThemePref('blue')).toBe('system')
    writeThemePref('light')
    expect(window.localStorage.getItem(THEME_KEY)).toBe('light')
    expect(readThemePref()).toBe('light')
    writeThemePref('system')
    expect(window.localStorage.getItem(THEME_KEY)).toBeNull()
  })
  it('localStorage가 막혀 있어도 던지지 않는다', () => {
    const get = jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    const set = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(readThemePref()).toBe('system')
    expect(() => writeThemePref('dark')).not.toThrow()
    get.mockRestore()
    set.mockRestore()
  })

  it('첫 그림 전 스크립트: 저장 값 > 기기 설정, 막혀 있으면 기기 설정', () => {
    const run = (stored: string | null, prefersLight: boolean) => {
      document.documentElement.removeAttribute('data-theme')
      window.localStorage.clear()
      if (stored) window.localStorage.setItem(THEME_KEY, stored)
      window.matchMedia = ((q: string) => ({
        matches: prefersLight && q.includes('light'),
        media: q,
        addEventListener() {},
        removeEventListener() {},
      })) as unknown as typeof window.matchMedia
      new Function(THEME_BOOT_SCRIPT)()
      return document.documentElement.getAttribute('data-theme')
    }
    expect(run(null, true)).toBe('light')
    expect(run(null, false)).toBe('dark')
    expect(run('dark', true)).toBe('dark')
    expect(run('light', false)).toBe('light')
    expect(run('garbage', true)).toBe('light')
  })
})
