/**
 * DRAFT — English UI strings, translated from data/ui.tsx (content/refresh-1207).
 * Line-edited for US English (feat/i18n-en-polish). NOT reviewed by the site owner yet.
 * Review every line before publishing /en/. Terminology follows docs/i18n-glossary.md.
 * Case style: sentence case for headings, buttons and labels; title case only for nav items (single words).
 * Numbers and facts must stay identical to the Korean text; do not add claims.
 */
import type { UiStrings } from '@/data/ui'

export const uiEn: UiStrings = {
  lang: 'en',
  // Romanization of 서범수 in Western order (given name + family name) — owner to confirm spelling (Beomsu vs. Beom-su).
  ownerName: 'Beomsu Seo',
  nav: {
    links: [
      { label: 'About', href: '#about' },
      { label: 'Skills', href: '#skills' },
      { label: 'Projects', href: '#projects' },
      { label: 'Experience', href: '#experience' },
      { label: 'Contact', href: '#contact' },
    ],
    // The résumé page (/resume/) exists only in Korean; the screen-reader note says so.
    resume: 'Résumé',
    resumeNote: ' (Korean, print/PDF)',
    languageLabel: 'Language',
  },
  hero: {
    status: '// Backend developer · open to opportunities',
    tagline: '01 — From problems to structure.',
    headline: (
      <>
        <span className="reveal block" style={{ ['--d' as string]: '0.18s' }}>I define problems</span>
        <span className="reveal block" style={{ ['--d' as string]: '0.26s' }}>
          and{' '}
          <span className="relative whitespace-nowrap text-signal">
            <span className="text-signal/60 font-mono font-normal">[</span>
            solve
            <span className="text-signal/60 font-mono font-normal">]</span>
          </span>{' '}
          them structurally
          <span className="cursor-blink text-signal font-normal ml-1">▊</span>
        </span>
      </>
    ),
    subcopy: [
      'Java & Spring Boot backend developer',
      'I take a problem from user-centered definition all the way to system architecture.',
    ],
    metrics: [
      { value: 80, prefix: '−', suffix: '%', label: 'File traffic', dir: 'S3/CloudFront redesign', ctx: 'RAILDOCK' },
      { value: 3, prefix: '×', suffix: '', label: 'Post uploads', dir: 'Anonymous posting', ctx: 'CLUB' },
      { value: 40, prefix: '−', suffix: '%', label: 'AI file access latency', dir: 'Decoupled data access', ctx: 'RAILDOCK' },
    ],
    provenLabel: 'Measured results',
    ctaProjects: 'View projects',
  },
  about: {
    heading: (
      <>
        The kind of <span className="text-signal">developer</span> I am
      </>
    ),
    paragraphs: [
      <>I graduated from Chungbuk National University with a double major in Astronomy &amp; Space Science and Software, and I have focused on <strong className="text-fg font-medium">backend development with Java and Spring Boot</strong>. I care about more than shipping features: I <strong className="text-signal font-medium">pin down the real problem first</strong>, then solve it structurally.</>,
      <>For my capstone project, Byeoldori, I designed a <strong className="text-fg font-medium">JSON-driven execution engine</strong>. On Raildock, I cut file traffic by <strong className="text-amber font-medium">80%</strong> by <strong className="text-fg font-medium">redesigning the S3/CloudFront architecture</strong>.</>,
      <>I bring the <strong className="text-fg font-medium">teamwork and sense of timing</strong> I learned in a student orchestra (Line Philharmonic) to how I collaborate on software.</>,
    ],
    strengths: [
      { tag: 'DEFINE', title: 'Problem definition', desc: 'I look at problems from the user, service and system levels to find what actually matters.' },
      { tag: 'DESIGN', title: 'Architecture design', desc: 'I design for scalability and maintainability, and apply separation of concerns in real projects.' },
      { tag: 'PROVE', title: 'Proven with numbers', desc: 'I deliver measurable results, such as an 80% cut in file traffic and 3× more post uploads.' },
    ],
  },
  skills: {
    heading: (
      <>
        Tech <span className="text-signal">stack</span>
      </>
    ),
  },
  projects: {
    heading: (
      <>
        Featured <span className="text-signal">projects</span>
      </>
    ),
    hint3d: 'Drag or press ← → to browse · Select a card for details',
    hint2d: 'All projects at a glance',
    viewLabel: 'Display mode',
    view3d: '3D gallery',
    view2d: 'List',
  },
  gallery: {
    regionLabel: '3D project gallery',
    prevLabel: 'Previous project',
    prev: 'Prev',
    nextLabel: 'Next project',
    next: 'Next',
  },
  card: {
    typeLabel: { graduation: 'Capstone · team', team: 'Team project', personal: 'Personal project' },
    draftBadge: 'Draft · needs review',
    newWindow: '(opens in new tab)',
    detailLabel: (title) => `Details for ${title}`,
    detail: 'Details',
  },
  modal: {
    typeLabel: { graduation: 'Capstone project', team: 'Team project', personal: 'Personal project' },
    close: 'Close',
    visitSite: 'Visit site',
    viewGithub: 'View on GitHub',
  },
  experience: {
    heading: (
      <>
        Experience &amp; <span className="text-signal">education</span>
      </>
    ),
  },
  contact: {
    heading: (
      <>
        Let’s work <span className="text-signal">together</span>
      </>
    ),
    intro: 'I’m always open to new opportunities and challenges.',
    resumeLabel: 'Résumé (Korean, print/PDF)',
  },
}
