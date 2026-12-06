/**
 * DRAFT — English translation of data/projects.ts (content/refresh-1207 @ 06d8f7c, fact-checked 2026-12-07 text).
 * NOT reviewed by the site owner yet. Review every entry before publishing /en/.
 *
 * Rules: same ids, order, type, featured/draft flags, URLs and link count as the Korean file
 * (enforced by __tests__/data/projectsEn.test.ts). Numbers and facts must stay identical;
 * do not add claims. Source comments (출처) live in the Korean file.
 */
import { SHOW_DRAFTS, type Project } from '@/data/projects'

export const allProjectsEn: Project[] = [
  {
    id: 'byeoldori',
    title: '⭐ Byeoldori',
    subtitle: 'Astronomy observation education platform · Capstone project (team lead)',
    description:
      'An astronomy observation education service made up of an Android (Kotlin · Compose) app, a Kotlin Spring Boot server and a Next.js website. Completed as a capstone project at Chungbuk National University, then deployed and operated as a web service (byeoldori.com).',
    story:
      'I found that implementing educational content directly in code made maintenance harder as features grew. Seeing it as a structural problem, I defined education scenarios as JSON data and designed an execution engine (EduEngine) that interprets them. The star map runs Stellarium Web in a WebView, connected through an Android bridge and driven by about 20 control APIs, and lookups on the Korea Meteorological Administration (KMA) ultra-short-term forecast 3D grid (about 220,000 cells) run in O(1). After graduation, in operation, I strengthened reliability with backoff and re-collection of missed time slots when the KMA API is congested, daily DB backups with restore drills, and blue-green zero-downtime deployments.',
    achievement:
      'Handles education flows of 30–80 steps on average in a data-driven way — new content can be added without an app update. Running as a web service after graduation.',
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
    subtitle: 'AI-based railway facility maintenance platform · KT AIVLE School Big Project, Top Prize',
    description:
      'An AI platform that analyzes images and videos of railway facility defects. As backend lead, I owned the delivery structure for AI outputs and the chatbot’s LLM API integration (8 weeks, 2026.01–02).',
    story:
      'Performance degraded because the backend server processed every large image and video file. I framed this as a traffic bottleneck and an overloaded responsibility, then designed and built a structure that separates file delivery from data processing: AI outputs are stored in S3 and delivered directly through CloudFront.',
    achievement: 'File traffic cut by about 80% · AI model file access latency reduced by 40% · Top Prize (2026.03)',
    stacks: ['Kotlin', 'Spring Boot', 'AWS S3', 'CloudFront', 'RAG/LLM', 'React'],
    githubUrl: 'https://github.com/AIVLE-08-14/raildock-server',
    type: 'team',
  },
  {
    id: 'club-homepage',
    title: '🏛 Club Website',
    subtitle: 'Community platform for a department club',
    description: 'A community site for a department club, with a past-exam archive, announcements and a free board.',
    story:
      'After launch I noticed the past-exam board was barely used. Since sharing past exams was the #1 requirement, I ran user interviews and found that the main cause was people’s reluctance to have their name shown as the author.',
    achievement: 'Proposed and shipped an anonymous option that hides author names — post uploads rose about 3×.',
    stacks: ['Spring Boot', 'JPA', 'MySQL', 'React'],
    githubUrl: 'https://github.com/Seobeomsu',
    type: 'personal',
  },

  // ── Late 2026 ─────────────────────────────────────────────────
  {
    id: 'byeoltokki',
    title: '🐰 Byeoltokki (byeoltokki.com)',
    subtitle: 'Everyday tools collection + tips blog',
    description:
      'A site that brings 13 tools (including 2 games) — a lunar/solar calendar converter, Jusobox (Korean address → English address for overseas payments), password/ID generator, age calculator, D-Day counter, character counter, bill splitter, unit converter, QR code generator and more — together with 62 guide articles under one domain. Runs as Next.js SSG on Cloudflare Workers.',
    story:
      'Giving each tool its own site scatters domains, deployments and search indexing. I gathered per-tool routes and namespaced Markdown guides into a single Next.js app, prerendered everything at build time, and deployed it to a single Worker with @opennextjs/cloudflare. The old Vercel addresses (jusobox, eumyang) point to the unified domain with permanent redirects (308). Jusobox proxies the Ministry of the Interior and Safety (MOIS) English address API through a server route that keeps the key hidden (6-second timeout) and maps the response field by field with pure functions. The calendar converter wraps the stateful korean-lunar-calendar library in a pure-function wrapper that creates a new instance per call, validates the range and returns null on failure (1391–2050, per the KASI calendar), and I corrected the calendar articles against primary sources.',
    achievement:
      '13 tools · 62 guide articles (92 URLs in the sitemap), 18 corrections to lunar-calendar articles after checking primary sources, shopping-mall address presets, .ics export for lunar dates.',
    stacks: ['Next.js 16', 'React 19', 'TypeScript', 'Tailwind CSS v4', 'Cloudflare Workers', '@opennextjs/cloudflare', 'MOIS Address API', 'korean-lunar-calendar', 'Vitest'],
    githubUrl: 'https://github.com/Seobeomsu',
    liveUrl: 'https://byeoltokki.com',
    type: 'personal',
  },
  {
    id: 'augment-janggi',
    title: '♟️ Augment Janggi',
    subtitle: 'Web Janggi (Korean chess) with augment cards (vs. AI · vs. friends)',
    description:
      'A free web Janggi (Korean chess) game that adds 20 TFT-style augment cards on top of standard Janggi. Play against the AI, or play a friend in real time with a 6-digit room code. Runs on the Byeoltokki site.',
    story:
      'I designed augments to fold into the standard Janggi engine as Rules flags (foldRules), so move generation and AI evaluation share the same rules. The AI uses alpha-beta search (3 plies by default, 4 in the endgame) plus quiescence search. For friend matches, a single Cloudflare Durable Object room owns the game state; it supports simultaneous hidden augment picks (30 s), 90 s per move and 60 s to reconnect, and prevents abuse with rate limits on room creation and joins, Origin checks and automatic cleanup of empty rooms.',
    achievement:
      '20 augments in 3 tiers (Soldier 8 · General 6 · Grand General 6, picked at the start, move 20 and move 40), 4 opening setups, AI matches and online friend matches. Rules checked and corrected against the Korea Janggi Association regulations.',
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
      'An idle farming game where rabbit workers till the fields by day and pound rice cakes on the moon by night. Stages run through 4 waves to a harvest-festival boss, and expansion (prestige) grants permanent upgrades. Android and Windows builds, in private development.',
    story:
      'In an idle game, trust collapses when random rewards, time-based rewards and saves get tangled. I gathered the game rules into a pure C# Core separated from the engine (built against .NET Standard to block engine references), made all randomness come from a seeded RNG stored with the save, and computed all time-based rewards only from a trusted clock. Saves are protected with SHA-256 verification, backup rotation and quarantine of corrupted files, and I validated the economy curves first with a Python simulator. A visual gate that automatically measures 99 captures at 1080×2400 (text contrast, minimum text size and more) catches screen defects before merge.',
    achievement:
      'About 1,200 EditMode tests (960 tests + 273 TestCases), automated visual QA gate, displayed gacha odds locked in by tests on actual draw samples, and a hardened purchase sequence (grant → save → verify save → complete purchase; mock payments).',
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
    subtitle: 'Instagram DM automation + running a campaign that features rabbit creators',
    description:
      'A social media campaign that features one rabbit creator each round as “Today’s Lucky Rabbit.” I built and run the photo selection → verification → posting flow, plus the feature-notice DMs — which the official API cannot send — through UI automation of the Android app.',
    story:
      'On the posting side, choosing and checking photos by hand each time kept producing duplicate photos, photos of animals other than rabbits and caption-format mistakes, so I split pre-posting verification into 5 stages, filter out duplicate and near-duplicate photos with image hashes (aHash/dHash), and schedule posts through the Instagram Graph API. For DMs, the official API does not allow an account to start a conversation first, so I built UI automation that drives the Instagram app inside an Android emulator via ADB and uiautomator2. The goal is “never send the wrong thing, even when no one is watching.” On top of the send log, it skips any conversation that already contains a previous message, so nothing is sent twice even if the log is lost; it sends only when the entered text matches, then re-reads the screen to confirm delivery, and anything unconfirmed is not counted as a success. The daily cap is computed from the send log, so re-running never exceeds it. Real sends run only from an approved commit with a clean working tree (dry-run mode is separate), and on GPU overheating, rate limits, a broken monitoring log, consecutive failures or a block notice, it stops itself and leaves a stop marker, so it does not run again until a person has checked.',
    achievement:
      'Posting: 5-stage verification + image-hash duplicate-photo blocking. DM automation: a safety-first design with duplicate-send prevention, on-screen confirmation after sending and automatic stop on anomalies; 57 tests on the send path.',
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
      'A startup (founded in 2023, Seoul) building Glow.B, an AI campaign operations platform for influencer marketing agencies.',
    story:
      'Glow.B automates campaign operations — from recruiting creators and proposing collaborations to reviewing content and reporting to clients — and lets agencies run campaigns through a white-label client portal carrying their own logo.',
    achievement:
      'Glow.B: automates creator recruiting, collaboration proposals, content review and client reporting, with a white-label client portal (service overview).',
    stacks: [],
    githubUrl: 'https://github.com/Seobeomsu',
    liveUrl: 'https://www.byaht.com',
    type: 'team',
  },
]

/** Projects shown on /en/. Drafts are dropped from deploy builds, same as the Korean list. */
export const projectsEn: Project[] = SHOW_DRAFTS ? allProjectsEn : allProjectsEn.filter((p) => !p.draft)
