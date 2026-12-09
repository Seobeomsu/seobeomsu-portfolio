'use client'
/**
 * 현재 언어 전달. 페이지가 <LocaleProvider locale="en">으로 감싸면
 * 구성 요소는 useContent()로 그 언어의 문구·데이터를 받는다. Provider가 없으면 한국어(기존 화면·테스트와 같음).
 */
import { createContext, useContext, type ReactNode } from 'react'
import { CONTENT, type Locale, type LocaleContent } from '@/lib/content'

export type { Locale, LocaleContent } from '@/lib/content'

const LocaleContext = createContext<Locale>('ko')

export function LocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>
}

export function useContent(): LocaleContent {
  return CONTENT[useContext(LocaleContext)]
}
