import { defineConfig } from '@playwright/test'

/**
 * 페이지 단위 접근성·대체 화면 점검. `npm run build` 뒤 out/ 을 작은 정적 서버로 띄워 검사한다.
 * 브라우저는 크롬 정식판(channel: 'chrome') — GitHub Actions ubuntu-latest에 미리 깔려 있다.
 * 다른 브라우저로 돌리려면 PW_CHANNEL 환경변수 (예: PW_CHANNEL=chromium, `npx playwright install chromium` 필요).
 */
const PORT = Number(process.env.PORT ?? 4173)
const channel = process.env.PW_CHANNEL ?? 'chrome'

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  use: {
    baseURL: `http://127.0.0.1:${PORT}/seobeomsu-portfolio/`,
    ...(channel === 'chromium' ? {} : { channel }),
    viewport: { width: 1280, height: 800 },
    locale: 'ko-KR',
  },
  webServer: {
    command: `node scripts/serve-out.mjs ${PORT}`,
    url: `http://127.0.0.1:${PORT}/seobeomsu-portfolio/`,
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
})
