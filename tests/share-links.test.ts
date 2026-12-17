// P5 #20: one set of share links, worded for any use, each click recorded as share_click.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import ShareLinks from '../components/ShareLinks'
import { SHARE_TEXT, shareLinks } from '../lib/share'

const url = 'https://ada.liveportfolio.site'

describe('share links', () => {
  it('LinkedIn, WhatsApp, X and e-mail, each carrying the portfolio link', () => {
    const links = shareLinks(url)
    expect(links.map((l) => l.channel)).toEqual(['linkedin', 'whatsapp', 'x', 'email'])
    for (const l of links) expect(decodeURIComponent(l.href)).toContain(url)
  })

  it('is worded for any use: no job-hunting line and no "built with" plug', () => {
    const all = shareLinks(url).map((l) => decodeURIComponent(l.href)).join(' ') + SHARE_TEXT
    expect(all).not.toMatch(/professional portfolio|recruiter|hire|job|built with|@liveportfolio/i)
  })

  it('renders one link per channel; e-mail opens in place, the rest in a new tab', () => {
    const html = renderToStaticMarkup(createElement(ShareLinks, { url, surface: 'dashboard', className: 'x' }))
    expect(html.match(/<a /g)).toHaveLength(4)
    expect(html.match(/target="_blank"/g)).toHaveLength(3)
  })

  it('every share block in the app uses the shared component', () => {
    for (const f of ['app/dashboard/page.tsx', 'app/preview/[portfolioId]/page.tsx', 'components/dashboard/ProOverview.tsx']) {
      const src = readFileSync(join(__dirname, '..', f), 'utf8')
      expect(src).toContain('<ShareLinks')
      expect(src).not.toMatch(/wa\.me|sharing\/share-offsite|twitter\.com\/intent/)
    }
    expect(readFileSync(join(__dirname, '../components/ShareLinks.tsx'), 'utf8')).toContain("track('share_click'")
  })
})
