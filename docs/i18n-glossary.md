# English glossary (/en/)

Decisions for the English version of the portfolio (`data/en/*`, `lib/siteMetadata.ts`).
The Korean files (`data/projects.ts`, `data/experience.ts`, `data/ui.tsx`) remain the source of truth for facts and numbers.
`__tests__/data/glossaryEn.test.ts` enforces the decisions marked **(tested)**. To change a term, update this table and that test together.

Audience: US technical recruiters and engineers who do not read Korean.

## 1. Terminology

| Korean | English (use this) | Rejected options | Rationale |
|---|---|---|---|
| 서범수 | **Beomsu Seo** (tested) | Seo Beomsu, Beom-su Seo | Western order (given name, family name) is what US recruiters and ATS forms expect; matches the existing `ownerName`. The GitHub handle (Seobeomsu) keeps Korean order, which is fine as a handle. Spelling of the given name needs owner confirmation (open question). |
| 졸업작품 / 졸업 프로젝트 | **capstone project** (tested) | graduation project, graduation work | "Capstone project" is the standard US term for a final-year team project. "Graduation project" reads as a translation. Badge: `Capstone · team`; modal: `Capstone project`. |
| 최우수상 (빅프로젝트) | **Top Excellence Award** (tested) | Grand Prize, First Place, Top Prize | In Korean contests 최우수상 usually ranks below 대상 (Grand Prize). "Grand Prize", "First Place" and "Top Prize" could all overstate the award if a 대상 existed. "Top Excellence Award" is the common literal rendering and makes no ranking claim. If the owner confirms 최우수상 was the highest award given, switch to "First Place" (clearer to recruiters). |
| 증강장기 | **Augment Janggi** (tested); first mention on the card: **Janggi (Korean chess)** (tested) | Jeunggang Janggi, Augmented Chess | A romanized "Jeunggang" means nothing to English readers; "augment" is the term TFT players already know. "Janggi" stays because it is the game's real name, glossed once per card. |
| 증강 | augment / augment card | buff, perk | Matches the Teamfight Tactics (TFT) vocabulary the design borrows; TFT is spelled out on first mention. |
| 상차림 | starting formation | setup, opening | Describes the 4 alternative piece arrangements without implying chess "openings" (move sequences). |
| 족보 | **past exams**, past-exams archive / board (tested) | jokbo, exam bank, test bank | Describes what the content is. "Test bank" implies publisher material. |
| 자유게시판 | general discussion board (tested) | free board | "Free board" is Konglish. |
| 동아리 / 학과 동아리 | student club / departmental student club (tested) | circle, society | Standard US campus term. Line Philharmonic: "student orchestra club". |
| 기수 (8기) | **Cohort 8** (tested) | 8th generation, batch 8 | "Cohort" is the US bootcamp/program term. Title: `KT AIVLE School, Cohort 8`. |
| 빅프로젝트 | Big Project | final project, capstone | Proper name of the AIVLE School program stage; kept as is. |
| 팀장 | **team lead** (tested) | team leader | "Team lead" is the usual title in US tech hiring. |
| 백엔드 리드 | **backend lead** (tested) | lead backend developer, back-end lead | Mirrors the Korean role exactly; no extra seniority implied. "Backend" without a hyphen throughout. |
| 행안부 (영문)주소 API | **Korea Ministry of the Interior and Safety (MOIS) English address API** on first mention (tested); **MOIS Address API** as the stack tag | Ministry of Interior API, Juso API | Official English name of the ministry plus the abbreviation readers will see later. |
| 기상청 | Korea Meteorological Administration (KMA) | Korean weather agency | Official English name; KMA after first mention. |
| KASI | Korea Astronomy and Space Science Institute (KASI) | — | Spelled out once. |
| 음양력 (변환기) | **lunar–solar calendar converter** (tested) | lunar/solar, yin-yang calendar | The Korean calendar is lunisolar; "lunar–solar" (en dash) is clear without being technical. |
| 대한장기협회 | Korea Janggi Association | — | Literal, matches the organization's role. |
| 정기 연주회 | regular concerts | subscription concerts | Neutral; "subscription" implies paid series. |
| 별도리 | **Byeoldori** | Stardori, gloss in parentheses | The Korean file already uses "Byeoldori" and the domain is byeoldori.com; a gloss would add noise. |
| 별토끼 | **Byeoltokki** | Star Rabbit | Matches byeoltokki.com, which recruiters will visit. No gloss. |
| 주소박스 | **Jusobox** | Address Box | Matches the old Vercel subdomain (jusobox) referenced in the story; the description explains what it does. |
| 행운토끼 | **Lucky Rabbit** | Haengun Tokki | The Korean file already pairs it with "Lucky Rabbit", and the campaign is public under that name. |
| 파머 버니 | **Farmer Bunny** (old name "Rabbit Farmer" banned, tested) | Pamo Beoni | Already the English product name in the Korean file. The internal id stays `rabbit-farmer`. |
| 바이엇 / 글로우비 | **BYAHT** / **Glow.B** | — | Company's own English branding. |

