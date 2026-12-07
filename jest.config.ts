import type { Config } from 'jest'
import nextJest from 'next/jest.js'

const createJestConfig = nextJest({ dir: './' })

const config: Config = {
  coverageProvider: 'v8',
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  // e2e/ 는 Playwright 테스트 (npm run test:e2e)
  testPathIgnorePatterns: ['/node_modules/', '/e2e/'],
}

export default createJestConfig(config)
