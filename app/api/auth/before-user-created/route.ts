// Supabase Auth "Before User Created" hook (HTTP). Supabase calls this before it creates any account (e-mail code, Google, any provider);
// we refuse sign-ups from throwaway e-mail domains (lib/disposable-email.ts, the same list the metrics use) and allow everything else.
//
// Turning it on (owner, in this order):
//   1. Supabase dashboard > Authentication > Hooks > "Before User Created" > HTTP, URL https://liveportfolio.site/api/auth/before-user-created,
//      and generate a secret. Do NOT enable it yet.
//   2. Put that secret (it looks like v1,whsec_...) in Vercel as SUPABASE_BEFORE_USER_CREATED_SECRET (Sensitive), and deploy.
//   3. Enable the hook in Supabase.
// Without the secret set, the route allows every sign-up and logs a warning: a misconfiguration must never lock real people out.
//
// Contract (Supabase docs): allow = 200 with {}; refuse = a 4xx with { error: { http_code, message } }, always application/json. Requests
// are signed with Standard Webhooks (HMAC-SHA256 over "id.timestamp.body"); a bad or stale signature is refused.
import { NextRequest, NextResponse } from 'next/server'
import { isDisposableEmail } from '@/lib/disposable-email'
import { REFUSED_MESSAGE, verifySignature } from '@/lib/auth-hook'

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { 'Content-Type': 'application/json' } })

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const body = await req.text()
  const secret = process.env.SUPABASE_BEFORE_USER_CREATED_SECRET || ''
  if (!secret) {
    console.warn('[auth-hook] SUPABASE_BEFORE_USER_CREATED_SECRET is not set: allowing the sign-up unchecked')
    return json({})
  }
  const ok = verifySignature(secret, req.headers.get('webhook-id') || '', req.headers.get('webhook-timestamp') || '', body, req.headers.get('webhook-signature') || '')
  if (!ok) {
    console.warn('[auth-hook] refused: bad or stale signature')
    return json({ error: { http_code: 401, message: 'Invalid hook signature' } }, 401)
  }

  let email = ''
  try {
    const payload = JSON.parse(body) as { user?: { email?: unknown } }
    email = typeof payload.user?.email === 'string' ? payload.user.email : ''
  } catch {
    return json({ error: { http_code: 400, message: 'Invalid request' } }, 400)
  }

  if (isDisposableEmail(email)) {
    console.warn('[auth-hook] refused sign-up from a disposable domain') // never log the address
    return json({ error: { http_code: 400, message: REFUSED_MESSAGE } }, 400)
  }
  return json({})
}