Rule for project names: use the name the Korean file already gives in parentheses; romanize only when there is no English name, and never add a translated gloss to a brand name.

## 2. Style rules

- **Spelling:** US English (analyze, color). Curly apostrophes and quotes (’ “ ”) in visible text.
- **Tense:** past for finished work (Raildock, club website, what was built); present for running services and their behavior (Byeoldori, Byeoltokki, Augment Janggi, Lucky Rabbit) and for Farmer Bunny (in development).
- **Voice:** first person, active, one strong verb per claim (designed, built, cut, shipped). No "was responsible for".
- **Case:** sentence case for headings, subtitles, buttons and aria-labels ("Featured projects", "View on GitHub"). Single-word nav items are capitalized. The mono link chips (`live`, `github`, `instagram`, `tiktok`) stay lowercase as a deliberate terminal-style design.
- **Lists in prose:** "A, B and C" (no serial comma, matching the existing draft). The interpunct `·` is kept only in labels, badges and achievement lists, never inside a sentence ("Java and Spring Boot", not "Java · Spring Boot", in prose).
- **Numbers (tested where noted):**
  - Approximate: "about 80%", never "~80%" (tested: no `~` before a digit).
  - Ranges: en dash without spaces, "30–80", "1391–2050", "2026.01–02" (tested: no hyphen between digits).
  - Multipliers: "3×" with the multiplication sign (tested: no "3x").
  - Thousands: "1,200", "220,000" (tested: no unseparated 5+ digit numbers). Years and 4-digit identifiers (1080×2400) are left alone.
  - Dates: `YYYY.MM`, same as the Korean site and the experience timeline (the data test requires the Korean digits to appear unchanged).
  - Units: "30 s", "6-second timeout" (hyphenated when used as an adjective), "3 plies".

## 3. Native reviewer pass (before → after)

The most important line edits in this pass. Facts and numbers are unchanged.

