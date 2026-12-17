import { describe, it, expect, vi } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

vi.mock('@/components/landing/landing.css', () => ({}))
vi.mock('@/components/blocks/blocks.css', () => ({}))

import HeroSpecimen from '@/components/landing/HeroSpecimen'
import Studio from '@/components/blocks/looks/Studio'

// SEO audit, December 2026: the home page had 4 H1s because the sample portfolio under the hero rendered each look's name as an H1.
describe('one H1 per page', () => {
  it('the landing sample shows the name but adds no H1', () => {
    const html = renderToStaticMarkup(createElement(HeroSpecimen))
    expect(html).not.toMatch(/<h1[\s>]/)
    expect(html).toMatch(/<p class="name"/)
  })
  it('a real portfolio still uses the name as its H1', () => {
    const html = renderToStaticMarkup(createElement(Studio, { content: { name: 'Ada Obi', role: 'Designer' }, layout: { v: 1, arrangement: 'proof' }, page: true }))
    expect(html.match(/<h1[\s>]/g)?.length).toBe(1)
  })
})
