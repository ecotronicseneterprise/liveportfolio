import { test, expect, type Page } from '@playwright/test'
import { build } from 'esbuild'
import fs from 'node:fs'
import path from 'node:path'

// Real confirmation UI and routing logic; auth is synthetic and no requests can reach Supabase.
let script: string
const css = `body { margin: 0; } @font-face { font-family: 'FlowFixture'; src: url('/flow-font.woff2') format('woff2'); font-weight: 200 800; } .fixture-font { --lp-font: 'FlowFixture'; }\n` + ['tokens.css', 'flow.css'].map((f) => fs.readFileSync(path.resolve('components/onboarding/ui', f), 'utf8')).join('\n')
test.beforeAll(async () => {
  const result = await build({
    stdin: { contents: `import React from 'react'; import { createRoot } from 'react-dom/client'; import ConfirmEmail from './components/onboarding/ConfirmEmail'; import VerifyStep from './components/onboarding/VerifyStep'; createRoot(document.getElementById('app')).render(document.documentElement.dataset.mode === 'code' ? <VerifyStep/> : <ConfirmEmail/>);`, resolveDir: process.cwd(), loader: 'tsx' },
    bundle: true, write: false, platform: 'browser', jsx: 'automatic', loader: { '.css': 'empty' },
    define: { 'process.env.NODE_ENV': '"test"', 'process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY': '""' },
    plugins: [{ name: 'synthetic-auth', setup(builder) {
      builder.onResolve({ filter: /^(next\/navigation|next\/font\/local|@\/lib\/supabase|@\/lib\/onboarding\/use-flow|\.\/AccountStep|test-auth)$/ }, ({ path }) => ({ path, namespace: 'fixture' }))
      builder.onLoad({ filter: /.*/, namespace: 'fixture' }, ({ path: id }) => {
        const contents = id === 'next/navigation'
          ? `const router={replace:path=>{document.getElementById('destination').textContent=path}}; export const useRouter=()=>router;`
          : id === 'next/font/local' ? `export default ()=>({variable:'fixture-font'});`
          : id === '@/lib/supabase' ? `import {auth} from 'test-auth'; export const getSupabaseClient=()=>({auth});`
          : id === './AccountStep' ? `export const VERIFY_EMAIL_KEY='lp_verify_email';`
          : id === '@/lib/onboarding/use-flow' ? `import {auth} from 'test-auth'; export const getAuth=()=>auth; const flow={loading:false,email:'ada@example.com',goNext:async()=>{document.getElementById('destination').textContent='/create/import'}}; export const useFlow=()=>flow;`
          : `const mode=document.documentElement.dataset.mode;
             const session={user:{email:'ada@example.com',email_confirmed_at:mode==='unverified'?null:'2026-11-29'}};
             export const auth={
               getSession:async()=>{document.body.dataset.sessionCalls=String(Number(document.body.dataset.sessionCalls||0)+1); if(mode==='network') throw new TypeError('offline'); if(mode==='timeout') return new Promise(()=>{}); return {data:{session:['session','unverified'].includes(mode)?session:null},error:null}},
               verifyOtp:async(args)=>{document.body.dataset.verifyCalls=String(Number(document.body.dataset.verifyCalls||0)+1); if(args.token) document.body.dataset.submittedCode=args.token; return mode==='expired'?{data:{session:null},error:{message:'Token has expired or is invalid'}}:{data:{session},error:null}}
             };`
        return { contents, loader: 'js' }
      })
    } }],
  })
  script = result.outputFiles[0].text
})

async function mount(page: Page, mode: string, suffix = '') {
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    if (url.origin === 'http://confirmation.test' && url.pathname === '/auth/confirm') return route.fulfill({ contentType: 'text/html', body: `<html data-mode="${mode}"><body><div id="app"></div><output id="destination" aria-label="Destination"></output></body></html>` })
    if (url.origin === 'http://confirmation.test' && url.pathname === '/logo.svg') return route.fulfill({ contentType: 'image/svg+xml', body: fs.readFileSync(path.resolve('public/logo.svg')) })
    if (url.origin === 'http://confirmation.test' && url.pathname === '/flow-font.woff2') return route.fulfill({ contentType: 'font/woff2', body: fs.readFileSync(path.resolve('components/onboarding/ui/fonts/BricolageGrotesque.woff2')) })
    return route.abort()
  })
  await page.goto(`http://confirmation.test/auth/confirm${suffix}`)
  await page.addStyleTag({ content: css })
  await page.addScriptTag({ content: script })
  await expect(page.getByRole('link', { name: 'LivePortfolio home' })).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
}

test('default signup and recovery callbacks continue from the SDK session instead of showing a disabled button', async ({ page }) => {
  await mount(page, 'session', '?next=/create#access_token=synthetic&refresh_token=synthetic&type=signup')
  await expect(page.getByLabel('Destination')).toHaveText('/create')
  await expect(page.getByRole('button', { name: 'Confirm my email' })).toHaveCount(0)
  await mount(page, 'session', '#access_token=synthetic&refresh_token=synthetic&type=recovery')
  await expect(page.getByLabel('Destination')).toHaveText('/reset-password?recovery=1')
})

