// The Supabase "before user created" hook: refuses throwaway e-mail domains, allows everyone else, and only trusts signed requests.
import { createHmac } from 'crypto'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { POST } from '../app/api/auth/before-user-created/route'
import { REFUSED_MESSAGE, verifySignature } from '../lib/auth-hook'

const KEY = Buffer.from('0123456789abcdef0123456789abcdef')
const SECRET = `v1,whsec_${KEY.toString('base64')}`

function signed(email: string, opts: { secret?: Buffer; ts?: number } = {}) {
  const body = JSON.stringify({ metadata: { name: 'before-user-created' }, user: { email } })
  const id = 'msg_1'
  const ts = String(opts.ts ?? Math.floor(Date.now() / 1000))
  const sig = createHmac('sha256', opts.secret ?? KEY).update(`${id}.${ts}.${body}`).digest('base64')
  return new NextRequest('https://liveportfolio.site/api/auth/before-user-created', {
    method: 'POST', body, headers: { 'webhook-id': id, 'webhook-timestamp': ts, 'webhook-signature': `v1,${sig}` },
  })
}

afterEach(() => vi.unstubAllEnvs())

describe('before-user-created hook', () => {
  it('allows a normal address with 200 {}', async () => {
    vi.stubEnv('SUPABASE_BEFORE_USER_CREATED_SECRET', SECRET)
    const res = await POST(signed('ada@gmail.com'))
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({})
    expect(res.headers.get('content-type')).toMatch(/application\/json/)
  })
  it('refuses a disposable address with a 400 error object Supabase shows to the person', async () => {
    vi.stubEnv('SUPABASE_BEFORE_USER_CREATED_SECRET', SECRET)
    const res = await POST(signed('x@Mailinator.com'))
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: { http_code: 400, message: REFUSED_MESSAGE } })
  })
  it('refuses unsigned, wrongly signed and stale requests', async () => {
    vi.stubEnv('SUPABASE_BEFORE_USER_CREATED_SECRET', SECRET)
    expect((await POST(signed('ada@gmail.com', { secret: Buffer.from('wrong-key-wrong-key') }))).status).toBe(401)
    expect((await POST(signed('ada@gmail.com', { ts: Math.floor(Date.now() / 1000) - 3600 }))).status).toBe(401)
    const bare = new NextRequest('https://liveportfolio.site/api/auth/before-user-created', { method: 'POST', body: '{}' })
    expect((await POST(bare)).status).toBe(401)
  })
  it('never locks people out when the secret is not configured', async () => {
    vi.stubEnv('SUPABASE_BEFORE_USER_CREATED_SECRET', '')
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const res = await POST(signed('x@mailinator.com'))
    expect(res.status).toBe(200)
    expect(warn).toHaveBeenCalled()
    warn.mockRestore()
  })
  it('the sign-up form shows the same words when Supabase relays the refusal', async () => {
    const { classifyAuthError } = await import('../lib/onboarding/auth-actions')
    const { t } = await import('../lib/onboarding/t')
    expect(classifyAuthError({ message: REFUSED_MESSAGE, status: 400 }).code).toBe('disposable_email')
    expect(t('errors.disposable_email')).toBe(REFUSED_MESSAGE)
  })
  it('accepts the secret with or without the v1,whsec_ prefix and any of several signatures', () => {
    const body = '{}'; const ts = String(Math.floor(Date.now() / 1000))
    const sig = createHmac('sha256', KEY).update(`msg.${ts}.${body}`).digest('base64')
    expect(verifySignature(KEY.toString('base64'), 'msg', ts, body, `v1,${sig}`)).toBe(true)
    expect(verifySignature(SECRET, 'msg', ts, body, `v1,bad v1,${sig}`)).toBe(true)
    expect(verifySignature(SECRET, 'msg', ts, body, `v2,${sig}`)).toBe(false)
  })
})
