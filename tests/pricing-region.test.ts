import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { NextRequest } from 'next/server'
import { GET } from '@/app/api/pricing-region/route'
import { regionFromCountry } from '@/lib/pricing-region'

const call = async (country?: string) => {
  const res = await GET(new NextRequest('https://liveportfolio.site/api/pricing-region', { headers: country ? { 'x-vercel-ip-country': country } : {} }))
  return { body: await res.json(), cache: res.headers.get('cache-control') }
}

describe('pricing region from the Vercel geo header', () => {
  it('Nigeria and unknown get Naira only; elsewhere gets the labelled estimate', async () => {
    expect((await call('NG')).body).toEqual({ region: 'NG', country: 'NG' })
    expect((await call('GB')).body).toEqual({ region: 'INTL', country: 'GB' })
    expect((await call()).body).toEqual({ region: 'NG', country: null })
    expect((await call('GH')).cache).toBe('private, no-store')
    expect(regionFromCountry(' ng ')).toBe('NG')
  })
  it('makes no IPinfo lookup, and the dollar figure stays labelled as an estimate', () => {
    expect(readFileSync(join(process.cwd(), 'app/api/pricing-region/route.ts'), 'utf8')).not.toMatch(/@\/lib\/ipinfo|getIpInfo|getSupabaseAdmin/)
    expect(readFileSync(join(process.cwd(), 'components/PriceTag.tsx'), 'utf8')).toMatch(/estimate/i)
  })
})
