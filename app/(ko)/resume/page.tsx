import type { Metadata } from 'next'
import Link from 'next/link'
import PrintButton from '@/components/PrintButton'
import { aboutParagraphs, strengths } from '@/data/about'
import { EMAIL } from '@/data/contact'
import { experiences } from '@/data/experience'
import { projects, type ProjectType } from '@/data/projects'
import { skillGroups } from '@/data/skills'
import { plainTitle, resumeLinks, shortUrl } from '@/lib/resume'
import { BASE_PATH, GITHUB_URL, JOB_TITLE, PERSON_NAME, SITE_URL } from '@/lib/site'
import './resume.css'

const DESCRIPTION = `${PERSON_NAME} 이력서 — ${JOB_TITLE} · Java · Spring Boot. 인쇄하거나 PDF로 저장할 수 있는 A4 이력서.`

const OG_IMAGE = { url: `${BASE_PATH}/opengraph-image.png`, width: 1200, height: 630, alt: `${PERSON_NAME} — ${JOB_TITLE}` }

export const metadata: Metadata = {
  title: '이력서',
  description: DESCRIPTION,
  alternates: { canonical: `${BASE_PATH}/resume/` },
  openGraph: {
    type: 'profile',
    locale: 'ko_KR',
    siteName: `${PERSON_NAME} 포트폴리오`,
    url: `${BASE_PATH}/resume/`,
    title: `이력서 | ${PERSON_NAME}`,
    description: DESCRIPTION,
    // 하위 페이지가 openGraph를 새로 쓰면 루트의 파일 규칙 이미지(app/opengraph-image.png)가 빠지므로 직접 넣는다.
    // metadataBase가 origin이라 basePath를 붙여 쓴다.
    images: [OG_IMAGE],
  },
  // openGraph와 같은 이유로 twitter도 직접 쓴다(루트 layout의 twitter를 덮어써야 제목·주소가 이력서 것이 된다)
  twitter: {
    card: 'summary_large_image',
    title: `이력서 | ${PERSON_NAME}`,
    description: DESCRIPTION,
    images: [{ url: OG_IMAGE.url, alt: OG_IMAGE.alt }],
  },
}

// ProjectCardBody의 TYPE_LABEL은 'use client' 모듈이라 서버 컴포넌트에서 값으로 못 쓴다 → 따로 둔다
const TYPE_LABEL: Record<ProjectType, string> = {
  graduation: '졸업작품 · 팀',
  team: '팀',
  personal: '개인',
}

export default function ResumePage() {
  const education = experiences.filter((e) => e.category === 'education')
  const activities = experiences.filter((e) => e.category === 'activity')

  return (
    <div className="resume-shell">
      {/* 도구 막대도 랜드마크 안에 둔다(axe region: 모든 내용은 랜드마크 안에) */}
      <nav className="resume-toolbar" aria-label="이력서 도구">
        <Link href="/" className="resume-back">
          ← 포트폴리오로
        </Link>
        <span className="resume-hint">A4 · 인쇄 창에서 ‘PDF로 저장’을 고르세요</span>
        <PrintButton className="resume-print" />
      </nav>

      <main className="resume">
        <header className="r-header">
          <div>
            <h1 className="r-name">{PERSON_NAME}</h1>
            <p className="r-role">{JOB_TITLE} · Java · Spring Boot</p>
            <p className="r-tagline">문제를 정의하고 구조로 해결합니다.</p>
          </div>
          <ul className="r-contact">
            <li>
              <span className="r-key">Email</span>
              <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
            </li>
            <li>
              <span className="r-key">GitHub</span>
              {/* r-url: 글자가 이미 주소라 인쇄 때 주소를 뒤에 다시 붙이지 않는다 (resume.css @media print) */}
              <a href={GITHUB_URL} className="r-url">
                {shortUrl(GITHUB_URL)}
              </a>
            </li>
            <li>
              <span className="r-key">Portfolio</span>
              <a href={SITE_URL} className="r-url">
                {shortUrl(SITE_URL)}
              </a>
            </li>
          </ul>
        </header>

        <section className="r-section">
          <h2>소개</h2>
          {aboutParagraphs.map((parts, i) => (
            <p key={i} className="r-para">
              {parts.map((part, j) => (typeof part === 'string' ? part : <strong key={j}>{part.text}</strong>))}
            </p>
          ))}
          <ul className="r-strengths">
            {strengths.map((s) => (
              <li key={s.title}>
                <strong>{s.title}</strong> — {s.desc}
              </li>
            ))}
          </ul>
        </section>

        <section className="r-section">
          <h2>학력 · 교육 · 활동</h2>
          <ul className="r-timeline">
            {[...education, ...activities].map((e) => (
              <li key={e.title}>
                <span className="r-period">{e.period}</span>
                <div>
                  <h3 className="r-item-title">{e.title}</h3>
                  <p className="r-meta">{e.organization}</p>
                  <p className="r-desc">{e.description}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="r-section">
          <h2>기술</h2>
          <dl className="r-skills">
            {skillGroups.map((g) => (
              <div key={g.title}>
                <dt>{g.title}</dt>
                <dd>
                  {g.skills.map((s, i) => (
                    <span key={s.name}>
                      {i > 0 && ', '}
                      {s.main ? <strong>{s.name}</strong> : s.name}
                    </span>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="r-section">
          <h2>프로젝트</h2>
          {projects.map((p) => {
            const links = resumeLinks(p)
            return (
              <article key={p.id} className="r-project">
                {/* 두 쪽에 맞추려고 제목·분류·부제를 한 줄에, 스택·링크를 한 줄에 둔다 */}
                <div className="r-project-head">
                  <h3 className="r-item-title">{plainTitle(p.title)}</h3>
                  <span className="r-tag">{TYPE_LABEL[p.type]}</span>
                  <span className="r-meta">{p.subtitle}</span>
                </div>
                <p className="r-desc">{p.description}</p>
                <p className="r-desc">
                  <span className="r-label">성과</span>
                  {p.achievement}
                </p>
                {(p.stacks.length > 0 || links.length > 0) && (
                  <p className="r-stack">
                    {p.stacks.length > 0 && (
                      <>
                        <span className="r-label">스택</span>
                        {p.stacks.join(' · ')}
                      </>
                    )}
                    {links.length > 0 && <span className="r-links">{links.join('  |  ')}</span>}
                  </p>
                )}
              </article>
            )
          })}
        </section>
      </main>
    </div>
  )
}
