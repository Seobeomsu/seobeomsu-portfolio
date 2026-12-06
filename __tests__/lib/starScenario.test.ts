import {
  EMPTY_SCENE,
  SCENARIO,
  STARS,
  applyStep,
  backgroundStars,
  clampStep,
  stateAt,
  twinkle,
} from '@/lib/starScenario'

const ids = new Set(STARS.map((s) => s.id))

describe('별자리 시나리오 엔진', () => {
  it('시나리오가 가리키는 별은 모두 정의돼 있다', () => {
    for (const step of SCENARIO) {
      const refs = [
        ...('light' in step ? step.light : []),
        ...('focus' in step ? step.focus : []),
        ...('link' in step ? step.link.flat() : []),
        ...('guide' in step ? step.guide : []),
      ]
      refs.forEach((id) => expect(ids.has(id)).toBe(true))
    }
  })

  it('0단계는 안내 문구만 있고 아무 별도 켜지지 않는다', () => {
    const s = stateAt(SCENARIO, 0)
    expect(s.caption).toBe(SCENARIO[0].say)
    expect(s.lit).toEqual([])
    expect(s.links).toEqual([])
  })

  it('단계가 쌓인다: 켠 별·이은 선은 남고, 강조(focus)는 그 단계에서만', () => {
    const s2 = stateAt(SCENARIO, 2)
    expect(s2.lit).toHaveLength(7)
    expect(s2.links).toHaveLength(7)
    const s3 = stateAt(SCENARIO, 3)
    expect(s3.focus).toEqual(['merak', 'dubhe'])
    expect(s3.links).toHaveLength(7)
    const s4 = stateAt(SCENARIO, 4)
    expect(s4.focus).toEqual([])
    expect(s4.guide).toEqual(['merak', 'polaris'])
  })

  it('마지막 단계에서 북극성이 켜진다', () => {
    const end = stateAt(SCENARIO, SCENARIO.length - 1)
    expect(end.lit).toContain('polaris')
    expect(end.lit).toHaveLength(8)
  })

  it('같은 별을 두 번 켜도 한 번만 들어간다', () => {
    const s = applyStep(applyStep(EMPTY_SCENE, { say: 'a', light: ['dubhe'] }), {
      say: 'b',
      light: ['dubhe', 'merak'],
    })
    expect(s.lit).toEqual(['dubhe', 'merak'])
  })

  it('applyStep은 원래 상태를 바꾸지 않는다', () => {
    const before = stateAt(SCENARIO, 1)
    const copy = JSON.parse(JSON.stringify(before))
    applyStep(before, SCENARIO[2])
    expect(before).toEqual(copy)
  })

  it('범위 밖 단계는 잘라 낸다', () => {
    expect(clampStep(-3, 6)).toBe(0)
    expect(clampStep(99, 6)).toBe(5)
    expect(clampStep(2.7, 6)).toBe(2)
    expect(stateAt(SCENARIO, 99)).toEqual(stateAt(SCENARIO, SCENARIO.length - 1))
    expect(stateAt([], 3)).toEqual(EMPTY_SCENE)
  })
})

describe('배경 별·반짝임', () => {
  it('배경 별은 씨앗이 같으면 같은 자리, 그림 안쪽', () => {
    const a = backgroundStars(22)
    expect(a).toEqual(backgroundStars(22))
    expect(a).not.toEqual(backgroundStars(22, 8))
    for (const s of a) {
      expect(s.x).toBeGreaterThanOrEqual(0)
      expect(s.x).toBeLessThanOrEqual(280)
      expect(s.y).toBeGreaterThanOrEqual(0)
      expect(s.y).toBeLessThanOrEqual(150)
      expect(s.r).toBeGreaterThan(0)
    }
  })

  it('반짝임 밝기는 정해진 세 단계 중 하나이고 결정적이다', () => {
    for (let i = 0; i < 22; i++) {
      for (let t = 0; t < 40; t++) {
        const v = twinkle(i, t)
        expect([0.35, 0.6, 1]).toContain(v)
        expect(twinkle(i, t)).toBe(v)
      }
    }
  })

  it('한 틱에 바뀌는 별은 일부뿐이다 (텍스처를 다시 올릴 일이 적게)', () => {
    let changedMax = 0
    for (let t = 1; t < 60; t++) {
      let changed = 0
      for (let i = 0; i < 22; i++) if (twinkle(i, t) !== twinkle(i, t - 1)) changed++
      changedMax = Math.max(changedMax, changed)
    }
    expect(changedMax).toBeLessThanOrEqual(11)
  })
})
