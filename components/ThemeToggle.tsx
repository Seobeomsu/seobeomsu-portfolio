'use client'
/**
 * 테마 고르기 (system / dark / light). NEXT_PUBLIC_ENABLE_THEME=1 빌드에서만 보인다(기본은 아무것도 그리지 않음).
 * 고른 값은 localStorage에 둔다(못 하면 이번 페이지만). 실제 적용·기기 설정 변화 따라가기는 RootShell의 첫 그림 전 스크립트와
 * lib/theme의 applyThemePref가 한다.
 */
import { useSyncExternalStore } from 'react'
import { useContent } from '@/lib/locale'
import { THEME_PREFS, applyThemePref, readThemePref, themeEnabled, writeThemePref, type ThemePref } from '@/lib/theme'

const listeners = new Set<() => void>()
const subscribe = (cb: () => void) => {
  listeners.add(cb)
  return () => listeners.delete(cb)
}
const serverPref = (): ThemePref => 'system'

const GROUP_LABEL = { ko: '화면 테마', en: 'Color theme' } as const

export default function ThemeToggle() {
  const { locale } = useContent()
  const pref = useSyncExternalStore(subscribe, readThemePref, serverPref)
  if (!themeEnabled()) return null

  const choose = (p: ThemePref) => {
    writeThemePref(p)
    applyThemePref(p)
    listeners.forEach((cb) => cb())
  }

  return (
    <div
      role="group"
      aria-label={GROUP_LABEL[locale === 'en' ? 'en' : 'ko']}
      className="flex border border-line-2 rounded-sm overflow-hidden text-[11px]"
    >
      {THEME_PREFS.map((p) => (
        <button
          key={p}
          type="button"
          aria-pressed={pref === p}
          onClick={() => choose(p)}
          className={`px-2 py-1 transition-colors ${pref === p ? 'bg-signal/15 text-signal' : 'text-fg-dim hover:text-signal'}`}
        >
          {p === 'system' ? 'auto' : p}
        </button>
      ))}
    </div>
  )
}
