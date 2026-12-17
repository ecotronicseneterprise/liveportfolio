// Server only: the signed approve / reject links for a testimonial in the daily e-mail (P5 #23).
import { createHmac, timingSafeEqual } from 'node:crypto'

export type Decision = 'approve' | 'reject'

const sign = (secret: string, id: string, action: Decision) => createHmac('sha256', secret).update(`testimonial:${id}:${action}`).digest('base64url')

/** The approve / reject links in the daily e-mail. Signed with CRON_SECRET so only that e-mail can produce them. */
export function decisionUrl(base: string, secret: string, id: string, action: Decision): string {
  return `${base}/api/admin/testimonial?id=${encodeURIComponent(id)}&action=${action}&sig=${sign(secret, id, action)}`
}

export function verifyDecision(secret: string | undefined, id: string, action: string, sig: string): action is Decision {
  if (!secret || !id || (action !== 'approve' && action !== 'reject') || !sig) return false
  const want = Buffer.from(sign(secret, id, action))
  const got = Buffer.from(sig)
  return want.length === got.length && timingSafeEqual(want, got)
}
