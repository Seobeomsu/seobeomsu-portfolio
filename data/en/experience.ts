/**
 * DRAFT — English translation of data/experience.ts (content/refresh-1207).
 * Line-edited for US English (feat/i18n-en-polish). NOT reviewed by the site owner yet.
 * Keep periods and facts identical to the Korean source; do not add claims.
 * Terminology follows docs/i18n-glossary.md.
 */
import type { ExperienceItem } from '@/data/experience'

export const experiencesEn: ExperienceItem[] = [
  {
    period: '2025.10 — 2026.04',
    title: 'KT AIVLE School, Cohort 8',
    organization: 'KT · AI developer training program',
    description: 'Intensive training in AI, backend development and cloud. Completed 5 mini-projects.',
    category: 'education',
  },
  {
    period: '2020.03 — 2026.02',
    // The Korean title repeats the university name; in English the organization line already carries it.
    title: 'Astronomy & Space Science and Software (double major)',
    organization: 'Chungbuk National University',
    description: 'Capstone project: built Byeoldori, a stargazing education platform.',
    category: 'education',
  },
  {
    period: '2024.03 — 2025.12',
    title: 'Line Philharmonic (student orchestra club)',
    organization: 'Chungbuk National University',
    description: 'Second violin. Built teamwork and collaboration skills. Performed in several regular concerts.',
    category: 'activity',
  },
]
