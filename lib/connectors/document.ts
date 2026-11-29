import { ConnectorResult, ImportError, LIMITS, Provenance, SourceName, type ExtractionMetadata } from './types'
import { structure } from './structure'
import { httpUrl, isGithubLogin, isLinkedinProfileUrl } from './safe-url'
import { extractDocument } from './extraction'
import { importStage } from './telemetry'
import { findPhoneNumbersInText } from 'libphonenumber-js/max'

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

function extractionText(result: ExtractionMetadata): string {
  return cleanText(result.blocks.map((block) => {
    const links = new Set<string>()
    let text = block.text
    for (const item of block.links ?? []) {
      const link = embeddedLink(item.url)
      if (!link || links.has(link) || text.includes(link)) continue
      links.add(link)
      text += `\n${item.label ? `${item.label}: ` : ''}${link}`
    }
    return text
  }).join('\n\n'))
}

export async function extractText(buf: Buffer, kind: DocKind): Promise<string> {
  return extractionText(await extractDocument(buf, kind))
}

function checkText(text: string, fromFile: boolean): string {
  if (text.length < LIMITS.minTextChars) {
    throw new ImportError(
      'no_text',
      fromFile
        ? "We couldn't find readable text in that file. It appears to be scanned or image-based. Upload a text-based PDF or a DOCX file instead."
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
const PHONE_LABEL = /\b(?:phone|mobile|tel(?:ephone)?|whatsapp|call|contact)\b/i
const OTHER_CONTACT = /\b(?:referees?|references?|emergency contact|employer|hr|human resources|recruiter|supervisor|office|switchboard)\b/i
const NUMERIC_ID = /\b(?:account|acct|bvn|nin|id|invoice|salary|employee number|date|dob)\b/i
const CONTACT_SECTION = /^(?:(?:personal|candidate)\s+)?(?:contact(?:\s+(?:details|information))?|personal (?:details|information))\s*:?$/i
const OTHER_SECTION = /^(?:(?:professional|work|employment)\s+)?(?:experience|history|employment|education|skills|projects|certifications|qualifications)\s*:?$/i

function detectPhone(text: string) {
  const candidates = new Map<string, { value: string; original: string; score: number }>()
  let section: 'contact' | 'other' | 'references' = 'contact'
  let previous = ''
  for (const line of text.split('\n')) {
    const trimmed = line.trim()
    if (CONTACT_SECTION.test(trimmed)) section = 'contact'
    else if (/^(?:(?:professional|personal)\s+)?(?:referees?|references?)\b/i.test(trimmed)) section = 'references'
    else if (OTHER_SECTION.test(trimmed)) section = 'other'

    // Keep neighbouring referee lines from poisoning the candidate's own contact line.
    for (const clause of line.split(/[|;]/)) {
      if (OTHER_CONTACT.test(clause) || NUMERIC_ID.test(clause) || section !== 'contact') continue
      const labelled = PHONE_LABEL.test(clause)
      if (!labelled && (OTHER_CONTACT.test(previous) || NUMERIC_ID.test(previous))) continue
      for (const match of findPhoneNumbersInText(clause, 'NG')) {
        if (!match.number.isValid()) continue
        const original = clause.slice(match.startsAt, match.endsAt)
        // Reject fragments embedded in IDs, URLs, e-mails or malformed longer numbers.
        if (/[\w@/+.\-]$/.test(clause.slice(0, match.startsAt)) || /^[\w@/+.\-]/.test(clause.slice(match.endsAt))) continue
        const score = 2 + (labelled ? 4 : 0) + (/\b(?:primary|preferred)\b/i.test(clause) ? 3 : 0)
        const value = match.number.number
        const prior = candidates.get(value)
        if (!prior || score > prior.score) candidates.set(value, { value, original, score })
      }
    }
    if (trimmed) previous = trimmed
  }
  const ranked = [...candidates.values()].sort((a, b) => b.score - a.score)
  const ambiguous = ranked.length > 1 && ranked[0].score === ranked[1].score
  return { selected: ambiguous ? undefined : ranked[0], ambiguous }
}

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
      github_url = url.href
    }
    if (!linkedin_url && isLinkedinProfileUrl(url.href) && /^\/in\/[^/]+\/?$/i.test(url.pathname)) {
      linkedin_url = url.href
    }
  }
  return {
    email: text.match(EMAIL)?.[0] ?? null,
    phone: detectPhone(text),
    github_url,
    linkedin_url,
  }
}

export interface ImportOptions {
  /** Names already known (e.g. typed into the form) — exact-match redacted before the AI call. */
  names?: string[]
  requestId?: string
}

async function run(text: string, source: SourceName, opts: ImportOptions): Promise<ConnectorResult> {
  text = dewrapUrls(text)
  const det = deterministic(text)
  const { profile: ai, warnings } = await importStage(opts.requestId, 'structure', () => structure(text, { names: opts.names }))

  // Contact fields come from local detection ONLY — never from model output.
  const profile = {
    ...ai,
    email: det.email ?? undefined,
    phone: det.phone.selected?.value,
    github_url: det.github_url ?? undefined,
    linkedin_url: det.linkedin_url ?? undefined,
  }

  const provenance: Provenance[] = (Object.keys(profile) as Array<keyof typeof profile>)
    .filter((k) => {
      const v = profile[k]
      return Array.isArray(v) ? v.length > 0 : !!v
    })
    .map((field) => ({ field, source, ...(field === 'phone' && det.phone.selected ? { original: det.phone.selected.original } : {}) }))

  return { source, profile, provenance, warnings: det.phone.ambiguous ? [...warnings, 'Multiple possible contact numbers found; no phone number was selected. Please confirm your number.'] : warnings }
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

  const extraction = await importStage(opts.requestId, 'extract', () => extractDocument(file.buffer, kind))
  const text = extractionText(extraction)
  const result = await run(checkText(text, true), 'document', opts)
  return { ...result, extraction }
}

/** Pasted text (bio, LinkedIn sections, old CV) → ConnectorResult. */
export async function importText(raw: string, opts: ImportOptions = {}): Promise<ConnectorResult> {
  return run(checkText(cleanText(raw), false), 'text', opts)
}
