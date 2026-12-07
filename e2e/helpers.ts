import fs from 'node:fs'
import path from 'node:path'
import AxeBuilder from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'

/** 이 심각도의 위반이 하나라도 있으면 실패 */
const FAIL_IMPACTS = new Set(['serious', 'critical'])

/** out/ 안에 이 경로의 페이지가 있는지 (예: 'en/' → out/en/index.html) */
export function hasPage(route: string) {
  return fs.existsSync(path.join(process.cwd(), 'out', route, 'index.html'))
}

/**
 * framer-motion의 화면 진입 애니메이션(opacity 0 → 1)이 끝나야 색 대비를 제대로 잰다.
 * 끝까지 천천히 내려 모든 섹션을 한 번씩 보이게 한 뒤 맨 위로 돌아온다.
 */
export async function revealWholePage(page: Page) {
  await page.evaluate(async () => {
    const step = Math.max(200, Math.floor(window.innerHeight * 0.6))
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo(0, y)
      await new Promise((r) => setTimeout(r, 120))
    }
    window.scrollTo(0, 0)
  })
  await page.waitForTimeout(800)
}

/** axe로 검사하고 serious·critical 위반이 없으면 통과. 위반 목록을 실패 메시지에 담는다. */
export async function expectNoSeriousViolations(page: Page, include?: string) {
  let builder = new AxeBuilder({ page })
  if (include) builder = builder.include(include)
  const { violations } = await builder.analyze()
  const blocking = violations.filter((v) => v.impact && FAIL_IMPACTS.has(v.impact))
  const report = blocking.map((v) => ({
    rule: v.id,
    impact: v.impact,
    help: v.help,
    nodes: v.nodes.slice(0, 5).map((n) => n.target.join(' ')),
  }))
  // 가벼운 위반(minor·moderate)은 기록만
  const minor = violations.filter((v) => !blocking.includes(v)).map((v) => `${v.id}(${v.impact})`)
  if (minor.length) console.log(`[axe] 참고(실패 아님): ${minor.join(', ')}`)
  expect(report, JSON.stringify(report, null, 2)).toEqual([])
}
