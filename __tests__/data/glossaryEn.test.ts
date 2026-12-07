/**
 * 영어판 용어집(docs/i18n-glossary.md) 결정이 문안 전체에 한 가지로 적용됐는지 확인한다.
 * 용어를 바꾸려면 용어집과 이 테스트를 함께 고친다.
 */
import { allProjectsEn } from '@/data/en/projects'
import { experiencesEn } from '@/data/en/experience'
import { uiEn } from '@/data/en/ui'

const byId = (id: string) => allProjectsEn.find((p) => p.id === id)!
const proseOf = (p: (typeof allProjectsEn)[number]) => [p.title, p.subtitle, p.description, p.story, p.achievement].join(' ')

/** 화면에 나오는 영어 문장(프로젝트·경력·문자열 UI). 주소·스택 이름은 뺀다. */
const allProse = [
  ...allProjectsEn.map(proseOf),
  ...experiencesEn.flatMap((e) => [e.title, e.organization, e.description]),
  uiEn.ownerName,
  uiEn.hero.status,
  uiEn.hero.tagline,
  ...uiEn.hero.subcopy,
  ...uiEn.hero.metrics.flatMap((m) => [m.label, m.dir]),
  ...uiEn.about.strengths.flatMap((s) => [s.title, s.desc]),
  ...Object.values(uiEn.card.typeLabel),
  ...Object.values(uiEn.modal.typeLabel),
].join('\n')

describe('영어판 용어집 (docs/i18n-glossary.md)', () => {
  it('이름: 서범수 = Beomsu Seo (이름 + 성)', () => {
    expect(uiEn.ownerName).toBe('Beomsu Seo')
    expect(allProse).not.toMatch(/Seo Beomsu|Beom Su|Seo Beom-su/)
  })

  it.each([
    ['졸업작품 → capstone project', /graduation (project|work)/i],
    ['최우수상 → Top Excellence Award', /Top Prize|Grand Prize|First Place|Best Award/i],
    ['팀장 → team lead', /team leader/i],
    ['족보 → past exams', /\bjokbo\b|exam bank/i],
    ['자유게시판 → general discussion board', /free board/i],
    ['증강장기 → Augment Janggi', /Jeunggang|Augmented Janggi/i],
    ['파머 버니 → Farmer Bunny (예전 이름 래빗 파머 금지)', /Rabbit Farmer/i],
    ['기수 → Cohort 8', /8th (cohort|generation)|generation 8/i],
    ['음양력 → lunar–solar', /lunar\/solar|solar\/lunar|yin-?yang/i],
    ['backend (하이픈 없음)', /back-end/i],
  ])('쓰지 않는 표현: %s', (_rule, banned) => {
    expect(allProse).not.toMatch(banned)
  })

  it('최우수상·백엔드 리드: 레일독', () => {
    const t = proseOf(byId('raildock'))
    expect(t).toContain('Top Excellence Award')
    expect(t).toContain('backend lead')
  })

  it('졸업작품·팀장: 별도리 부제', () => {
    expect(byId('byeoldori').subtitle).toContain('Capstone project (team lead)')
  })

  it('장기: 카드에서 처음 나올 때 "Janggi (Korean chess)"로 풀어 쓴다', () => {
    const p = byId('augment-janggi')
    const t = [p.subtitle, p.description, p.story, p.achievement].join(' ')
    expect(t.indexOf('Janggi')).toBe(t.indexOf('Janggi (Korean chess)'))
  })

  it('행안부: 처음 나올 때 정식 이름과 약칭(MOIS)을 함께 쓴다', () => {
    const p = byId('byeoltokki')
    const t = [p.description, p.story, p.achievement].join(' ')
    expect(t.indexOf('MOIS')).toBe(t.indexOf('Korea Ministry of the Interior and Safety (MOIS)') + 'Korea Ministry of the Interior and Safety ('.length)
  })

  it('족보·동아리: past-exams archive, student club', () => {
    const t = proseOf(byId('club-homepage'))
    expect(t).toContain('past-exams archive')
    expect(t).toContain('student club')
    expect(experiencesEn.map((e) => e.title)).toContain('KT AIVLE School, Cohort 8')
  })

  describe('숫자·단위 표기', () => {
    it('범위는 en dash(30–80), "~" 대신 "about"', () => {
      expect(allProse).not.toMatch(/\d-\d/)
      expect(allProse).not.toMatch(/~\s?\d/)
    })
    it('배수는 ×(3×), 알파벳 x를 쓰지 않는다', () => {
      expect(allProse).not.toMatch(/\d\s?x\b/)
    })
    it('다섯 자리 이상 숫자에는 천 단위 쉼표를 쓴다 (220,000)', () => {
      expect(allProse).not.toMatch(/\b\d{5,}\b/)
    })
  })
})
