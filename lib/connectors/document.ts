import { ConnectorResult, ImportError, LIMITS, Provenance, SourceName } from './types'
import { structure } from './structure'
import { httpUrl, isGithubLogin, isLinkedinProfileUrl } from './safe-url'
import { join } from 'node:path'

export type DocKind = 'pdf' | 'docx'

/** Identify the file by content, never by the client-supplied MIME type or extension. */
export function detectKind(buf: Buffer): DocKind | null {
  if (buf.length >= 5 && buf.subarray(0, 5).toString('latin1') === '%PDF-') return 'pdf'
  // DOCX is a ZIP (PK\x03\x04) whose central directory names word/document.xml in clear text.
  if (
    buf.length >= 4 &&
    buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04 &&
    buf.includes('word/document.xml')
  ) {
    return 'docx'
  }
  return null
}

export function cleanText(raw: string): string {
  return raw
    .replace(/\r\n?/g, '\n')
    .replace(/[^\S\n]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

const URL_TAIL = /((?:https?:\/\/|www\.|(?:[a-z]{2,3}\.)?linkedin\.com\/|github\.com\/|gitlab\.com\/|[a-z0-9-]+\.(?:com|org|dev|me|app|site|xyz|ng|tech)\/)[^\s]*[-/_%])$/i
const URL_FRAGMENT = /^([A-Za-z0-9][A-Za-z0-9._~%/-]*)(.*)$/

// Repair explicit URL break points, not arbitrary line breaks or hyphenated prose.
export function dewrapUrls(text: string): string {
  const lines = text.split('\n')
  const out: string[] = []
  for (let i = 0; i < lines.length; i++) {
    let cur = lines[i]
    while (i + 1 < lines.length) {
      const tail = URL_TAIL.exec(cur.trimEnd())?.[1]
      if (!tail) break
      // A complete profile's trailing slash is not a continuation marker.
      if (tail.endsWith('/') && !/^(?:https?:\/\/)?(?:www\.)?github\.com\/$|^(?:https?:\/\/)?(?:[a-z]{2,3}\.)?linkedin\.com\/in\/$/i.test(tail)) break
      const m = URL_FRAGMENT.exec(lines[i + 1].trimStart())
      if (!m || m[2].startsWith(':')) break
      const frag = m[1]
      const rest = m[2]
      cur = cur.trimEnd() + frag
      if (rest.trim()) {
        lines[i + 1] = rest.trimStart()
        break
      }
      i++
    }
    out.push(cur)
  }
  return out.join('\n')
}

function embeddedLink(raw: unknown): string | null {
  const http = httpUrl(raw, 2000)
  if (http) return http
  if (typeof raw !== 'string' || !/^mailto:/i.test(raw)) return null
  try {
    const address = decodeURIComponent(new URL(raw).pathname)
    return /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(address) ? address : null
  } catch {
    return null // Invalid URI escapes are not a usable contact address.
  }
}

interface WordNode {
  type: string
  value?: string
  href?: string
  children?: WordNode[]
}

function wordText(node: WordNode): string {
  if (node.type === 'text') return node.value ?? ''
  if (node.type === 'tab') return '\t'
  if (node.type === 'break') return '\n'
  const text = (node.children ?? []).map(wordText).join('')
  const link = node.type === 'hyperlink' ? embeddedLink(node.href) : null
  return text + (link && !text.includes(link) ? ` (${link})` : '') + (node.type === 'paragraph' ? '\n\n' : '')
}

export async function extractText(buf: Buffer, kind: DocKind): Promise<string> {
  if (kind === 'pdf') {
    const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
    // These assets are traced into the function. Webpack rewrites require.resolve to a numeric module ID.
    const pdfRoot = join(process.cwd(), 'node_modules', 'pdfjs-dist')
    const task = pdfjs.getDocument({
      data: new Uint8Array(buf), useSystemFonts: false, stopAtErrors: true,
      // PDF.js requires a trailing forward slash, including for local Windows paths.
      standardFontDataUrl: join(pdfRoot, 'standard_fonts') + '/',
      cMapUrl: join(pdfRoot, 'cmaps') + '/', cMapPacked: true,
    })
    try {
      const doc = await task.promise
      if (doc.numPages > LIMITS.maxPages) {
        throw new ImportError('too_many_pages', `CVs longer than ${LIMITS.maxPages} pages aren't supported.`)
      }
      const pages: string[] = []
      for (let p = 1; p <= doc.numPages; p++) {
        const page = await doc.getPage(p)
        const content = await page.getTextContent()
        const items = content.items.filter((item) => 'str' in item)
        let text = items.map((item) => item.str + (item.hasEOL ? '\n' : '')).join('')
        const links = new Set<string>()
        for (const annotation of await page.getAnnotations()) {
          if (annotation.subtype !== 'Link') continue
          const link = embeddedLink(annotation.url)
          if (!link || links.has(link) || text.includes(link)) continue
          links.add(link)
          const rect: unknown = annotation.rect
          const label = Array.isArray(rect) && rect.length === 4 && rect.every((v) => typeof v === 'number')
            ? items.filter((item) => {
              const x = item.transform[4], y = item.transform[5]
              return x < rect[2] && x + item.width > rect[0] && y <= rect[3] && y + item.height >= rect[1]
            }).map((item) => item.str).join(' ').trim()
            : ''
          text += `\n${label ? `${label}: ` : ''}${link}`
        }
        pages.push(text)
        page.cleanup()
      }
      return cleanText(pages.join('\n\n'))
    } finally {
      await task.destroy()
    }
  }
  const mammoth = await import('mammoth')
  let text = ''
  const result = await mammoth.convertToHtml({ buffer: buf }, {
    externalFileAccess: false,
    includeEmbeddedStyleMap: false,
    convertImage: mammoth.images.imgElement(async () => ({ src: '' })),
    transformDocument: (node: WordNode) => { text = wordText(node); return node },
  })
  if (result.messages.some((message) => message.type === 'error')) {
    throw new ImportError('parse_failed', 'We could not read that Word document. Try exporting it as a PDF.')
  }
  return cleanText(text)
}

function checkText(text: string, fromFile: boolean): string {
  if (text.length < LIMITS.minTextChars) {
    throw new ImportError(
      'no_text',
      fromFile
        ? "We couldn't find readable text in that file. Scanned or image-only CVs aren't supported yet."
        : 'That text is too short to extract anything from.'
    )
  }
  if (text.length > LIMITS.maxTextChars) {
    throw new ImportError(
      'too_long',
      `That's longer than ${LIMITS.maxTextChars.toLocaleString()} characters. Shorten it or upload only the key pages.`
    )
  }
  return text
}

const PROFILE_URL = /(?<![\w@/.:+-])(?:https?:\/\/|(?:[a-z0-9-]+\.)*(?:github\.com|linkedin\.com)\/)[^\s<>"'|]+/gi
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/

/** Deterministic pass: fields that never need a model. */
function deterministic(text: string) {
  let github_url: string | null = null
  let linkedin_url: string | null = null
  for (const match of text.matchAll(PROFILE_URL)) {
    const raw = match[0].replace(/[.,;:!?\])}]+$/, '')
    let url: URL
    try {
      url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`)
    } catch {
      continue // Malformed candidates are not profile links.
    }
    if (url.username || url.password || url.port) continue
    const githubPath = /^\/([^/]+)\/?$/.exec(url.pathname)
    if (!github_url && (url.hostname === 'github.com' || url.hostname === 'www.github.com') && githubPath && isGithubLogin(githubPath[1])) {
      github_url = raw
    }
    if (!linkedin_url && isLinkedinProfileUrl(url.href) && /^\/in\/[^/]+\/?$/i.test(url.pathname)) {
      linkedin_url = raw
    }
  }
  return {
    email: text.match(EMAIL)?.[0] ?? null,
    github_url,
    linkedin_url,
  }
}

export interface ImportOptions {
  /** Names already known (e.g. typed into the form) — exact-match redacted before the AI call. */
  names?: string[]
}

async function run(text: string, source: SourceName, opts: ImportOptions): Promise<ConnectorResult> {
  text = dewrapUrls(text)
  const det = deterministic(text)
  const { profile: ai, warnings } = await structure(text, { names: opts.names })

  // Contact fields come from local detection ONLY — never from model output.
  const profile = {
    ...ai,
    email: det.email ?? undefined,
    github_url: det.github_url ?? undefined,
    linkedin_url: det.linkedin_url ?? undefined,
  }

  const provenance: Provenance[] = (Object.keys(profile) as Array<keyof typeof profile>)
    .filter((k) => {
      const v = profile[k]
      return Array.isArray(v) ? v.length > 0 : !!v
    })
    .map((field) => ({ field, source }))

  return { source, profile, provenance, warnings }
}

/** CV file (PDF/DOCX) → ConnectorResult. Throws ImportError with a user-safe message. */
export async function importDocument(file: { buffer: Buffer }, opts: ImportOptions = {}): Promise<ConnectorResult> {
  if (file.buffer.length > LIMITS.maxFileBytes) {
    throw new ImportError('file_too_large', 'That file is larger than 5MB.')
  }
  const kind = detectKind(file.buffer)
  if (!kind) {
    throw new ImportError('unsupported_type', 'Please upload a PDF or Word (.docx) file.')
  }

  let text: string
  try {
    text = await extractText(file.buffer, kind)
  } catch (err) {
    if (err instanceof ImportError) throw err
    throw new ImportError('parse_failed', "We couldn't open that file. It may be corrupted or password-protected.")
  }
  return run(checkText(text, true), 'document', opts)
}

/** Pasted text (bio, LinkedIn sections, old CV) → ConnectorResult. */
export async function importText(raw: string, opts: ImportOptions = {}): Promise<ConnectorResult> {
  return run(checkText(cleanText(raw), false), 'text', opts)
}
