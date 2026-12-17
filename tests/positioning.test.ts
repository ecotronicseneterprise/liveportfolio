// The positioning lives in one file (lib/copy/positioning.ts). These tests keep it short enough for search results and make sure
// the surfaces that state it read it from there instead of typing their own version.
import { describe, expect, it } from 'vitest'
import * as P from '../lib/copy/positioning'
import { shareLinks } from '../lib/share'

describe('positioning source of truth', () => {
  it('fits search results and social previews', () => {
    expect(P.META_DESCRIPTION.length).toBeLessThanOrEqual(155)
    expect(P.META_TITLE.length).toBeLessThanOrEqual(60)
  })
  it('says the differentiator: created for you from what you already have', () => {
    expect(P.VALUE).toMatch(/created for you from your CV or a few answers/)
    expect(P.META_DESCRIPTION).toMatch(/your CV or a few answers/)
    expect(P.LONG_DESCRIPTION).toMatch(/without having to explain everything from scratch/)
  })
  it('job hunting is one use among four, not the identity', () => {
    expect(P.USE_CASES).toHaveLength(4)
    expect(P.USE_CASES.map((u) => u.id)).toEqual(['job', 'clients', 'role', 'create'])
    for (const phrase of P.BANNED_PHRASES) {
      for (const s of [P.TAGLINE, P.VALUE, P.LONG_DESCRIPTION, P.META_DESCRIPTION, P.AUDIENCE]) expect(s.toLowerCase()).not.toContain(phrase)
    }
  })
  it('the share line echoes the headline', () => {
    expect(P.SHARE_LINE).toBe("Here's what I do, in one link:")
    expect(decodeURIComponent(shareLinks('https://x.site').find((l) => l.channel === 'whatsapp')!.href)).toContain(P.SHARE_LINE)
  })
})
