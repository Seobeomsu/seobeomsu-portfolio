'use client'
/**
 * 시안 A — 살아 있는 카드: 카드 안에서 실제로 만져 볼 수 있는 맛보기들(3D 모드 live·both, lib/protoFlags.ts).
 * 3D 회랑에서는 이 HTML이 그대로 캔버스 텍스처로 그려지고, 입력·버튼은 3D 위치 그대로 동작한다.
 *
 * GPU 부담: 3D에서는 눈에 보이는 변화가 생길 때마다 카드 텍스처를 다시 올리고 다시 그린다.
 * 계속 움직이는 것은 파머 버니 밭 시계(FARM_TICK_MS, 자라는 칸이 있을 때만)와, 켰을 때의 별도리 별지도 반짝임(DEMO_TICK_MS)뿐이고,
 * 둘 다 animate가 true일 때(가운데 카드·맛보기 열림·화면에 보임·움직임 줄이기 꺼짐)만 돈다.
 * 나머지는 누르거나 입력할 때만 바뀐다. requestPaint 반복 루프는 없다.
 *
 * 별도리: 끌기 별지도(StarMapDemo)가 기본이다(배포 빌드 멈춤은 fix/starmap-freeze로 고침, 크롬에서 확인).
 * ?proto=live,steps 를 붙이면 단계 단추만 있는 StarStepsDemo로 바꿔 볼 수 있다.
 *
 * 각 맛보기는 components/ui/live/ 아래에 있다. 모두 사이트에 이미 있는 사실만 쓰고 '시연용'이라 밝힌다.
 */
import { useSyncExternalStore } from 'react'
import { readStarMapProto, type LiveDemoKind } from '@/lib/liveProto'
import type { DemoProps } from './live/shared'
import { FarmDemo } from './live/FarmDemo'
import { StarMapDemo } from './live/StarMapDemo'
import { StarStepsDemo } from './live/StarStepsDemo'
import { MiniToolsDemo } from './live/MiniToolsDemo'
import { JanggiDemo } from './live/JanggiDemo'
import { AnonPostDemo, DataPathDemo } from './live/ExplainerDemos'

export { FarmDemo, StarMapDemo, StarStepsDemo, MiniToolsDemo, JanggiDemo, AnonPostDemo, DataPathDemo }

const noopSubscribe = () => () => {}
const serverFalse = () => false

export function LiveDemo({ kind, project, animate, tabIndex }: DemoProps & { kind: LiveDemoKind }) {
  const starmap = useSyncExternalStore(noopSubscribe, readStarMapProto, serverFalse)
  switch (kind) {
    case 'idle-farm':
      return <FarmDemo animate={animate} tabIndex={tabIndex} />
    case 'star-map':
      return starmap ? <StarMapDemo animate={animate} tabIndex={tabIndex} /> : <StarStepsDemo tabIndex={tabIndex} />
    case 'mini-tools':
      return <MiniToolsDemo tabIndex={tabIndex} />
    case 'janggi-moves':
      return <JanggiDemo project={project} tabIndex={tabIndex} />
    case 'data-path':
      return <DataPathDemo tabIndex={tabIndex} />
    case 'anon-post':
      return <AnonPostDemo tabIndex={tabIndex} />
  }
}
