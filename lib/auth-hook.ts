// Helpers for the Supabase "before user created" hook (app/api/auth/before-user-created/route.ts). Server-side only.
import { createHmac, timingSafeEqual } from 'crypto'

export const REFUSED_MESSAGE = 'Please sign up with a permanent e-mail address. Temporary e-mail services are not accepted.'
const TOLERANCE_S = 5 * 60

/** Standard Webhooks verification. `secret` is the value Supabase shows, with or without the "v1," and "whsec_" prefixes. */
export function verifySignature(secret: string, id: string, timestamp: string, body: string, signatureHeader: string, nowS = Math.floor(Date.now() / 1000)): boolean {
  const ts = Number(timestamp)
  if (!id || !Number.isFinite(ts) || Math.abs(nowS - ts) > TOLERANCE_S) return false
  const key = Buffer.from(secret.replace(/^v1,/, '').replace(/^whsec_/, ''), 'base64')
  if (!key.length) return false
  const expected = createHmac('sha256', key).update(`${id}.${timestamp}.${body}`).digest()
  for (const part of signatureHeader.split(' ')) {
    const [version, sig] = part.split(',')
    if (version !== 'v1' || !sig) continue
    const given = Buffer.from(sig, 'base64')
    if (given.length === expected.length && timingSafeEqual(given, expected)) return true
  }
  return false
}
