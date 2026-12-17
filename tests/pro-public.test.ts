import { prerender } from 'react-dom/static'
import { beforeEach, expect, it, vi } from 'vitest'
import { proContent } from './fixtures/pro-content'

const state = vi.hoisted(() => ({ row: null as Record<string, unknown> | null }))
vi.mock('@/lib/supabase', () => ({ getSupabaseAdmin: () => ({ from: () => {
  const query = { select: () => query, eq: () => query, neq: () => query, single: async () => ({ data: state.row, error: null }) }
  return query
} }) }))
vi.mock('next/headers', () => ({ headers: async () => new Headers() }))
vi.mock('next/navigation', () => ({ notFound: () => { throw new Error('NOT_FOUND') } }))
vi.mock('@/lib/ipinfo', () => ({ getIpInfo: vi.fn() }))
vi.mock('@/hooks/useRegion', () => ({ useRegion: () => ({ region: 'NG', loading: false }) }))
// Outside Next, next/dynamic falls back to a loader that renders nothing on the server. In the App Router it renders the component during
// the server render (React.lazy under the hood), which is what this stand-in does.
vi.mock('next/dynamic', async () => {
  const { createElement, lazy } = await import('react')
  return { default: (load: () => Promise<{ default: React.ComponentType<object> } | React.ComponentType<object>>) => {
    const Lazy = lazy(async () => { const m = await load(); return { default: 'default' in m ? m.default : m } })
    return (props: object) => createElement(Lazy, props)
  } }
})

import PortfolioPage from '../app/portfolio/[slug]/page'

beforeEach(() => { state.row = null })
const render = async (plan: string, designs?: unknown) => {
  state.row = { plan, slug: 'synthetic', portfolios: { id: 'synthetic', template: 'developer', content: { ...proContent, pro_designs: designs } } }
  // prerender waits for the designs, which the page loads on demand (as a real server render does)
  const { prelude } = await prerender(await PortfolioPage({ params: Promise.resolve({ slug: 'synthetic' }) }))
  return new Response(prelude).text()
}
it('the public page honors explicit Pro opt-in', async () => {
  const html = await render('pro', { developer: 2 })
  expect(html).toContain('data-pro-template="developer"')
  expect(html).toContain('About evidence marker')
})
it('the public page shows the redesign by default, and the original only when the owner kept it', async () => {
  for (const marker of [undefined, { developer: 99 }, { finance: 2 }, { developer: 2 }]) expect(await render('pro', marker)).toContain('data-design-version="2"')
  expect(await render('pro', { developer: 1 })).not.toContain('data-design-version="2"')
})
it('a Basic account cannot activate a stored Pro redesign through public rendering', async () => {
  expect(await render('basic', { developer: 2 })).not.toContain('data-pro-template')
})
it('a missing/unpublished result still returns not-found', async () => {
  await expect(PortfolioPage({ params: Promise.resolve({ slug: 'missing' }) })).rejects.toThrow('NOT_FOUND')
})