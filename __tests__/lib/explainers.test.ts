import { allProjects } from '@/data/projects'
import { ANON, DELIVERY_TEXT, MOCK_POSTS, deliveryPath, displayAuthor, filesThroughServer } from '@/lib/explainers'

describe('레일독 전달 경로', () => {
  it('서버 경유: 파일이 서버를 지나간다', () => {
    expect(filesThroughServer('server')).toBe(true)
  })

  it('직접 전달: 파일은 S3 → CloudFront → 사용자, 서버는 데이터만', () => {
    expect(filesThroughServer('direct')).toBe(false)
    const files = deliveryPath('direct').filter((e) => e.carries === 'file')
    expect(files.map((e) => `${e.from}>${e.to}`)).toEqual(['s3>cdn', 'cdn>user'])
    expect(deliveryPath('direct').some((e) => e.from === 'server' && e.carries === 'data')).toBe(true)
  })

  it('설명 문구의 수치는 카드에 이미 있는 것(80%)뿐', () => {
    const card = allProjects.find((p) => p.id === 'raildock')!
    const text = Object.values(DELIVERY_TEXT)
      .map((t) => t.title + t.body)
      .join(' ')
      .replace(/S3/g, '')
    const numbers = text.match(/\d+/g) ?? []
    expect(numbers).toEqual(['80'])
    expect(card.achievement).toContain('80%')
  })
})

describe('동아리 익명 마스킹', () => {
  it('익명이면 이름 대신 "익명"', () => {
    expect(displayAuthor('홍길동', true)).toBe(ANON)
    expect(displayAuthor('홍길동', false)).toBe('홍길동')
  })

  it('익명일 때 예시 글 어디에도 이름이 남지 않는다', () => {
    for (const p of MOCK_POSTS) expect(displayAuthor(p.author, true)).not.toContain(p.author)
  })
})
