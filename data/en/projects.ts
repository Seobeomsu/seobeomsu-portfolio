/**
 * DRAFT — English translation of data/projects.ts (content/refresh-1207 @ 06d8f7c, fact-checked 2026-12-07 text).
 * Line-edited for US English (feat/i18n-en-polish). NOT reviewed by the site owner yet.
 *
 * Rules: same ids, order, type, featured/draft flags, URLs and link count as the Korean file
 * (enforced by __tests__/data/projectsEn.test.ts). Numbers and facts must stay identical;
 * do not add claims. Source comments (출처) live in the Korean file.
 * Terminology follows docs/i18n-glossary.md (checked by __tests__/data/glossaryEn.test.ts).
 * Tense: past for finished work (Raildock, club website), present for live services and work in progress.
 */
import { SHOW_DRAFTS, type Project } from '@/data/projects'

export const allProjectsEn: Project[] = [
  {
    id: 'byeoldori',
    title: '⭐ Byeoldori',
    subtitle: 'Stargazing education platform · Capstone project (team lead)',
    description:
      'A stargazing education service with an Android app (Kotlin, Jetpack Compose), a Kotlin Spring Boot server and a Next.js website. Built as a capstone project at Chungbuk National University, it is now deployed and running as a web service at byeoldori.com.',
    story:
      'I found that hard-coding educational content made the app harder to maintain with every new feature. I treated this as a structural problem: I defined lesson scenarios as JSON data and designed an execution engine (EduEngine) that interprets them. The star map embeds Stellarium Web in a WebView, bridged to Android and controlled through about 20 APIs, and lookups on the Korea Meteorological Administration (KMA) ultra-short-term forecast 3D grid (about 220,000 cells) run in O(1). Since graduation, I have hardened the live service with backoff and re-fetching of missed time slots when the KMA API is congested, daily database backups with restore drills, and blue-green zero-downtime deployments.',
    achievement:
      'Runs lesson flows averaging 30–80 steps entirely from data, so new content ships without an app update. Still live as a web service after graduation.',
    stacks: ['Kotlin', 'Spring Boot', 'MySQL', 'MongoDB', 'Redis', 'Jetpack Compose', 'Next.js', 'Cloudflare Workers', 'Oracle Cloud'],
    githubUrl: 'https://github.com/Astronomy-Software/Byeoldori_App',
    liveUrl: 'https://byeoldori.com',
    type: 'graduation',
    featured: true,
  },
  {
    // Do not say the async pipeline was implemented — the owner only took part in its design.
    id: 'raildock',
    title: '🚂 Raildock',
    subtitle: 'AI-powered railway facility maintenance platform · Top Excellence Award, KT AIVLE School Big Project',
    description:
      'An AI platform for analyzing images and videos of railway facility defects. As backend lead, I owned the delivery architecture for AI outputs and the chatbot’s LLM API integration (8 weeks, 2026.01–02).',
    story:
      'Performance degraded because the backend server handled every large image and video file itself. I diagnosed this as a traffic bottleneck combined with a server carrying too many responsibilities, then designed and built an architecture that separated file delivery from data processing: AI outputs were stored in S3 and served directly through CloudFront.',
    achievement:
      'Cut file traffic by about 80% · Reduced AI model file access latency by 40% · Top Excellence Award (2026.03)',
    stacks: ['Kotlin', 'Spring Boot', 'AWS S3', 'CloudFront', 'RAG/LLM', 'React'],
    githubUrl: 'https://github.com/AIVLE-08-14/raildock-server',
    type: 'team',
  },
  {
    id: 'club-homepage',
    title: '🏛 Student Club Website',
    subtitle: 'Community platform for a departmental student club',
    description:
      'A dedicated community site for a departmental student club, with a past-exams archive, announcements and a general discussion board.',
    story:
      'After launch, I found that the past-exams board was barely used. Because sharing past exams was the #1 requirement, I ran user interviews and learned the main cause: members were reluctant to post under their own names.',
    achievement: 'Proposed and shipped an anonymous posting option that hides author names; post uploads rose about 3×.',
    stacks: ['Spring Boot', 'JPA', 'MySQL', 'React'],
    githubUrl: 'https://github.com/Seobeomsu',
    type: 'personal',
  },

  // ── Late 2026 ─────────────────────────────────────────────────
  {
    id: 'byeoltokki',
    title: '🐰 Byeoltokki (byeoltokki.com)',
    subtitle: 'Everyday web tools + tips blog',
    description:
      'One site that brings together 13 tools (including 2 games) and 62 guide articles: a lunar–solar calendar converter, Jusobox (converts Korean addresses into English for overseas checkout), a password and username generator, an age calculator, a D-Day countdown, a character counter, a bill splitter, a unit converter, a QR code generator and more. Runs as a statically generated (SSG) Next.js app on Cloudflare Workers.',
    story:
      'Giving each tool its own site scatters domains, deployments and search indexing. I consolidated per-tool routes and namespaced Markdown guides into one Next.js app, prerendered every page at build time and deployed it to a single Worker with @opennextjs/cloudflare. The old Vercel addresses (jusobox, eumyang) now permanently redirect (308) to the unified domain. Jusobox proxies the Korea Ministry of the Interior and Safety (MOIS) English address API through a server route that keeps the API key hidden (6-second timeout), and maps the response field by field with pure functions. The calendar converter wraps the stateful korean-lunar-calendar library in a pure function that creates a fresh instance on every call, validates the date range (1391–2050, per the Korea Astronomy and Space Science Institute (KASI) calendar) and returns null on failure. I also corrected the calendar articles against primary sources.',
    achievement:
      '13 tools · 62 guide articles (92 sitemap URLs) · 18 corrections to lunar-calendar articles after checking primary sources · address presets for online stores · .ics export for lunar dates.',
    stacks: ['Next.js 16', 'React 19', 'TypeScript', 'Tailwind CSS v4', 'Cloudflare Workers', '@opennextjs/cloudflare', 'MOIS Address API', 'korean-lunar-calendar', 'Vitest'],
    githubUrl: 'https://github.com/Seobeomsu',
    liveUrl: 'https://byeoltokki.com',
    type: 'personal',
  },
  {
    id: 'augment-janggi',
    title: '♟️ Augment Janggi',
    subtitle: 'Browser-based Janggi (Korean chess) with augment cards · play the AI or a friend',
    description:
      'A free browser Janggi game that layers 20 augment cards, in the style of Teamfight Tactics (TFT), on top of standard rules. Play the AI, or play a friend in real time with a 6-digit room code. Runs on the Byeoltokki site.',
    story:
      'I designed augments to fold into the standard Janggi engine as Rules flags (foldRules), so move generation and AI evaluation share one rule set. The AI uses alpha-beta search (3 plies by default, 4 in the endgame) with quiescence search. For friend matches, a single Cloudflare Durable Object per room owns the game state. It supports simultaneous hidden augment picks (30 s), a 90 s move clock and a 60 s reconnect window, and guards against abuse with rate limits on creating and joining rooms, Origin checks and automatic cleanup of empty rooms.',
    achievement:
      '20 augments in 3 tiers (Soldier 8 · General 6 · Grand General 6; picked at the start, move 20 and move 40) · 4 starting formations · AI and online friend matches · rules checked and corrected against the Korea Janggi Association regulations.',
    stacks: ['Next.js 16', 'React 19', 'TypeScript', 'Cloudflare Workers', 'Cloudflare Durable Objects', 'Vitest'],
    githubUrl: 'https://github.com/Seobeomsu',
    liveUrl: 'https://janggi.byeoltokki.com',
    type: 'personal',
  },
  {
    id: 'rabbit-farmer',
    title: '🥕 Farmer Bunny',
    subtitle: 'Idle rabbit farm game in Unity 6.3 (in development, unreleased)',
    description:
      'An idle farming game where rabbit workers till the fields by day and pound rice cakes on the moon by night. Each stage runs through 4 waves to a harvest-festival boss, and expansion (prestige) grants permanent upgrades. Android and Windows builds; in private development.',
    story:
      'In an idle game, player trust collapses once random rewards, time-based rewards and saves get tangled. I moved the game rules into a pure C# Core isolated from the engine (built against .NET Standard so it cannot reference the engine), drew all randomness from a seeded RNG stored in the save file, and calculated every time-based reward from a trusted clock only. Saves are protected by SHA-256 verification, rotating backups and quarantine of corrupted files, and I validated the economy curves in a Python simulator first. A visual gate automatically measures 99 screenshots at 1080×2400 (text contrast, minimum text size and more) and catches UI defects before merge.',
    achievement:
      'About 1,200 EditMode tests (960 tests + 273 TestCases) · automated visual QA gate · displayed gacha odds locked in by tests on actual draw samples · hardened purchase sequence (grant → save → verify save → complete purchase; mock payments).',
    stacks: ['Unity 6000.3', 'C#', 'uGUI', 'TextMesh Pro', 'NUnit', 'Python'],
    githubUrl: 'https://github.com/Seobeomsu',
    type: 'personal',
  },

  // Lucky Rabbit: describe the DM automation only at the feature / safety-design level.
  // Do not mention send volume, how recipients are chosen, anything readable as detection evasion,
  // or account operation details (same rule as the Korean entry).
  {
    id: 'lucky-rabbit',
    title: '🍀 Lucky Rabbit',
    subtitle: 'Instagram DM automation + a campaign that features rabbit creators',
    description:
      'A social media campaign that features one rabbit creator per edition as “Today’s Lucky Rabbit.” I built and run the photo selection → verification → posting pipeline, plus feature-notice DMs — which the official API cannot send — through UI automation of the Android app.',
    story:
      'On the posting side, picking and checking photos by hand each time kept leading to duplicate photos, photos of animals other than rabbits and caption-format mistakes. So I split pre-posting checks into 5 stages, filter out duplicate and near-duplicate photos with image hashes (aHash/dHash), and schedule posts through the Instagram Graph API. For DMs, the official API does not let an account start a conversation, so I built UI automation that drives the Instagram app inside an Android emulator via ADB and uiautomator2. The goal: never send the wrong thing, even when no one is watching. Beyond the send log, it skips any conversation that already contains a message, so nothing is sent twice even if the log is lost. It sends only when the typed text matches, then re-reads the screen to confirm delivery; anything unconfirmed does not count as a success. The daily cap is calculated from the send log, so re-running never exceeds it. Live sends run only from an approved commit on a clean working tree (dry-run mode is separate). On GPU overheating, rate limits, a broken monitoring log, repeated failures or a block notice, it stops itself and leaves a stop marker, so it does not run again until a person has checked.',
    achievement:
      'Posting: 5-stage verification + image-hash duplicate blocking. DM automation: a safety-first design with duplicate-send prevention, on-screen confirmation after each send and automatic stop on anomalies; 57 tests on the send path.',
    stacks: ['Python', 'ADB', 'uiautomator2', 'Android Emulator', 'Instagram Graph API', 'Notion API', 'Oracle Cloud Object Storage', 'PowerShell'],
    githubUrl: 'https://github.com/Seobeomsu',
    links: [
      { label: 'instagram', url: 'https://www.instagram.com/lucky_rabbit_0710/' },
      { label: 'tiktok', url: 'https://www.tiktok.com/@lucky_rabbit_0710' },
    ],
    type: 'personal',
  },
  // BYAHT: company/service overview only (owner's instruction); role and results not provided.
  {
    id: 'byaht',
    title: '💼 BYAHT',
    subtitle: 'Influencer marketing automation startup · Glow.B',
    description:
      'A Seoul-based startup (founded in 2023) building Glow.B, an AI campaign operations platform for influencer marketing agencies.',
    story:
      'Glow.B automates campaign operations — from recruiting creators and pitching collaborations to reviewing content and reporting to clients — and lets agencies run campaigns through a white-label client portal that carries their own logo.',
    achievement:
      'Glow.B: automated creator recruiting, collaboration proposals, content review and client reporting, plus a white-label client portal (service overview).',
    stacks: [],
    githubUrl: 'https://github.com/Seobeomsu',
    liveUrl: 'https://www.byaht.com',
    type: 'team',
  },
]

/** Projects shown on /en/. Drafts are dropped from deploy builds, same as the Korean list. */
export const projectsEn: Project[] = SHOW_DRAFTS ? allProjectsEn : allProjectsEn.filter((p) => !p.draft)
