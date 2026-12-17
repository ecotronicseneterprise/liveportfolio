'use client'
// P5 #19: three questions, asked once a portfolio is live. Shown until answered; "Not now" hides it on this device for 7 days.
// The public sentence is optional and is only shown after consent AND the owner's approval (P5 #23). Nothing here blocks the dashboard.
import { useEffect, useState } from 'react'
import { t } from '@/lib/onboarding/t'
import { DISAPPOINTED, LIMITS, USE_CASES, type Disappointed, type UseCase } from '@/lib/feedback'

const SNOOZE_KEY = 'lp_feedback_snooze'
const SNOOZE_MS = 7 * 24 * 60 * 60 * 1000

const box = 'w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-900 focus:border-[#0A66C2] focus:outline-none'
const choice = (on: boolean) => `min-h-[44px] rounded-full border px-4 text-sm transition-colors ${on ? 'border-[#0A66C2] bg-[#E8F0F9] text-[#0A66C2] font-semibold' : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'}`

export function FeedbackForm({ name, role, onSubmit }: {
  name?: string; role?: string
  onSubmit: (body: Record<string, unknown>) => Promise<string | null>
}) {
  const [disappointed, setDisappointed] = useState<Disappointed | null>(null)
  const [useCase, setUseCase] = useState<UseCase | null>(null)
  const [byWhen, setByWhen] = useState('')
  const [quote, setQuote] = useState('')
  const [consent, setConsent] = useState(false)
  const [showName, setShowName] = useState(name ?? '')
  const [showRole, setShowRole] = useState(role ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState<string | null>(null)

  if (done) return <p className="text-sm text-gray-800" role="status">{done}</p>

  const send = async () => {
    setBusy(true); setError('')
    const err = await onSubmit({ disappointed, use_case: useCase, by_when: byWhen, quote, consent, display_name: showName, display_role: showRole })
    setBusy(false)
    if (err) setError(err)
    else setDone(consent && quote.trim() ? t('feedback.thanksQuote') : t('feedback.thanks'))
  }

  return (
    <div className="flex flex-col gap-5">
      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-gray-900">1. {t('feedback.q1')}</legend>
        <div className="flex flex-wrap gap-2">
          {DISAPPOINTED.map((d) => (
            <button key={d} type="button" aria-pressed={disappointed === d} className={choice(disappointed === d)} onClick={() => setDisappointed(d)}>{t(`feedback.${d}`)}</button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-gray-900">2. {t('feedback.q2')}</legend>
        <div className="flex flex-wrap gap-2">
          {USE_CASES.map((u) => (
            <button key={u} type="button" aria-pressed={useCase === u} className={choice(useCase === u)} onClick={() => setUseCase(u)}>{t(`feedback.use.${u}`)}</button>
          ))}
        </div>
        <label className="mt-3 block max-w-xs text-sm text-gray-700">
          {t('feedback.byWhen')}
          <input className={`${box} mt-1`} maxLength={LIMITS.byWhen} placeholder={t('feedback.byWhenHint')} value={byWhen} onChange={(e) => setByWhen(e.target.value)} />
        </label>
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-gray-900">3. {t('feedback.q3')}</legend>
        <textarea className={`${box} min-h-[80px]`} maxLength={LIMITS.quote} value={quote} onChange={(e) => setQuote(e.target.value)} aria-label={t('feedback.q3')} />
        {quote.trim() && (
          <div className="mt-3 flex flex-col gap-3">
            <label className="flex min-h-[44px] items-start gap-3 text-sm text-gray-800">
              <input type="checkbox" className="mt-1 h-4 w-4" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
              <span>{t('feedback.consent')}</span>
            </label>
            {consent && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="text-sm text-gray-700">{t('feedback.name')}
                  <input className={`${box} mt-1`} maxLength={LIMITS.name} value={showName} onChange={(e) => setShowName(e.target.value)} />
                </label>
                <label className="text-sm text-gray-700">{t('feedback.role')}
                  <input className={`${box} mt-1`} maxLength={LIMITS.role} value={showRole} onChange={(e) => setShowRole(e.target.value)} />
                </label>
                <p className="text-xs text-gray-600 sm:col-span-2">{t('feedback.giftNote')}</p>
              </div>
            )}
          </div>
        )}
      </fieldset>

      {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
      <div>
        <button type="button" disabled={busy || !disappointed || !useCase} onClick={send}
          className="min-h-[44px] rounded-full bg-[#0A66C2] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#084D9A] disabled:opacity-50">
          {busy ? t('feedback.sending') : t('feedback.submit')}
        </button>
      </div>
    </div>
  )
}

export default function FeedbackCard({ token, name, role }: { token: string; name?: string; role?: string }) {
  const [ask, setAsk] = useState(false)

  useEffect(() => {
    try { if (Date.now() - Number(localStorage.getItem(SNOOZE_KEY) || 0) < SNOOZE_MS) return } catch { /* private mode */ }
    let live = true
    fetch('/api/feedback', { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (live && d?.available && !d.response) setAsk(true) })
      .catch(() => {})
    return () => { live = false }
  }, [token])

  if (!ask) return null

  const submit = async (body: Record<string, unknown>) => {
    try {
      const r = await fetch('/api/feedback', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(body) })
      if (r.ok) return null
      const d = await r.json().catch(() => ({}))
      return (d as { error?: string }).error || 'Could not save. Please try again.'
    } catch {
      return 'Could not save. Please try again.'
    }
  }

  return (
    <section aria-labelledby="feedback-h" className="mb-6 w-full rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h2 id="feedback-h" className="text-lg font-bold text-gray-900">{t('feedback.title')}</h2>
          <p className="text-sm text-gray-600">{t('feedback.lede')}</p>
        </div>
        <button type="button" className="min-h-[44px] flex-shrink-0 text-sm text-gray-600 underline underline-offset-2 hover:text-gray-900"
          onClick={() => { try { localStorage.setItem(SNOOZE_KEY, String(Date.now())) } catch { /* ignore */ } setAsk(false) }}>
          {t('feedback.later')}
        </button>
      </div>
      <FeedbackForm name={name} role={role} onSubmit={submit} />
    </section>
  )
}
