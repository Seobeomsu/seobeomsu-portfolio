import type { Metadata } from 'next'
import type { Locale } from '@/lib/content'

/** 배포 주소 (GitHub Pages, basePath 포함). hreflang·canonical은 절대 주소여야 한다. */
export const SITE_URL = 'https://seobeomsu.github.io/seobeomsu-portfolio'

export const PAGE_URL: Record<Locale, string> = {
  ko: `${SITE_URL}/`,
  en: `${SITE_URL}/en/`,
}

const TEXT: Record<Locale, { title: string; description: string; ogDescription: string; ogLocale: string }> = {
  ko: {
    title: '서범수 | 백엔드 개발자 포트폴리오',
    description: 'Java · Spring Boot 기반 백엔드 개발자. 문제를 정의하고 구조로 해결합니다.',
    ogDescription: 'Java · Spring Boot · Cloud — 문제를 정의하고 구조로 해결합니다.',
    ogLocale: 'ko_KR',
  },
  // DRAFT — English metadata, not reviewed by the site owner yet.
  en: {
    title: 'Beomsu Seo | Backend Developer Portfolio',
    description: 'Backend developer working with Java · Spring Boot. I define problems and solve them with structure.',
    ogDescription: 'Java · Spring Boot · Cloud — I define problems and solve them with structure.',
    ogLocale: 'en_US',
  },
}

/** 언어별 페이지 메타데이터. 두 페이지가 서로를 hreflang으로 가리킨다(기본은 한국어). */
export function siteMetadata(locale: Locale): Metadata {
  const t = TEXT[locale]
  return {
    title: t.title,
    description: t.description,
    alternates: {
      canonical: PAGE_URL[locale],
      languages: {
        ko: PAGE_URL.ko,
        en: PAGE_URL.en,
        'x-default': PAGE_URL.ko,
      },
    },
    openGraph: {
      title: t.title,
      description: t.ogDescription,
      type: 'website',
      url: PAGE_URL[locale],
      locale: t.ogLocale,
      alternateLocale: locale === 'ko' ? TEXT.en.ogLocale : TEXT.ko.ogLocale,
    },
  }
}
