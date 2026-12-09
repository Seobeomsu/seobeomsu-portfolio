/**
 * 영어판 공개 설정(NEXT_PUBLIC_ENABLE_EN)에 따른 메타데이터·사이트맵.
 * 기본(꺼짐): /en/ 은 noindex, hreflang·og:locale:alternate 없음, sitemap에서 빠짐.
 * @jest-environment node
 */
import { siteMetadata } from '@/lib/siteMetadata'
import { sitemapEntries } from '@/lib/sitemapEntries'
import { enEnabled } from '@/lib/site'

const SITE = 'https://seobeomsu.github.io/seobeomsu-portfolio/'

describe('enEnabled (NEXT_PUBLIC_ENABLE_EN)', () => {
  const saved = process.env.NEXT_PUBLIC_ENABLE_EN
  afterEach(() => {
    if (saved === undefined) delete process.env.NEXT_PUBLIC_ENABLE_EN
    else process.env.NEXT_PUBLIC_ENABLE_EN = saved
  })

  it('기본은 꺼짐, "1"일 때만 켜짐', () => {
    delete process.env.NEXT_PUBLIC_ENABLE_EN
    expect(enEnabled()).toBe(false)
    process.env.NEXT_PUBLIC_ENABLE_EN = '0'
    expect(enEnabled()).toBe(false)
    process.env.NEXT_PUBLIC_ENABLE_EN = '1'
    expect(enEnabled()).toBe(true)
  })

  it('인자를 안 주면 환경변수를 따른다', () => {
    delete process.env.NEXT_PUBLIC_ENABLE_EN
    expect(sitemapEntries().map((e) => e.url)).not.toContain(`${SITE}en/`)
    expect(siteMetadata('ko').alternates?.languages).toBeUndefined()
    process.env.NEXT_PUBLIC_ENABLE_EN = '1'
    expect(sitemapEntries().map((e) => e.url)).toContain(`${SITE}en/`)
    expect(siteMetadata('ko').alternates?.languages).toBeDefined()
  })
})

describe('영어판 비공개 (기본)', () => {
  it('sitemap에는 한국어 홈·이력서만', () => {
    expect(sitemapEntries(false).map((e) => e.url)).toEqual([SITE, `${SITE}resume/`])
  })

  it('한국어 페이지: canonical만, hreflang·alternateLocale 없음, 색인 허용', () => {
    const m = siteMetadata('ko', false)
    expect(m.alternates).toEqual({ canonical: SITE })
    expect(m.robots).toBeUndefined()
    expect(m.openGraph).not.toHaveProperty('alternateLocale')
  })

  it('영어 페이지: noindex, hreflang 없음', () => {
    const m = siteMetadata('en', false)
    expect(m.alternates).toEqual({ canonical: `${SITE}en/` })
    expect(m.robots).toMatchObject({ index: false })
    expect(m.openGraph).not.toHaveProperty('alternateLocale')
  })
})

describe('영어판 공개 (NEXT_PUBLIC_ENABLE_EN=1)', () => {
  it('sitemap에 /en/ 이 들어간다', () => {
    expect(sitemapEntries(true).map((e) => e.url)).toEqual([SITE, `${SITE}en/`, `${SITE}resume/`])
  })

  it.each(['ko', 'en'] as const)('%s: 두 언어와 x-default(한국어)를 hreflang으로 가리키고 색인 허용', (locale) => {
    const m = siteMetadata(locale, true)
    expect(m.alternates?.languages).toEqual({ ko: SITE, en: `${SITE}en/`, 'x-default': SITE })
    expect(m.robots).toBeUndefined()
    expect(m.openGraph).toHaveProperty('alternateLocale', locale === 'ko' ? 'en_US' : 'ko_KR')
  })
})
