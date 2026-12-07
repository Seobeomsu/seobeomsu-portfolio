/**
 * 한 페이지의 WebGL 예산 (순수 함수 — 단위 테스트한다).
 *
 * - 동시에 살아 있는 WebGL 캔버스(컨텍스트)는 최대 MAX_LIVE_CONTEXTS개.
 *   ?proto=both 에서는 히어로·프로젝트 회랑·경력 타임라인 셋이 되므로, 화면에서 먼 하나는 컨텍스트를 놓는다
 *   (lib/glPool.ts가 WEBGL_lose_context로 놓고, 다시 가까워지면 되살린다).
 * - 그리기 버퍼는 lib/coverflow의 backingScale(기기 픽셀 비율 최대 2배·캔버스 하나당 4백만 픽셀) 상한을 따른다.
 * - 텍스처 메모리 어림값(estimateGpuBytes)은 개발 모드에서 콘솔에 찍는다.
 */
export const MAX_LIVE_CONTEXTS = 2

export interface GlCandidate {
  id: string
  /** 화면에 보이는지 */
  visible: boolean
  /** 화면 가까이(한 화면 높이 안)인지 — 곧 보일 것이라 미리 되살린다 */
  near: boolean
  /** 지금 컨텍스트를 갖고 있는지 (같은 순위면 가진 쪽을 남겨 왔다 갔다 하지 않게) */
  held: boolean
  /** 등록 순서 (페이지 위쪽이 먼저) */
  order: number
}

/** 0: 보임, 1: 가까움, 2: 멂 */
export const glRank = (c: Pick<GlCandidate, 'visible' | 'near'>) => (c.visible ? 0 : c.near ? 1 : 2)

/**
 * 컨텍스트를 가질 캔버스들. 보이는 것 > 가까운 것 > 먼 것, 같으면 이미 가진 것, 그다음 페이지 위쪽.
 * 예산이 남으면 먼 것도 갖는다(그래서 캔버스가 둘 이하인 ?proto=live·?proto=space에서는 아무것도 놓지 않는다).
 */
export function allocateContexts(candidates: GlCandidate[], max = MAX_LIVE_CONTEXTS): Set<string> {
  const sorted = [...candidates].sort(
    (a, b) => glRank(a) - glRank(b) || Number(b.held) - Number(a.held) || a.order - b.order,
  )
  return new Set((Number.isFinite(max) ? sorted.slice(0, Math.max(0, max)) : sorted).map((c) => c.id))
}

export interface TexSize {
  w: number
  h: number
  /** 밉맵이 있으면 1/3 더 */
  mip?: boolean
}

/**
 * GPU 메모리 어림값(바이트). RGBA8 텍스처 + 그리기 버퍼(앞·뒤 두 장, 안티에일리어싱이면 멀티샘플 4배 한 장 더).
 * 드라이버마다 다르므로 '대략'이다. 개발 모드 로그·예산 문서용.
 */
export function estimateGpuBytes(textures: TexSize[], backing: { w: number; h: number; msaa?: boolean }): number {
  const tex = textures.reduce((sum, t) => sum + t.w * t.h * 4 * (t.mip ? 4 / 3 : 1), 0)
  const px = Math.max(0, backing.w) * Math.max(0, backing.h)
  const buffers = px * 4 * 2 + (backing.msaa ? px * 4 * 4 : 0)
  return Math.round(tex + buffers)
}

export const formatMB = (bytes: number) => `${(bytes / (1024 * 1024)).toFixed(1)}MB`