| Where | Before (draft) | After | Why |
|---|---|---|---|
| Hero headline | I define problems and [solve] them with structure | I define problems and [solve] them structurally | "Solve with structure" is a calque of 구조로 해결. |
| Hero tagline | 01 — Problems into structure. | 01 — From problems to structure. | Reads as a phrase rather than a fragment. |
| Hero subcopy | I own the whole path, from defining problems from the user’s perspective to designing the system architecture. | I take a problem from user-centered definition all the way to system architecture. | Removes the doubled "from … from". |
| About ¶1 | Beyond simply building features, I care about precisely defining the core of a problem and solving it structurally. | I care about more than shipping features: I pin down the real problem first, then solve it structurally. | Shorter, active. |
| About strength | apply separation of responsibilities | apply separation of concerns | Standard engineering term for 책임 분리. |
| Raildock subtitle | KT AIVLE School Big Project, Top Prize | Top Excellence Award, KT AIVLE School Big Project | Glossary; award first. |
| Raildock story | Performance degraded … I framed this as a traffic bottleneck and an overloaded responsibility | … I diagnosed this as a traffic bottleneck combined with a server carrying too many responsibilities … AI outputs were stored in S3 | "Overloaded responsibility" is not idiomatic; finished project → past tense. |
| Raildock result | File traffic cut by about 80% · AI model file access latency reduced by 40% | Cut file traffic by about 80% · Reduced AI model file access latency by 40% | Verb-first result bullets. |
| Club | Club Website · a past-exam archive, announcements and a free board | Student Club Website · a past-exams archive, announcements and a general discussion board | Konglish "free board"; "student club" is the US term. |
| Club story | the main cause was people’s reluctance to have their name shown as the author | members were reluctant to post under their own names | Plainer. |
| Byeoldori subtitle | Astronomy observation education platform | Stargazing education platform | "Astronomy observation education" stacks three nouns. |
| Byeoldori result | Handles education flows of 30–80 steps on average in a data-driven way — new content can be added without an app update. | Runs lesson flows averaging 30–80 steps entirely from data, so new content ships without an app update. | Active, concrete. |
| Byeoltokki | lunar/solar calendar converter · Jusobox (Korean address → English address for overseas payments) · D-Day counter | lunar–solar calendar converter · Jusobox (converts Korean addresses into English for overseas checkout) · D-Day countdown | Glossary; plain description. |
| Augment Janggi | Web Janggi (Korean chess) with augment cards (vs. AI · vs. friends) | Browser-based Janggi (Korean chess) with augment cards · play the AI or a friend | Nested parentheses removed; "TFT" spelled out in the description. |
| Farmer Bunny | made all randomness come from a seeded RNG … computed all time-based rewards only from a trusted clock | drew all randomness from a seeded RNG stored in the save file, and calculated every time-based reward from a trusted clock only | Strong verbs. |
| Experience | Chungbuk National University · Astronomy & Space Science / Software (double major) | Astronomy & Space Science and Software (double major) | The organization line already shows the university; avoids repeating it. |
| Experience | 2nd violin … Performed in multiple regular concerts. | Second violin … Performed in several regular concerts. | Spelled-out ordinal in prose. |
| Card button aria-label | ⭐ Byeoldori details | Details for ⭐ Byeoldori | Starts with the visible text "Details" (WCAG 2.5.3 label in name) and reads naturally. |
| View toggle group | View mode | Display mode | "View" alone can be heard as a verb by screen readers. |
| Gallery region | Projects 3D gallery | 3D project gallery | Natural adjective order. |
| Gallery hint | Drag or use the ← → keys to browse · click a card for details | Drag or press ← → to browse · Select a card for details | "Select" covers keyboard and touch, not just mouse. |
| Experience heading | Experience / Education | Experience & education | Sentence case; slash read aloud as "slash". |

### Still open (needs the owner or a component change)

| Item | Note |
|---|---|
| Emoji in project titles (⭐ 🚂 🏛 …) | They are part of `title`, so screen readers announce them inside every aria-label ("star Byeoldori, live, opens in new tab"). Fix would be in the components (wrap the emoji in `aria-hidden`), not in the strings. Not changed here. |
| Hero metric "×3" | The component renders `prefix` before the number, so the English card shows "×3" rather than "3×". Changing `prefix`/`suffix` for English only would make the metric data differ between languages; left as is. |
| Link chips `live`, `github`, `instagram`, `tiktok` | Lowercase by design (terminal style). Screen readers hear "Lucky Rabbit instagram (opens in new tab)", which is understandable. |
| Section kicker labels (`TIMELINE`, `education / activity`, `// PROVEN`, `SCROLL`) | Hard-coded English in components, shared by both languages; fine for /en/. |
| Award name | See 최우수상 above. |
| Tier names (Soldier · General · Grand General) | Literal renderings of 병졸 · 맹장 · 대장군. If the game has its own English labels, use those. |
