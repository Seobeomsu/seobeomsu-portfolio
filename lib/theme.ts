/**
 * 밝은 테마 (빌드 설정 NEXT_PUBLIC_ENABLE_THEME=1 일 때만 — 기본은 꺼져 있어 지금처럼 어두운 테마만).
 *
 * - 고르기: system(기기 설정을 따름) / dark / light. localStorage에 저장(못 하면 이번 페이지만).
 * - 적용: <html data-theme="dark|light">. 첫 그림 전에 RootShell의 인라인 스크립트(THEME_BOOT_SCRIPT)가 붙인다(번쩍임 없게).
 *   app/globals.css의 :root[data-theme="light"]가 같은 토큰(--color-ink 등)을 밝은 값으로 바꾼다.
 *   어두운 테마는 토큰을 건드리지 않으므로 지금 모습 그대로다.
 * - 3D 캔버스는 readCanvasColor()로 CSS 변수를 읽고, subscribeTheme()로 바뀜을 듣는다(바닥 격자 색, 카드 텍스처 다시 올리기).
 * 색 계산(대비 등)은 순수 함수라 단위 테스트한다.
 */

export type ThemePref = 'system' | 'dark' | 'light'
export type Theme = 'dark' | 'light'

export const THEME_PREFS: readonly ThemePref[] = ['system', 'dark', 'light']
export const THEME_KEY = 'seobeomsu-portfolio:theme'

/** 빌드 때 정한다. NEXT_PUBLIC_ 값은 번들에 글자 그대로 박힌다 */
export function themeEnabled(): boolean {
  return process.env.NEXT_PUBLIC_ENABLE_THEME === '1'
}

export function parseThemePref(v: unknown): ThemePref {
  return typeof v === 'string' && (THEME_PREFS as readonly string[]).includes(v) ? (v as ThemePref) : 'system'
}

export function resolveTheme(pref: ThemePref, systemPrefersLight: boolean): Theme {
  if (pref === 'system') return systemPrefersLight ? 'light' : 'dark'
  return pref
}

export function readThemePref(): ThemePref {
  try {
    return parseThemePref(window.localStorage.getItem(THEME_KEY))
  } catch {
    return 'system'
  }
}

export function writeThemePref(pref: ThemePref) {
  try {
    if (pref === 'system') window.localStorage.removeItem(THEME_KEY)
    else window.localStorage.setItem(THEME_KEY, pref)
  } catch {
    /* 저장 못 해도 이번 페이지에는 적용된다 */
  }
}

export const LIGHT_QUERY = '(prefers-color-scheme: light)'

export function systemPrefersLight(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(LIGHT_QUERY).matches
  } catch {
    return false
  }
}

/** <html data-theme>을 고른 값에 맞춘다 */
export function applyThemePref(pref: ThemePref) {
  if (typeof document === 'undefined') return
  document.documentElement.setAttribute('data-theme', resolveTheme(pref, systemPrefersLight()))
}

/**
 * 첫 그림 전에 실행하는 인라인 스크립트 (RootShell이 테마 설정이 켜진 빌드에서만 넣는다).
 * 위 readThemePref·resolveTheme과 같은 규칙. 기기 설정이 바뀌면 다시 계산한다(system을 고른 경우만 달라짐).
 * 실패하면 아무것도 하지 않는다(= 어두운 테마).
 */
export const THEME_BOOT_SCRIPT = `(function(){try{var k=${JSON.stringify(THEME_KEY)},q=${JSON.stringify(LIGHT_QUERY)};function a(){var p=null;try{p=localStorage.getItem(k)}catch(e){}if(p!=='dark'&&p!=='light'){p=window.matchMedia&&window.matchMedia(q).matches?'light':'dark'}document.documentElement.setAttribute('data-theme',p)}a();if(window.matchMedia){var m=window.matchMedia(q);if(m.addEventListener)m.addEventListener('change',a)}}catch(e){}})()`

/** <html data-theme> 바뀜을 듣는다 (3D 캔버스가 색을 다시 읽으려고). 테마 설정이 꺼진 빌드에서는 아무것도 하지 않는다 */
export function subscribeTheme(cb: () => void): () => void {
  if (!themeEnabled() || typeof MutationObserver === 'undefined' || typeof document === 'undefined') return () => {}
  const mo = new MutationObserver(cb)
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  return () => mo.disconnect()
}

// ── 색 (순수) ────────────────────────────────────────────────

export type Rgb = [number, number, number]

/** '#rgb', '#rrggbb', 'rgb(r, g, b)', 'rgb(r g b)' → 0..1 RGB. 모르는 형식이면 null */
export function parseCssColor(value: string | null | undefined): Rgb | null {
  const v = (value ?? '').trim().toLowerCase()
  let m = v.match(/^#([0-9a-f]{3})$/)
  if (m) return [0, 1, 2].map((i) => parseInt(m![1][i] + m![1][i], 16) / 255) as Rgb
  m = v.match(/^#([0-9a-f]{6})(?:[0-9a-f]{2})?$/)
  if (m) return [0, 2, 4].map((i) => parseInt(m![1].slice(i, i + 2), 16) / 255) as Rgb
  m = v.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/)
  if (m) return [m[1], m[2], m[3]].map((x) => Math.min(255, Number(x)) / 255) as Rgb
  return null
}

const linear = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)

/** WCAG 상대 휘도 */
export function luminance([r, g, b]: Rgb): number {
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)
}

/** WCAG 대비 (1..21) */
export function contrastRatio(a: Rgb, b: Rgb): number {
  const x = luminance(a)
  const y = luminance(b)
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

/** a를 비율 t(0..1)만큼 b 위에 얹은 색 (bg-signal/10 같은 반투명 배경 계산용) */
export function mix(a: Rgb, b: Rgb, t: number): Rgb {
  return [0, 1, 2].map((i) => a[i] * t + b[i] * (1 - t)) as Rgb
}

// ── 브라우저: CSS 변수 읽기 ───────────────────────────────────

/** 지금 테마의 CSS 색 변수(예: '--color-signal')를 0..1 RGB로. 못 읽으면 fallback */
export function readCanvasColor(name: string, fallback: Rgb): Rgb {
  try {
    const v = getComputedStyle(document.documentElement).getPropertyValue(name)
    return parseCssColor(v) ?? fallback
  } catch {
    return fallback
  }
}

/** 바닥 격자 기본색(어두운 테마 --color-signal #3ee0d0과 같음) */
export const SIGNAL_FALLBACK: Rgb = [0.243, 0.878, 0.816]
