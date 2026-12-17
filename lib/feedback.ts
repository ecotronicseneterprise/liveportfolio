// The three questions asked once a portfolio is live (P5 #19) and the owner's approval of a public sentence (P5 #23).
// Pure helpers only (safe in the browser): the card, the route and the tests share these rules. Link signing: lib/testimonial-links.ts.

export const DISAPPOINTED = ['very', 'somewhat', 'not'] as const
export const USE_CASES = ['job', 'clients', 'role', 'create', 'study', 'speaking', 'other'] as const
export type Disappointed = (typeof DISAPPOINTED)[number]
export type UseCase = (typeof USE_CASES)[number]

export const LIMITS = { byWhen: 40, quote: 280, name: 80, role: 80 } as const

export type FeedbackInput = {
  disappointed: Disappointed
  use_case: UseCase
  by_when: string | null
  quote: string | null
  consent: boolean
  display_name: string | null
  display_role: string | null
}

const clean = (v: unknown, max: number): string | null => {
  if (typeof v !== 'string') return null
  const s = v.replace(/\s+/g, ' ').trim()
  return s ? s.slice(0, max) : null
}

/** Checks a submitted answer. A public sentence needs consent and a name to show; without consent it is kept private (never shown). */
export function parseFeedback(body: unknown): { ok: true; value: FeedbackInput } | { ok: false; error: string } {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>
  if (!DISAPPOINTED.includes(b.disappointed as Disappointed)) return { ok: false, error: 'Please answer the first question.' }
  if (!USE_CASES.includes(b.use_case as UseCase)) return { ok: false, error: 'Please choose what you are using it for.' }
  const quote = clean(b.quote, LIMITS.quote)
  const consent = b.consent === true && !!quote
  const display_name = clean(b.display_name, LIMITS.name)
  if (consent && !display_name) return { ok: false, error: 'Add the name to show next to your words, or untick the box.' }
  return {
    ok: true,
    value: {
      disappointed: b.disappointed as Disappointed,
      use_case: b.use_case as UseCase,
      by_when: clean(b.by_when, LIMITS.byWhen),
      quote,
      consent,
      display_name,
      display_role: clean(b.display_role, LIMITS.role),
    },
  }
}

/** A changed sentence, name or role (or newly given consent) goes back to the owner for approval; other edits keep the decision. */
export function needsReview(prev: Partial<FeedbackInput> | null, next: FeedbackInput): boolean {
  if (!next.consent) return false
  if (!prev || !prev.consent) return true
  return prev.quote !== next.quote || prev.display_name !== next.display_name || prev.display_role !== next.display_role
}
