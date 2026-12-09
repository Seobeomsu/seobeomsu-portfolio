import type { Metadata } from 'next'
import type { Locale } from '@/lib/content'
import {
  GITHUB_URL,
  JOB_TITLE,
  PERSON_NAME,
  SITE_DESCRIPTION,
  SITE_KEYWORDS,
  SITE_ORIGIN,
  SITE_TITLE,
  SITE_URL,
  BASE_PATH,
  enEnabled,
} from '@/lib/site'

/**
 * 공유 미리보기 이미지. 파일은 app/opengraph-image.png(빌드 때 out/에 복사)이지만, root layout이
 * 언어별 route group 안에 있어 app/ 의 파일 규칙 이미지가 layout의 openGraph에 덮여 빠진다 → 직접 넣는다.
 * metadataBase가 origin이라 basePath를 붙여 쓴다.
 */
const OG_IMAGE_PATH = `${BASE_PATH}/opengraph-image.png`

/** 각 언어 첫 페이지의 배포 주소 (basePath 포함 절대 주소). hreflang·canonical은 절대 주소여야 한다. */
export const PAGE_URL: Record<Locale, string> = {
  ko: SITE_URL,
  en: `${SITE_URL}en/`,
}

interface LocaleText {
  name: string
  jobTitle: string
  title: string
  description: string
  ogDescription: string
  ogLocale: string
  imageAlt: string
  siteName: string
  keywords: string[]
}

const TEXT: Record<Locale, LocaleText> = {
  ko: {
    name: PERSON_NAME,
    jobTitle: JOB_TITLE,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    ogDescription: 'Java · Spring Boot 백엔드 개발자 — 문제를 정의하고 구조로 해결합니다.',
    ogLocale: 'ko_KR',
    imageAlt: '서범수 — 백엔드 개발자 · Java · Spring Boot. 문제를 정의하고 구조로 해결합니다.',
    siteName: `${PERSON_NAME} 포트폴리오`,
    keywords: SITE_KEYWORDS,
  },
  // English metadata, not reviewed by the site owner yet (published only with NEXT_PUBLIC_ENABLE_EN=1). Facts must match the Korean text.
  en: {
    name: 'Beomsu Seo',
    jobTitle: 'Backend Developer',
    title: 'Beomsu Seo | Backend Developer Portfolio',
    description:
      'Portfolio of Beomsu Seo, a backend developer working with Java and Spring Boot. I define problems and solve them structurally — projects such as Byeoldori (capstone) and Raildock (Top Excellence Award, KT AIVLE School), plus experience.',
    ogDescription: 'Java · Spring Boot backend developer — I define problems and solve them structurally.',
    ogLocale: 'en_US',
    imageAlt: 'Beomsu Seo — Backend developer · Java · Spring Boot. I define problems and solve them structurally.',
    siteName: 'Beomsu Seo Portfolio',
    keywords: ['Beomsu Seo', '서범수', 'backend developer', 'portfolio', 'Java', 'Spring Boot', 'Kotlin', 'JPA', 'MySQL', 'AWS', 'GCP', 'KT AIVLE School'],
  },
}

/**
 * 언어별 페이지 메타데이터 (app/(ko)/layout.tsx, app/(en)/layout.tsx).
 * - metadataBase는 origin만: 파일 규칙 이미지(app/opengraph-image.png 등)에 Next가 basePath를 스스로 붙인다 (lib/site.ts 참고).
 * - canonical·hreflang·og:url은 basePath가 들어간 절대 주소.
 * - 영어판 공개(enableEn, NEXT_PUBLIC_ENABLE_EN=1): 두 페이지가 서로를 hreflang으로 가리킨다(x-default는 한국어).
 * - 비공개(기본): 언어가 하나뿐이라 hreflang·og:locale:alternate를 내지 않고, /en/ 은 noindex.
 */
export function siteMetadata(locale: Locale, enableEn: boolean = enEnabled()): Metadata {
  const t = TEXT[locale]
  const other: Locale = locale === 'ko' ? 'en' : 'ko'
  return {
    metadataBase: new URL(SITE_ORIGIN),
    title: { default: t.title, template: `%s | ${t.name}` },
    description: t.description,
    keywords: t.keywords,
    authors: [{ name: t.name, url: GITHUB_URL }],
    creator: t.name,
    alternates: enableEn
      ? {
          canonical: PAGE_URL[locale],
          languages: {
            ko: PAGE_URL.ko,
            en: PAGE_URL.en,
            'x-default': PAGE_URL.ko,
          },
        }
      : { canonical: PAGE_URL[locale] },
    ...(!enableEn && locale !== 'ko' ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      type: 'website',
      siteName: t.siteName,
      title: t.title,
      description: t.ogDescription,
      url: PAGE_URL[locale],
      locale: t.ogLocale,
      ...(enableEn ? { alternateLocale: TEXT[other].ogLocale } : {}),
      images: [{ url: OG_IMAGE_PATH, width: 1200, height: 630, alt: t.imageAlt, type: 'image/png' }],
    },
    twitter: {
      card: 'summary_large_image',
      title: t.title,
      description: t.ogDescription,
      images: [{ url: OG_IMAGE_PATH, alt: t.imageAlt }],
    },
  }
}

/** 검색엔진용 구조화 데이터 (schema.org Person). 사이트에 이미 공개된 정보만 넣는다. */
export function personJsonLd(locale: Locale) {
  const t = TEXT[locale]
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: t.name,
    jobTitle: t.jobTitle,
    url: PAGE_URL[locale],
    sameAs: [GITHUB_URL],
  }
}
