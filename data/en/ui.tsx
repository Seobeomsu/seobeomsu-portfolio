/**
 * DRAFT — English UI strings, translated from data/ui.tsx (content/refresh-1207).
 * NOT reviewed by the site owner yet. Review every line before publishing /en/.
 * Numbers and facts must stay identical to the Korean text; do not add claims.
 */
import type { UiStrings } from '@/data/ui'

export const uiEn: UiStrings = {
  lang: 'en',
  // Romanization of 서범수 — owner to confirm the preferred spelling/order.
  ownerName: 'Beomsu Seo',
  nav: {
    links: [
      { label: 'About', href: '#about' },
      { label: 'Skills', href: '#skills' },
      { label: 'Projects', href: '#projects' },
      { label: 'Experience', href: '#experience' },
      { label: 'Contact', href: '#contact' },
    ],
    resume: 'Resume',
    languageLabel: 'Language',
  },
  hero: {
    status: '// Backend developer · open to opportunities',
    tagline: '01 — Problems into structure.',
    headline: (
      <>
        <span className="reveal block" style={{ ['--d' as string]: '0.18s' }}>I define problems</span>
        <span className="reveal block" style={{ ['--d' as string]: '0.26s' }}>
          and{' '}
          <span className="relative whitespace-nowrap text-signal">
            <span className="text-signal/40 font-mono font-normal">[</span>
            solve
            <span className="text-signal/40 font-mono font-normal">]</span>
          </span>{' '}
          them with structure
          <span className="cursor-blink text-signal font-normal ml-1">▊</span>
        </span>
      </>
    ),
    subcopy: [
      'Java · Spring Boot backend developer',
      'I own the whole path, from defining problems from the user’s perspective to designing the system architecture.',
    ],
    metrics: [
      { value: 80, prefix: '−', suffix: '%', label: 'File traffic', dir: 'S3/CloudFront redesign', ctx: 'RAILDOCK' },
      { value: 3, prefix: '×', suffix: '', label: 'Post uploads', dir: 'Anonymous author masking', ctx: 'CLUB' },
      { value: 40, prefix: '−', suffix: '%', label: 'AI file access latency', dir: 'Separated data access', ctx: 'RAILDOCK' },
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
      <>I graduated from Chungbuk National University with a double major in Astronomy &amp; Space Science and Software, and have focused on <strong className="text-fg font-medium">backend development with Java · Spring Boot</strong>. Beyond simply building features, I care about <strong className="text-signal font-medium">precisely defining the core of a problem</strong> and solving it structurally.</>,
      <>In my capstone project Byeoldori I designed a <strong className="text-fg font-medium">JSON-driven execution engine</strong>, and in Raildock I cut file traffic by <strong className="text-amber font-medium">80%</strong> by <strong className="text-fg font-medium">redesigning the S3/CloudFront architecture</strong>.</>,
      <>I bring the <strong className="text-fg font-medium">teamwork and timing</strong> I learned in my university orchestra (Line Philharmonic) into how I collaborate on software.</>,
    ],
    strengths: [
      { tag: 'DEFINE', title: 'Problem definition', desc: 'I analyze problems from the user, service and system level to find what really matters.' },
      { tag: 'DESIGN', title: 'Architecture design', desc: 'I design for scalability and maintainability, and apply separation of responsibilities in real projects.' },
      { tag: 'PROVE', title: 'Proven with numbers', desc: 'I deliver measurable results, such as an 80% cut in traffic and 3× more post uploads.' },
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
    hint3d: 'Drag or use the ← → keys to browse · click a card for details',
    hint2d: 'All projects at a glance',
    viewLabel: 'View mode',
    view3d: '3D gallery',
    view2d: 'List',
  },
  gallery: {
    regionLabel: 'Projects 3D gallery',
    prevLabel: 'Previous project',
    prev: 'Prev',
    nextLabel: 'Next project',
    next: 'Next',
  },
  card: {
    typeLabel: { graduation: 'Capstone · Team', team: 'Team project', personal: 'Personal project' },
    draftBadge: 'Draft · needs review',
    newWindow: '(opens in new tab)',
    detailLabel: (title) => `${title} details`,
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
        Experience / <span className="text-signal">Education</span>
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
    resumeLabel: 'Resume PDF',
  },
}
