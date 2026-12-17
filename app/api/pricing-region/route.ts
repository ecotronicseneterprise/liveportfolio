import { NextRequest, NextResponse } from 'next/server'
import { regionFromCountry } from '@/lib/pricing-region'

// Which price label to show: Naira only (Nigeria) or Naira plus a dollar ESTIMATE (elsewhere; components/PriceTag.tsx labels it).
// What is charged is always Naira. The country comes from Vercel's own geo header, so there is no IPinfo lookup, no database write
// and no quota on every visit. Without the header (local runs) it falls back to Nigeria, the same default as before.
export async function GET(req: NextRequest): Promise<NextResponse> {
  const country = req.headers.get('x-vercel-ip-country')
  return NextResponse.json(
    { region: regionFromCountry(country), country: country || null },
    { headers: { 'Cache-Control': 'private, no-store' } },
  )
}
