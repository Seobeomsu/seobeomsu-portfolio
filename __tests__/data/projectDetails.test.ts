import { allProjects } from '@/data/projects'
import { detailRouteIds, projectDetails, publishedDetails, type ProjectDetail } from '@/data/projectDetails'
import { ACCOUNT_IDS, INTERNAL_NAMES, TOOL_NAMES, denyPattern } from '@/test-utils/denyList'

const textOf = (d: ProjectDetail) =>
  [
    d.summary,
    d.glance.what,
    d.glance.role,
    d.glance.result,
    ...(d.glanceTodo ?? []),
    ...(d.resultsTodo ?? []),
    ...d.design.flatMap((s) => s.todo ?? []),
    ...d.background,
    ...d.design.flatMap((s) => [s.title, ...s.body]),
    ...d.results,
    ...d.stack.flatMap((g) => [g.area, ...g.items]),
    d.linkNote ?? '',
    ...d.links.map((l) => l.label),
  ].join(' ')

describe('프로젝트 상세 문안 (data/projectDetails.ts)', () => {
  it('모든 상세 id가 프로젝트 목록에 있다', () => {
    const ids = new Set(allProjects.map((p) => p.id))
    for (const d of projectDetails) expect(ids.has(d.id)).toBe(true)
  })

  it('상세 id가 겹치지 않는다', () => {
    const ids = projectDetails.map((d) => d.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('요청한 6개 프로젝트의 상세가 있다', () => {
    expect(projectDetails.map((d) => d.id).sort()).toEqual(
      ['augment-janggi', 'byeoldori', 'byeoltokki', 'lucky-rabbit', 'rabbit-farmer', 'raildock'].sort(),
    )
  })

  it('모두 DRAFT(사용자 확인 전)다', () => {
    for (const d of projectDetails) expect(d.draft).toBe(true)
  })

  it('각 상세에 한 줄 요약 · 배경 · 단계별 설계 · 결과 · 스택이 있고, 그림이 1~2개다', () => {
    for (const d of projectDetails) {
      expect(d.summary.length).toBeGreaterThan(10)
      expect(d.background.length).toBeGreaterThan(0)
      expect(d.design.length).toBeGreaterThanOrEqual(3)
      expect(d.results.length).toBeGreaterThan(0)
      expect(d.stack.length).toBeGreaterThan(0)
      const figs = d.design.filter((s) => s.diagram).length
      expect(figs).toBeGreaterThanOrEqual(1)
      expect(figs).toBeLessThanOrEqual(2)
    }
  })

  it('결과의 수치는 카드에 있는 수치뿐이다', () => {
    for (const d of projectDetails) {
      const p = allProjects.find((x) => x.id === d.id)!
      const card = [p.subtitle, p.description, p.story, p.achievement].join(' ')
      const nums = d.results.join(' ').match(/\d[\d,.]*/g) ?? []
      for (const n of nums) expect({ id: d.id, n, inCard: card.includes(n) }).toEqual({ id: d.id, n, inCard: true })
    }
  })

  it('맨 위 "한눈에"(무엇 / 내 역할 / 결과) 세 줄이 있고, 결과 줄의 수치도 카드에 있는 수치뿐이다', () => {
    for (const d of projectDetails) {
      expect(d.glance.what.length).toBeGreaterThan(10)
      expect(d.glance.role.length).toBeGreaterThan(5)
      expect(d.glance.result.length).toBeGreaterThan(5)
      const p = allProjects.find((x) => x.id === d.id)!
      const card = [p.subtitle, p.description, p.story, p.achievement].join(' ')
      const nums = d.glance.result.match(/\d[\d,.]*/g) ?? []
      for (const n of nums) expect({ id: d.id, n, inCard: card.includes(n) }).toEqual({ id: d.id, n, inCard: true })
    }
  })

  it('문단은 4문장 이하다 (읽기 쉽게)', () => {
    // 문장 끝: 마침표·물음표·느낌표 뒤에 공백이나 끝 (Next.js·6000.3·.ics 같은 점은 세지 않는다)
    const sentences = (p: string) => (p.match(/[.!?](?=\s|$)/g) ?? []).length
    const long = projectDetails.flatMap((d) =>
      [...d.background, ...d.design.flatMap((s) => s.body)]
        .filter((p) => sentences(p) > 4)
        .map((p) => `${d.id}: ${p.slice(0, 30)}… (${sentences(p)}문장)`),
    )
    expect(long).toEqual([])
  })

  it('확인되지 않은 주장은 TODO 칸에만 있고, 본문에는 "TODO"가 없다', () => {
    const todosOf = (d: ProjectDetail) => [...(d.glanceTodo ?? []), ...(d.resultsTodo ?? []), ...d.design.flatMap((s) => s.todo ?? [])].join(' ')
    const byeoldori = todosOf(projectDetails.find((d) => d.id === 'byeoldori')!)
    for (const claim of ['약 20개 제어 API', '22만', '30~80단계', '10만', '팀 인원']) expect(byeoldori).toContain(claim)
    const raildock = todosOf(projectDetails.find((d) => d.id === 'raildock')!)
    for (const claim of ['80%', '40%', '최우수상']) expect(raildock).toContain(claim)
    for (const d of projectDetails) {
      const body = [d.summary, ...Object.values(d.glance), ...d.background, ...d.design.flatMap((s) => [s.title, ...s.body]), ...d.results]
      expect(body.join(' ')).not.toMatch(/TODO/)
    }
  })

  it('링크는 https 주소다', () => {
    for (const d of projectDetails) d.links.forEach((l) => expect(l.url).toMatch(/^https:\/\//))
  })

  it('행운토끼 상세에 발송 규모·수신자 선정·탐지 회피·에뮬레이터 제품명·계정 아이디가 없다', () => {
    const lr = projectDetails.find((d) => d.id === 'lucky-rabbit')!
    const text = textOf(lr)
    expect(text).not.toMatch(
      denyPattern(['무작위', '랜덤', 'random', '우회', '해시태그', '간격'], [...ACCOUNT_IDS, ...TOOL_NAMES, ...INTERNAL_NAMES]),
    )
    expect(text).not.toMatch(/[0-9,]+\s*(건|명|회)/)
  })

  it('레일독 상세는 비동기 파이프라인을 구현했다고 쓰지 않는다 (설계 참여만)', () => {
    const rd = projectDetails.find((d) => d.id === 'raildock')!
    const step = rd.design.find((s) => s.title.includes('비동기'))!
    expect(step.title).toContain('설계 참여')
    expect(step.body.join(' ')).toContain('구현은 팀원')
  })

  it('파머 버니 상세는 미출시·모의 결제를 밝힌다', () => {
    const rf = projectDetails.find((d) => d.id === 'rabbit-farmer')!
    expect(textOf(rf)).toMatch(/미출시/)
    expect(textOf(rf)).toMatch(/모의/)
  })

  it('공개 저장소에 올리면 안 되는 운영 자료 흔적이 없다', () => {
    for (const d of projectDetails) {
      expect(textOf(d)).not.toMatch(/GA4|Search Console|애드핏|AdFit|수익|매출|방문자|@[a-z0-9_.]+\.(com|net)/i)
    }
  })

  it('정적 경로는 모든 상세를 덮고, 배포 빌드(draft 숨김)에는 내용이 나가지 않는다', () => {
    expect(detailRouteIds().sort()).toEqual(projectDetails.map((d) => d.id).sort())
    expect(publishedDetails(false)).toHaveLength(0)
    expect(publishedDetails(true).map((d) => d.id).sort()).toEqual(projectDetails.map((d) => d.id).sort())
  })
})
