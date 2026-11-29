'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { classifyAuthError, confirmWithTokenHash } from '@/lib/onboarding/auth-actions'
import { confirmationNext } from '@/lib/onboarding/safe-next'
import { getAuth } from '@/lib/onboarding/use-flow'
import { getSupabaseClient } from '@/lib/supabase'
import { t } from '@/lib/onboarding/t'
import FlowShell from './ui/FlowShell'
import { AlertIcon } from './ui/icons'

/**
 * /auth/confirm — the e-mail link target. It shows a button and only verifies on click, so a mail scanner or link
 * prefetcher cannot spend the single-use token. verifyOtp runs in the browser, which stores the session in
 * localStorage (this app's session model). Works for sign-up, e-mail change and password recovery links.
 * Not behind the onboarding flag: Supabase e-mail links must keep working.
 */
export default function ConfirmEmail() {
  const router = useRouter()
  const [params, setParams] = useState<{ tokenHash: string; type: string; next: string } | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''))
    const type = q.get('type') || hash.get('type') || ''
    const next = confirmationNext(q, type, window.location.origin)
    const tokenHash = q.get('token_hash') || ''
    setParams({ tokenHash, type, next })
    if (q.has('error') || q.has('error_description') || hash.has('error') || hash.has('error_description')) {
      setError(t('confirm.failed')); setChecking(false)
      return
    }
    // A custom template's single-use token must only be consumed after a deliberate click.
    if (tokenHash) { setChecking(false); return }

    // Supabase's default ConfirmationURL already verifies the email and redirects with session tokens in the fragment.
    // Initializing the client and waiting for getSession lets the SDK consume that callback without logging its tokens.
    let active = true
    const fail = (message: string) => {
      if (!active) return
      active = false
      setError(message); setChecking(false)
    }
    const timer = setTimeout(() => fail(t('errors.network')), 8000)
    void (async () => {
      try {
        const { data, error } = await getSupabaseClient().auth.getSession()
        if (!active) return
        if (error) return fail(t(classifyAuthError(error).code === 'network' ? 'errors.network' : 'confirm.failed'))
        if (!data.session?.user.email_confirmed_at) return fail(t('confirm.missing'))
        active = false
        router.replace(next)
      } catch {
        fail(t('errors.network'))
      } finally {
        clearTimeout(timer)
      }
    })()
    return () => { active = false; clearTimeout(timer) }
  }, [router])

  const confirm = async () => {
    if (!params) return
    setBusy(true); setError('')
    const r = await confirmWithTokenHash(getAuth(), { tokenHash: params.tokenHash, type: params.type })
    setBusy(false)
    if (r.ok) router.replace(params.next)
    else setError(t(r.code === 'network' ? 'errors.network' : 'confirm.failed'))
  }

  return (
    <FlowShell>
      <div className="lp-stack">
        <h1 className="lp-title">{t('confirm.title')}</h1>
        <p className="lp-lede">{t('confirm.body')}</p>
        {checking && <p role="status" className="lp-lede">{t('confirm.finishing')}</p>}
        {error && <p role="alert" className="lp-msg lp-msg--error"><AlertIcon />{error}</p>}
      </div>
      {!checking && !error && params?.tokenHash && <div className="lp-actions">
        <button className="lp-btn lp-btn--primary lp-btn--block" disabled={busy} aria-busy={busy} onClick={confirm}>{t('confirm.button')}</button>
      </div>}
      {error && <div className="lp-actions">
        <a className="lp-btn lp-btn--primary lp-btn--block" href="/create/verify">{t('confirm.resend')}</a>
      </div>}
      <a className="lp-link" style={{ marginTop: 'var(--lp-s3)' }} href="/create/account?mode=signin">{t('confirm.back')}</a>
    </FlowShell>
  )
}
