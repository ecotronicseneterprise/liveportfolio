// Regression checks for the shipped JSON-LD escape and edit pipeline, plus an unsafe historical control.
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { safeJsonLd } from '../../lib/json-ld'
import { applyOps } from '../../lib/portfolio/ops'

const personSchema = (c: Record<string, string>) => ({
  '@context': 'https://schema.org', '@type': 'Person', name: c.name, jobTitle: c.role, description: c.headline,
  email: c.email, address: { '@type': 'PostalAddress', addressLocality: c.location },
})
const renderUnsafe = (c: Record<string, string>) =>
  renderToString(React.createElement('script', { type: 'application/ld+json', dangerouslySetInnerHTML: { __html: JSON.stringify(personSchema(c)) } }))

const renderFixed = (c: Record<string, string>) =>
  renderToString(React.createElement('script', { type: 'application/ld+json', dangerouslySetInnerHTML: { __html: safeJsonLd(personSchema(c)) } }))

const PAYLOAD = '</script><script>alert(document.domain)</script>'
const hostile = { name: PAYLOAD, role: 'x', headline: 'x', email: 'a@b.co', location: 'x' }

describe('JSON-LD in app/portfolio/[slug]/page.tsx', () => {
  it('historical control: unescaped JSON can break out of a script element', () => {
    const html = renderUnsafe(hostile)
    const scripts = html.match(/<script/g)?.length ?? 0
    expect(scripts).toBe(2) // an attacker-controlled second <script> element exists
    expect(html).toContain('<script>alert(document.domain)</script>')
  })

  it('the shipped escape protects every user-controlled field', () => {
    for (const k of ['name', 'role', 'headline', 'location', 'email']) {
      const html = renderFixed({ ...hostile, name: 'ok', role: 'ok', headline: 'ok', email: 'a@b.co', location: 'ok', [k]: PAYLOAD })
      expect((html.match(/<script/g) ?? []).length, k).toBe(1)
      expect(html).not.toContain(PAYLOAD)
    }
  })

  it('the shipped escape keeps a single script element and round-trips the data', () => {
    const html = renderFixed(hostile)
    expect((html.match(/<script/g) ?? []).length).toBe(1)
    expect(html).not.toContain('</script><script>')
    const json = html.replace(/^<script[^>]*>/, '').replace(/<\/script>$/, '')
    expect(JSON.parse(json).name).toBe(PAYLOAD) // JSON.parse understands the escapes: data unchanged
  })
})

describe('where hostile content can come from', () => {
  it('dashboard content edits preserve text and drop unknown keys; JSON-LD escapes on output', () => {
    const { state } = applyOps({ content: {}, template: 'minimal' }, [
      { op: 'replace_content', content: { ...hostile, plan: 'pro', published_at: '2026-01-01' } },
    ])
    expect(state.content).toEqual(hostile)
    const html = renderFixed(hostile)
    expect(html).not.toContain(PAYLOAD)
    expect((html.match(/<script/g) ?? []).length).toBe(1)
  })

  it('/api/generate strips tags from INPUT but AI output (headline, about, seo_*) is stored as returned', async () => {
    const fs = await import('node:fs')
    const src = fs.readFileSync(new URL('../../app/api/generate/route.ts', import.meta.url), 'utf8')
    expect(src).toContain("text.replace(/<[^>]*>/g, '')")
  })
})

describe('raw React href behavior (not the app URL validation policy)', () => {
  it('React 19 neutralises javascript: hrefs at render time (defence in depth, not validation)', () => {
    const html = renderToString(React.createElement('a', { href: 'javascript:alert(document.domain)' }, 'x'))
    expect(html).not.toContain('href="javascript:alert')
    expect(html).toContain('React has blocked a javascript: URL')
  })

  it('but other schemes pass through unchanged (data:, vbscript:, mailto:, custom) — only http(s) should be allowed', () => {
    for (const u of ['data:text/html;base64,PHNjcmlwdD4=', 'vbscript:msgbox(1)', 'file:///etc/passwd', 'intent://x#Intent;scheme=http;end']) {
      expect(renderToString(React.createElement('a', { href: u }, 'x')), u).toContain(`href="${u.replace(/&/g, '&amp;')}"`)
    }
  })
})
