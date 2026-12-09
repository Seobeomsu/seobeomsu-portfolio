import { allProjects, projects } from '@/data/projects'
import { allProjectsEn, projectsEn } from '@/data/en/projects'
import { experiences } from '@/data/experience'
import { experiencesEn } from '@/data/en/experience'
import { ACCOUNT_IDS, TOOL_NAMES_EN, denyPattern } from '@/test-utils/denyList'

const HANGUL = /[ㄱ-힝]/

describe('영어 프로젝트 데이터 (data/en/projects.ts)', () => {
  it('한국어 프로젝트마다 같은 id의 영어판이 같은 순서로 있다 (3D 회랑이 두 언어에서 같게 동작)', () => {
    expect(allProjectsEn.map((p) => p.id)).toEqual(allProjects.map((p) => p.id))
    expect(projectsEn.map((p) => p.id)).toEqual(projects.map((p) => p.id))
  })

  it.each(allProjects.map((p) => [p.id, p] as const))('%s: 사실 필드(종류·주소·표시)와 스택·링크 개수가 같다', (id, ko) => {
    const en = allProjectsEn.find((p) => p.id === id)!
    expect(en).toBeDefined()
    expect(en.type).toBe(ko.type)
    expect(en.featured).toBe(ko.featured)
    expect(en.draft).toBe(ko.draft)
    expect(en.githubUrl).toBe(ko.githubUrl)
    expect(en.liveUrl).toBe(ko.liveUrl)
    expect(en.stacks).toHaveLength(ko.stacks.length)
    expect(en.links?.length ?? 0).toBe(ko.links?.length ?? 0)
    expect(en.links?.map((l) => l.url)).toEqual(ko.links?.map((l) => l.url))
  })

  it.each(allProjectsEn.map((p) => [p.id, p] as const))('%s: 영어 문구가 모두 채워져 있고 한글이 남지 않았다', (_id, en) => {
    for (const text of [en.title, en.subtitle, en.description, en.story, en.achievement, ...en.stacks]) {
      expect(text.trim()).not.toBe('')
      expect(text).not.toMatch(HANGUL)
    }
  })

  it('한국어 문안의 숫자가 영어판에도 그대로 있다 (본문·성과)', () => {
    // 한국어 숫자 표기를 영어식으로 바꾼 것만 허용: 22만 → 220,000, 10만 → 100,000
    const normalize = (s: string) =>
      s.replace(/22만/g, '220,000').replace(/10만/g, '100,000').replace(/~/g, '–').replace(/(\d)배/g, '$1×')
    const numbers = (s: string) => (s.match(/\d[\d,.]*/g) ?? []).map((n) => n.replace(/[.,]$/, ''))
    for (const ko of allProjects) {
      const en = allProjectsEn.find((p) => p.id === ko.id)!
      const enText = [en.title, en.subtitle, en.description, en.story, en.achievement].join(' ')
      for (const n of numbers(normalize([ko.description, ko.story, ko.achievement].join(' ')))) {
        expect({ id: ko.id, n, found: enText.includes(n) }).toEqual({ id: ko.id, n, found: true })
      }
    }
  })

  it('행운토끼 영어 문안에도 발송 규모·수신자 선정·탐지 회피·계정 아이디가 드러나지 않는다', () => {
    const lr = allProjectsEn.find((p) => p.id === 'lucky-rabbit')!
    const text = [lr.title, lr.subtitle, lr.description, lr.story, lr.achievement, ...lr.stacks].join(' ')
    expect(text).not.toMatch(denyPattern(['random', 'bypass', 'evad', 'circumvent', 'hashtag'], [...ACCOUNT_IDS, ...TOOL_NAMES_EN]))
    expect(text).not.toMatch(/\d[\d,]*\s*(DMs?|messages|recipients|people|accounts|users)\b/i)
  })
})

describe('영어 경력 데이터 (data/en/experience.ts)', () => {
  it('항목 수·기간·분류가 한국어와 같고 한글이 남지 않았다', () => {
    expect(experiencesEn).toHaveLength(experiences.length)
    experiencesEn.forEach((en, i) => {
      expect(en.period).toBe(experiences[i].period)
      expect(en.category).toBe(experiences[i].category)
      for (const text of [en.title, en.organization, en.description]) expect(text).not.toMatch(HANGUL)
    })
  })
})
