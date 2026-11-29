import { test, expect } from '@playwright/test'
import { build } from 'esbuild'
import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import tailwindcss from 'tailwindcss'

// Render the actual shared dashboard JSX, with synthetic account state and no external requests.
const dashboard = fs.readFileSync(path.resolve('app/dashboard/page.tsx'), 'utf8')
const sharedOverview = dashboard.slice(
  dashboard.indexOf('{/* ── OVERVIEW TAB ── */}'),
  dashboard.indexOf("{activeTab === 'overview' && isPro && isPublished && portfolio?.id && ("),
)
const fixture = `
import React from 'react';
import { createRoot } from 'react-dom/client';
import CvCard from './components/dashboard/CvCard';
const AssistantCard = () => null;
const setUpgradeProOnly = () => {};
const setShowUpgradeModal = () => {};
function Harness() {
  const { plan, published, tab, signedIn, hasPortfolio } = document.documentElement.dataset;
  const activeTab = tab;
  const isPro = plan === 'pro';
  const isPublished = published === 'true';
  const accessToken = signedIn === 'true' ? 'synthetic-token' : '';
  const portfolio = hasPortfolio === 'true' ? { id: 'synthetic-portfolio', edit_count: 1 } : null;
  const user = { id: 'synthetic-user' };
  return <main className="p-4"><h1>My Portfolio</h1>${sharedOverview}</main>;
}
createRoot(document.getElementById('app')).render(<Harness />);`

let script: string
let css: string
test.beforeAll(async () => {
  const result = await build({
    stdin: { contents: fixture, resolveDir: process.cwd(), loader: 'tsx' },
    bundle: true, write: false, platform: 'browser', jsx: 'automatic',
    define: { 'process.env.NODE_ENV': '"test"' },
  })
  script = result.outputFiles[0].text
  css = (await postcss([tailwindcss({ content: [
    { raw: fixture, extension: 'tsx' }, path.resolve('components/dashboard/CvCard.tsx'),
  ] })]).process('@tailwind base; @tailwind utilities;', { from: undefined })).css
})

async function mount(page: import('@playwright/test').Page, plan: string, published: boolean, tab = 'overview', signedIn = true, hasPortfolio = true) {
  await page.route('**/*', route => route.abort())
  await page.setContent(`<html data-plan="${plan}" data-published="${published}" data-tab="${tab}" data-signed-in="${signedIn}" data-has-portfolio="${hasPortfolio}"><head></head><body><div id="app"></div></body></html>`)
  await page.addStyleTag({ content: css })
  await page.addScriptTag({ content: script })
  await expect(page.getByRole('heading', { name: 'My Portfolio' })).toBeVisible()
}

for (const plan of ['free', 'basic', 'pro']) {
  test(`${plan} sees the CV card before and after publishing, on phone and desktop`, async ({ page }, info) => {
    for (const published of [false, true]) {
      await mount(page, plan, published)
      for (const width of [375, 1440]) {
        await page.setViewportSize({ width, height: 900 })
        await expect(page.getByText('Your CV', { exact: true })).toHaveCount(1)
        await expect(page.getByRole('button', { name: 'Download PDF', exact: true })).toBeVisible()
        await expect(page.getByRole('button', { name: plan === 'pro' ? 'Download Word (.docx)' : 'Word (.docx) Pro', exact: true })).toBeVisible()
        await expect(page.getByRole('checkbox', { name: 'Include my email, phone and WhatsApp' })).toBeChecked()
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
        if (plan === 'pro' && published) await page.screenshot({ path: info.outputPath(`pro-cv-${width}.png`), fullPage: true })
      }
    }
  })
}

test('CV controls stay on My Portfolio and require a session and saved portfolio', async ({ page }) => {
  for (const [tab, signedIn, hasPortfolio] of [
    ['edit', true, true], ['settings', true, true], ['overview', false, true], ['overview', true, false],
  ] as const) {
    await mount(page, 'pro', true, tab, signedIn, hasPortfolio)
    await expect(page.getByRole('button', { name: 'Download PDF', exact: true })).toHaveCount(0)
  }
})
