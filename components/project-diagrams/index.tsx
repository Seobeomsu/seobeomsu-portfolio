import type { ComponentType } from 'react'
import type { DiagramId } from '@/data/projectDetails'
import { ByeoldoriArchitecture, ByeoldoriEduEngine } from './byeoldori'
import { ByeoltokkiJusobox, ByeoltokkiWorker, JanggiEngine, JanggiRoom } from './byeoltokki'
import { FarmerLayers, FarmerQaGate } from './rabbit-farmer'
import { LuckyRabbitDmSafety, LuckyRabbitPublish } from './lucky-rabbit'
import { RaildockFileSystem, RaildockSameOrigin } from './raildock'

/** data/projectDetails.ts 의 DiagramId → 손으로 그린 SVG 컴포넌트 */
export const diagrams: Record<DiagramId, ComponentType> = {
  'byeoldori-architecture': ByeoldoriArchitecture,
  'byeoldori-edu-engine': ByeoldoriEduEngine,
  'byeoltokki-worker': ByeoltokkiWorker,
  'byeoltokki-jusobox': ByeoltokkiJusobox,
  'janggi-engine': JanggiEngine,
  'janggi-room': JanggiRoom,
  'farmer-layers': FarmerLayers,
  'farmer-qa-gate': FarmerQaGate,
  'lucky-publish': LuckyRabbitPublish,
  'lucky-dm': LuckyRabbitDmSafety,
  'raildock-files': RaildockFileSystem,
  'raildock-origin': RaildockSameOrigin,
}