test('the signup code screen submits all eight digits and advances only after verification', async ({ page }) => {
  await mount(page, 'code')
  const code = page.getByRole('textbox', { name: '8-digit code' })
  await code.fill('123456')
  await page.getByRole('button', { name: 'Confirm', exact: true }).click()
  await expect(page.getByRole('alert')).toBeVisible()
  expect(await page.locator('body').getAttribute('data-verify-calls')).toBeNull()
  await expect(page.getByLabel('Destination')).toBeEmpty()
  await code.fill('12345678')
  await expect(code).toHaveValue('12345678')
  await page.getByRole('button', { name: 'Confirm', exact: true }).click()
  await expect(page.locator('body')).toHaveAttribute('data-submitted-code', '12345678')
  await expect(page.getByLabel('Destination')).toHaveText('/create/import')
})

test('custom token links wait for a click and never follow a foreign next', async ({ page }, info) => {
  await mount(page, 'empty', '?token_hash=synthetic&type=email&next=https://evil.example')
  await expect(page.getByRole('button', { name: 'Confirm my email' })).toBeEnabled()
  expect(await page.locator('body').getAttribute('data-verify-calls')).toBeNull()
  expect(await page.locator('body').getAttribute('data-session-calls')).toBeNull()
  for (const width of [375, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await page.screenshot({ path: info.outputPath(`confirm-${width}.png`), fullPage: true })
  }
  await page.getByRole('button', { name: 'Confirm my email' }).click()
  await expect(page.getByLabel('Destination')).toHaveText('/create')
  await expect(page.locator('body')).toHaveAttribute('data-verify-calls', '1')
})

for (const mode of ['empty', 'unverified', 'network']) {
  test(`${mode}: offers recovery and sign-in instead of a dead confirmation button`, async ({ page }) => {
    await mount(page, mode)
    await expect(page.getByRole('alert')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Get a new confirmation email' })).toHaveAttribute('href', '/create/verify')
    await expect(page.getByRole('link', { name: 'Back to sign in' })).toHaveAttribute('href', '/create/account?mode=signin')
    await expect(page.getByRole('button', { name: 'Confirm my email' })).toHaveCount(0)
    await expect(page.getByLabel('Destination')).toBeEmpty()
  })
}

test('an expired callback cannot reuse an unrelated existing session or display provider error details', async ({ page }) => {
  await mount(page, 'session', '#error=access_denied&error_description=private-provider-details')
  await expect(page.getByRole('alert')).toContainText('expired')
  await expect(page.locator('body')).not.toContainText('private-provider-details')
  await expect(page.getByLabel('Destination')).toBeEmpty()
  expect(await page.locator('body').getAttribute('data-session-calls')).toBeNull()
})

test('an expired custom token offers a new email after confirmation is attempted', async ({ page }) => {
  await mount(page, 'expired', '?token_hash=synthetic&type=email')
  await page.getByRole('button', { name: 'Confirm my email' }).click()
  await expect(page.getByRole('alert')).toContainText('expired')
  await expect(page.getByRole('link', { name: 'Get a new confirmation email' })).toBeVisible()
})

test('a stalled SDK callback times out with recovery actions', async ({ page }) => {
  await page.clock.install()
  await mount(page, 'timeout')
  await expect(page.getByRole('status').filter({ hasText: 'Checking your confirmation' })).toBeVisible()
  await page.clock.fastForward(8001)
  await expect(page.getByRole('alert')).toContainText('Connection problem')
  await expect(page.getByRole('link', { name: 'Back to sign in' })).toBeVisible()
})

test('the white-and-blue signup email displays a code and links to the first-party confirmation page', async ({ page }, info) => {
  const redirect = 'https://liveportfolio.site/auth/confirm?next=%2Fcreate%3Fbootcamp%3Dcohort-1'
  const html = fs.readFileSync(path.resolve('supabase/templates/confirm-signup.html'), 'utf8')
    .replaceAll('{{ .Token }}', '12345678')
    .replaceAll('{{ .TokenHash }}', 'synthetic-hash')
    .replaceAll('{{ .SiteURL }}', 'https://liveportfolio.site')
    .replaceAll('{{ .RedirectTo | urlquery }}', encodeURIComponent(redirect))
  await page.route('**/*', route => route.abort())
  await page.setContent(html)
  await expect(page.getByText('12345678', { exact: true })).toBeVisible()
  const link = page.getByRole('link', { name: 'Open confirmation page' })
  const url = new URL((await link.getAttribute('href'))!)
  expect(url.origin + url.pathname).toBe('https://liveportfolio.site/auth/confirm')
  expect(url.searchParams.get('redirect_to')).toBe(redirect)
  for (const width of [375, 640]) {
    await page.setViewportSize({ width, height: 900 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await page.screenshot({ path: info.outputPath(`signup-email-${width}.png`), fullPage: true })
  }
})
