/**
 * WebGL을 쓸 수 없는 크롬에서 ?no3d 없이 열어도(실제 방문자와 같은 경로) 죽지 않고 2D로 모든 프로젝트가 보이는지.
 * --disable-3d-apis 로 WebGL·WebGL2를 끈다. CI 러너에는 GPU도 없다.
 * - 크롬이 HTML-in-Canvas를 지원하지 않으면: 처음부터 2D
 * - 지원하면(157+): 3D를 시도하다 WebGL2를 못 열어 스스로 2D로 돌아와야 한다
 * 어느 쪽이든 결과는 같아야 한다.
 */
import { test, expect, type Page } from '@playwright/test'
import { projects } from '../data/projects'

test.use({ launchOptions: { args: ['--disable-3d-apis'] } })

function collectPageErrors(page: Page) {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(String(e)))
  return errors
}

test('WebGL이 없으면 3D 없이 2D 그리드로, 예외 없이', async ({ page }) => {
  const errors = collectPageErrors(page)
  await page.goto('./#projects')

  const support = await page.evaluate(() => {
    const c = document.createElement('canvas')
    c.setAttribute('content', 'drawable')
    return {
      htmlInCanvas: (c as unknown as { content?: string }).content === 'drawable',
      webgl2: !!document.createElement('canvas').getContext('webgl2'),
    }
  })
  test.info().annotations.push({ type: 'browser', description: JSON.stringify(support) })
  expect(support.webgl2).toBe(false)

  await expect(page.locator('h1').first()).toBeVisible()
  // 3D 캔버스가 잠깐 붙더라도 곧 사라지고 2D 카드가 남아야 한다
  await expect(page.locator('#projects canvas')).toHaveCount(0, { timeout: 10_000 })
  const section = page.locator('#projects')
  for (const p of projects) {
    await expect(section.getByRole('button', { name: `${p.title} 상세 보기` })).toBeVisible()
  }
  // 대체 화면에서도 상세 창이 열린다
  await section.getByRole('button', { name: `${projects[0].title} 상세 보기` }).click()
  await expect(page.getByRole('dialog', { name: projects[0].title })).toBeVisible()

  expect(errors, errors.join('\n')).toEqual([])
})

test('?no3d 이면 기능 감지와 상관없이 2D', async ({ page }) => {
  const errors = collectPageErrors(page)
  await page.goto('?no3d#projects')
  await expect(page.locator('#projects canvas')).toHaveCount(0)
  await expect(page.getByRole('button', { name: '3D 회랑' })).toHaveCount(0)
  for (const p of projects) {
    await expect(page.getByText(p.title, { exact: true }).first()).toBeAttached()
  }
  expect(errors, errors.join('\n')).toEqual([])
})
