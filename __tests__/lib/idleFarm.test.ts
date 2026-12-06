import { GROW_TICKS, WORKER_REST, demoFarm, isIdle, nearestRipe, newFarm, tapTile, tick, tileLabel, type Farm } from '@/lib/idleFarm'

const ticks = (f: Farm, n: number) => Array.from({ length: n }).reduce<Farm>((acc) => tick(acc), f)

describe('미니 방치형 밭', () => {
  it('빈 땅 → 갈기 → 심기 → 자라는 중에는 눌러도 그대로', () => {
    let f = newFarm(4)
    let r = tapTile(f, 1)
    expect(r.action).toBe('till')
    expect(r.farm.tiles[1]).toEqual({ state: 'tilled' })
    r = tapTile(r.farm, 1)
    expect(r.action).toBe('plant')
    expect(r.farm.tiles[1]).toEqual({ state: 'growing', age: 0 })
    f = r.farm
    r = tapTile(f, 1)
    expect(r.action).toBe('wait')
    expect(r.farm).toBe(f)
  })

  it('tapTile은 원래 밭을 바꾸지 않고, 범위 밖은 무시한다', () => {
    const f = newFarm(4)
    const copy = JSON.parse(JSON.stringify(f))
    tapTile(f, 0)
    expect(f).toEqual(copy)
    expect(tapTile(f, 9).farm).toBe(f)
    expect(tapTile(f, -1).farm).toBe(f)
  })

  it(`심은 당근은 ${GROW_TICKS}틱 뒤 다 자란다`, () => {
    let f = tapTile(tapTile(newFarm(1), 0).farm, 0).farm
    f = ticks(f, GROW_TICKS - 1)
    expect(f.tiles[0].state).toBe('growing')
    f = tick(f)
    expect(f.tiles[0]).toEqual({ state: 'ripe' })
  })

  it('다 자란 칸을 누르면 직접 거두고 간 땅으로 돌아간다', () => {
    const f: Farm = { tiles: [{ state: 'ripe' }], carrots: 2, worker: 0, rest: 0 }
    const r = tapTile(f, 0)
    expect(r.action).toBe('harvest')
    expect(r.farm.carrots).toBe(3)
    expect(r.farm.tiles[0]).toEqual({ state: 'tilled' })
  })

  it('토끼 일꾼은 가장 가까운 다 자란 칸으로 가서 거두고 쉰다', () => {
    const f: Farm = {
      tiles: [{ state: 'ripe' }, { state: 'empty' }, { state: 'empty' }, { state: 'ripe' }, { state: 'empty' }],
      carrots: 0,
      worker: 4,
      rest: 0,
    }
    expect(nearestRipe(f)).toBe(3)
    const a = tick(f)
    expect(a.worker).toBe(3)
    expect(a.carrots).toBe(1)
    expect(a.tiles[3]).toEqual({ state: 'tilled' })
    expect(a.rest).toBe(WORKER_REST)
    // 쉬는 동안은 거두지 않는다
    const b = ticks(a, WORKER_REST)
    expect(b.carrots).toBe(1)
    const c = tick(b)
    expect(c.carrots).toBe(2)
    expect(c.worker).toBe(0)
  })

  it('거리가 같으면 앞 칸부터', () => {
    const f: Farm = {
      tiles: [{ state: 'empty' }, { state: 'ripe' }, { state: 'empty' }, { state: 'ripe' }],
      carrots: 0,
      worker: 2,
      rest: 0,
    }
    expect(nearestRipe(f)).toBe(1)
    expect(nearestRipe(newFarm(3))).toBe(-1)
  })

  it('막 다 자란 칸은 같은 틱에 거두지 않는다(한 틱은 보인다)', () => {
    const f: Farm = { tiles: [{ state: 'growing', age: GROW_TICKS - 1 }], carrots: 0, worker: 0, rest: 0 }
    const a = tick(f)
    expect(a.tiles[0]).toEqual({ state: 'ripe' })
    expect(a.carrots).toBe(0)
    expect(tick(a).carrots).toBe(1)
  })

  it('자라는 칸·다 자란 칸이 없으면 쉬는 밭이고, tick은 같은 객체를 돌려준다(그림이 안 바뀜)', () => {
    const f = tapTile(newFarm(3), 0).farm
    expect(isIdle(f)).toBe(true)
    expect(tick(f)).toBe(f)
    expect(isIdle(demoFarm())).toBe(false)
  })

  it('맛보기 밭은 그대로 두면 일꾼이 모두 거두고 결국 쉰다', () => {
    const end = ticks(demoFarm(), 20)
    expect(isIdle(end)).toBe(true)
    expect(end.carrots).toBe(3)
    expect(end.tiles.filter((t) => t.state === 'tilled')).toHaveLength(5)
  })

  it('칸 이름은 상태와 할 일을 말한다', () => {
    expect(tileLabel({ state: 'empty' }, 0)).toBe('밭 1: 빈 땅. 눌러서 갈기')
    expect(tileLabel({ state: 'growing', age: 1 }, 2)).toBe(`밭 3: 자라는 중 (2/${GROW_TICKS})`)
    expect(tileLabel({ state: 'ripe' }, 7)).toContain('수확')
  })
})
