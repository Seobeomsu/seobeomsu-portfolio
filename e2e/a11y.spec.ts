/**
 * 페이지 단위 접근성 점검 — 빌드된 out/ 을 크롬으로 열고 axe로 검사한다. serious·critical 위반이면 실패.
 * 3D 회랑은 GPU·크롬 157+가 필요하므로 여기서는 ?no3d (2D 경로)로 본다. 3D 실패 시 대체 동작은 fallback.spec.ts.
 */
import { test, expect } from '@playwright/test'
import { projects } from '../data/projects'
import { expectNoSeriousViolations, hasPage, revealWholePage } from './helpers'

// '움직임 줄이기' — CSS reveal 애니메이션이 꺼져 처음부터 다 보인다 (framer-motion 이동도 꺼짐)
test.use({ reducedMotion: 'reduce' })

const PAGES = [
  { name: '홈 (2D)', route: '?no3d', file: '' },
  { name: '영문 홈', route: 'en/?no3d', file: 'en/' },
  { name: '이력서', route: 'resume/', file: 'resume/' },
]

for (const p of PAGES) {
  test(`axe: ${p.name}`, async ({ page }) => {
    test.skip(!hasPage(p.file), `out/${p.file}index.html 없음 — 이 페이지는 아직 없다`)
    await page.goto(p.route)
    await expect(page.locator('h1').first()).toBeVisible()
    await revealWholePage(page)
    await expectNoSeriousViolations(page)
  })
}

test('axe: 프로젝트 상세 창을 연 상태', async ({ page }) => {
  await page.goto('?no3d#projects')
  const first = projects[0]
  await revealWholePage(page)
  await page.getByRole('button', { name: `${first.title} 상세 보기` }).click()
  const dialog = page.getByRole('dialog', { name: first.title })
  await expect(dialog).toBeVisible()
  await expect(dialog).toHaveAttribute('aria-modal', 'true')
  // 대화상자 자체 + 열린 상태의 페이지 전체(배경 처리 포함)
  await expectNoSeriousViolations(page, '[role="dialog"]')
  await expectNoSeriousViolations(page)
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
})
