import { defineConfig } from '@playwright/test'

const externalServer = process.env.TEMPLATE_REVIEW_URL

export default defineConfig({
  testDir: './tests/browser',
  timeout: 90_000,
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  outputDir: 'test-results',
  // A dev server's HMR chunks can fail during WebKit navigation; validate the shipped runtime instead.
  webServer: externalServer ? undefined : {
    command: 'npm run build && node node_modules/next/dist/bin/next start -p 3101 --hostname 127.0.0.1',
    url: 'http://127.0.0.1:3101/design-review?p=engineer&t=developer&v=2',
    env: { NEXT_BUILD_DIR: '.next-template-review', NEXT_TELEMETRY_DISABLED: '1', TEMPLATE_REVIEW_URL: 'http://127.0.0.1:3101' },
    reuseExistingServer: false,
    timeout: 300_000,
  },
  use: { baseURL: externalServer || 'http://127.0.0.1:3101', viewport: { width: 375, height: 812 }, reducedMotion: 'reduce', trace: 'retain-on-failure' },
  projects: [ { name: 'chromium', use: { browserName: 'chromium' } }, { name: 'firefox', use: { browserName: 'firefox' } }, { name: 'webkit', use: { browserName: 'webkit' } } ],
})