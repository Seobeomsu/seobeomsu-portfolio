import { projects, allProjects, type Project } from '@/data/projects'
import { ACCOUNT_IDS, TOOL_NAMES, denyPattern } from '@/test-utils/denyList'

describe('임시(draft)·새 프로젝트', () => {
  it('테스트·배포 빌드에서는 draft가 화면 목록에서 빠진다', () => {
    expect(projects.some((p) => p.draft)).toBe(false)
  })

  it('행운토끼는 인스타그램·틱톡 링크를 단다', () => {
    const lr = allProjects.find((p) => p.id === 'lucky-rabbit')!
    expect(lr.links?.map((l) => l.label)).toEqual(['instagram', 'tiktok'])
    lr.links!.forEach((l) => expect(l.url).toMatch(/^https:\/\//))
  })

  it('행운토끼 문안에 발송 규모·수신자 선정·탐지 회피·계정 아이디가 드러나지 않는다', () => {
    const lr = allProjects.find((p) => p.id === 'lucky-rabbit')!
    const text = [lr.title, lr.subtitle, lr.description, lr.story, lr.achievement, ...lr.stacks].join(' ')
    const deny = denyPattern(['무작위', '랜덤', 'random', '우회', '해시태그'], [...ACCOUNT_IDS, ...TOOL_NAMES])
    // 금지어 목록이 제대로 풀렸는지(빈 문자열·깨진 글자면 검사가 헛돈다)
    for (const name of [...ACCOUNT_IDS, ...TOOL_NAMES]) {
      expect(name.length).toBeGreaterThan(2)
      expect(`앞 ${name} 뒤`).toMatch(deny)
    }
    expect(text).not.toMatch(deny)
    expect(text).not.toMatch(/[0-9,]+\s*(건|명)/)
  })
})

describe('projects data', () => {
  it('공개 프로젝트는 8개다 (주소박스·음양력은 별토끼에 합침, 행운토끼·바이엇 추가)', () => {
    expect(projects).toHaveLength(8)
  })

  it('id가 중복되지 않는다', () => {
    const ids = projects.map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('liveUrl이 있으면 https 주소다', () => {
    projects
      .filter((p) => p.liveUrl)
      .forEach((p) => expect(p.liveUrl).toMatch(/^https:\/\//))
  })

  it('각 프로젝트에 필수 필드가 있다', () => {
    projects.forEach((p: Project) => {
      expect(p.id).toBeTruthy()
      expect(p.title).toBeTruthy()
      expect(p.description).toBeTruthy()
      expect(p.story).toBeTruthy()
      expect(p.achievement).toBeTruthy()
      expect(p.stacks).toBeInstanceOf(Array)
      expect(p.githubUrl).toBeTruthy()
      expect(p.type).toMatch(/^(graduation|team|personal)$/)
    })
  })

  it('별도리가 첫 번째(featured) 프로젝트다', () => {
    expect(projects[0].id).toBe('byeoldori')
    expect(projects[0].featured).toBe(true)
  })
})
