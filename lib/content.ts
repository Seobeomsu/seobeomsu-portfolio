/**
 * 언어(ko/en)별 화면 문구와 데이터 모음. 서버·클라이언트 어디서나 import할 수 있다.
 * 구성 요소에서는 lib/locale.tsx의 useContent()로 현재 언어 것을 받는다.
 */
import { projects as projectsKo, type Project } from '@/data/projects'
import { experiences as experiencesKo, type ExperienceItem } from '@/data/experience'
import { uiKo, type UiStrings } from '@/data/ui'
import { projectsEn } from '@/data/en/projects'
import { experiencesEn } from '@/data/en/experience'
import { uiEn } from '@/data/en/ui'

export type Locale = 'ko' | 'en'

export const LOCALES: readonly Locale[] = ['ko', 'en']

/** basePath를 뺀 각 언어의 첫 페이지 경로 (next/link가 basePath를 붙인다) */
export const LOCALE_HOME: Record<Locale, string> = { ko: '/', en: '/en/' }

export interface LocaleContent {
  locale: Locale
  ui: UiStrings
  projects: Project[]
  experiences: ExperienceItem[]
}

export const CONTENT: Record<Locale, LocaleContent> = {
  ko: { locale: 'ko', ui: uiKo, projects: projectsKo, experiences: experiencesKo },
  en: { locale: 'en', ui: uiEn, projects: projectsEn, experiences: experiencesEn },
}
