import { describe, it, expect, vi } from 'vitest'

const sent: { to: string; subject: string; html: string }[] = []
vi.mock('@/lib/email', () => ({ sendEmail: vi.fn(async (m: { to: string; subject: string; html: string }) => { sent.push(m) }) }))

import { sendRenewalReminder } from '@/lib/email-drip'

// Every plan is a one-time payment for 12 months and the site promises "No automatic renewal". The 30-day e-mail must say the same.
describe('30-day plan reminder e-mail', () => {
  it('says the plan ends and does not renew, never that it renews automatically', async () => {
    for (const plan of ['basic', 'pro'] as const) {
      sent.length = 0
      await sendRenewalReminder('a@example.com', plan, '2027-12-01T00:00:00Z')
      const [m] = sent
      expect(m.subject).toMatch(/ends in 30 days/)
      expect(m.html).toMatch(/does <strong>not<\/strong> renew automatically/)
      expect(`${m.subject} ${m.html.replace(/does <strong>not<\/strong> renew automatically/g, '')}`).not.toMatch(/renews? automatically|auto-?renew|will be charged|cancel anytime/i)
      expect(m.html).toContain('1 December 2027')
    }
  })
})
