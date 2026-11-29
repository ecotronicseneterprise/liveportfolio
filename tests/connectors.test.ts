import { describe, it, expect, vi } from 'vitest'
import { normalizeProfile, cleanUrl, stripBulletMarker } from '../lib/connectors/normalize'
import { mergeResults } from '../lib/connectors/merge'
import { applyDraftToForm, type FormSlice } from '../lib/connectors/to-form'
import { detectKind, dewrapUrls, extractText, importDocument, importText } from '../lib/connectors/document'
import { ImportError, type ConnectorResult } from '../lib/connectors/types'
import { structure } from '../lib/connectors/structure'
import { Document, ExternalHyperlink, Packer, Paragraph, TextRun } from 'docx'
import PDFDocument from 'pdfkit'
import JSZip from 'jszip'
import { draftFromImport, sanitizeDraft } from '../lib/onboarding/draft'

vi.mock('../lib/connectors/structure', () => ({
  structure: vi.fn(async () => ({ profile: {}, warnings: [] })),
}))

function pdfBuffer(draw: (doc: PDFKit.PDFDocument) => void, options: PDFKit.PDFDocumentOptions = {}): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument(options)
    const chunks: Buffer[] = []
    doc.on('data', (chunk: Buffer) => chunks.push(chunk))
    doc.on('error', reject)
    doc.on('end', () => resolve(Buffer.concat(chunks)))
    draw(doc)
    doc.end()
  })
}

describe('normalize', () => {
  it('strips bullet markers and drops empty / section-header bullets', () => {
    const p = normalizeProfile({
      experience: [{ company: 'Acme', role: 'Dev', period: '2020', bullets: ['▸ Built X', '•  ', 'Skills:', '- Shipped Y'] }],
    })
    expect(p.experience![0].bullets).toEqual(['Built X', 'Shipped Y'])
    expect(stripBulletMarker('→ hi')).toBe('hi')
  })
  it('only keeps http(s) URLs', () => {
    expect(cleanUrl('javascript:alert(1)')).toBeNull()
    expect(cleanUrl('github.com/foo')).toBe('https://github.com/foo')
    expect(cleanUrl('not a url')).toBeNull()
  })
  it('enforces caps', () => {
    const p = normalizeProfile({
      bio: 'x'.repeat(900),
      skills: Array.from({ length: 40 }, (_, i) => `s${i}`),
      projects: Array.from({ length: 9 }, (_, i) => ({ title: `p${i}`, description: 'd'.repeat(500), stack: [] })),
    })
    expect(p.bio!.length).toBe(500)
    expect(p.skills!.length).toBe(15)
    expect(p.projects!.length).toBe(4)
    expect(p.projects![0].description.length).toBe(200)
  })
})

const res = (source: ConnectorResult['source'], profile: ConnectorResult['profile']): ConnectorResult => ({
  source, profile, provenance: [], warnings: [],
})

describe('merge', () => {
  it('prefers CV scalars, unions skills, fills project slots from GitHub, warns on conflicts', () => {
    const { draft, warnings, provenance } = mergeResults([
      res('github', { name: 'Ada L', skills: ['TypeScript', 'Go'], projects: [{ title: 'gh-1', description: '', stack: [] }, { title: 'gh-2', description: '', stack: [] }] }),
      res('document', { name: 'Ada Lovelace', skills: ['typescript', 'SQL'], projects: [{ title: 'cv-1', description: 'x', stack: [] }] }),
    ])
    expect(draft.name).toBe('Ada Lovelace')
    expect(draft.skills).toEqual(['typescript', 'SQL', 'Go'])
    expect(draft.projects.map((p) => p.title)).toEqual(['cv-1', 'gh-1', 'gh-2'])
    expect(warnings.some((w) => w.startsWith('name differs'))).toBe(true)
    expect(provenance.find((p) => p.field === 'name')!.source).toBe('document')
  })
  it('dedupes projects by title across sources', () => {
    const { draft } = mergeResults([
      res('document', { projects: [{ title: 'Shop', description: 'a', stack: [] }] }),
      res('github', { projects: [{ title: 'shop', description: 'b', stack: [] }] }),
    ])
    expect(draft.projects).toHaveLength(1)
  })
})

describe('to-form adapter (preserves the original handleCvUpload contract)', () => {
  const base: FormSlice = {
    avatar_url: '', name: 'Keep', role: '', email: '', location: 'Lagos', bio: '', github_url: '', linkedin_url: '',
    directSkills: ['React'], certifications: [], projects: [], experience: [], education: [],
  }
  it('does not overwrite with empty values', () => {
    const out = applyDraftToForm(base, { location: '' })
    expect(out.name).toBe('Keep')
    expect(out.location).toBe('Lagos')
  })
  it('joins stack with ", " and bullets with newline; fills new fields', () => {
    const out = applyDraftToForm(base, {
      skills: ['react', 'Node'],
      projects: [{ title: 'P', description: 'D', stack: ['a', 'b'], url: 'https://x.dev' }],
      experience: [{ company: 'C', role: 'R', period: '2020', bullets: ['one', 'two'] }],
      education: [{ degree: 'BSc', institution: 'UNILAG', year: '2019' }],
      certifications: ['AWS CCP'],
    })
    expect(out.projects[0]).toMatchObject({ stack: 'a, b', url: 'https://x.dev', imageFile: null, image_preview: '' })
    expect(out.experience[0].bullets).toBe('one\ntwo')
    expect(out.directSkills).toEqual(['React', 'Node'])
    expect(out.education[0]).toEqual({ degree: 'BSc', institution: 'UNILAG', year: '2019', grade: '' })
    expect(out.certifications).toEqual(['AWS CCP'])
  })
})

describe('document guards (no AI call reached)', () => {
  it('rejects fake DOCX archives and bounds actual XML decompression', async () => {
    vi.mocked(structure).mockClear()
    await expect(importDocument({ buffer: Buffer.from('PK\u0003\u0004word/document.xml') })).rejects.toMatchObject({ code: 'parse_failed' })
    const zip = new JSZip()
    zip.file('[Content_Types].xml', '<Types/>'); zip.file('_rels/.rels', '<Relationships/>')
    zip.file('word/document.xml', 'x'.repeat(5 * 1024 * 1024 + 1))
    const buffer = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' })
    expect(buffer.length).toBeLessThan(5 * 1024 * 1024)
    await expect(importDocument({ buffer })).rejects.toMatchObject({ code: 'resource_limit' })
    expect(structure).not.toHaveBeenCalled()
  })

  describe('candidate phone extraction (real numbering metadata; AI mocked)', () => {
    const header = 'Ada Okafor\nSoftware engineer building payment APIs with Go.\n'

    it.each([
      ['08012345678', '+2348012345678'],
      ['+2348012345678', '+2348012345678'],
      ['2348012345678', '+2348012345678'],
      ['0803 555 0142', '+2348035550142'],
      ['+234 (0)803 555 0142', '+2348035550142'],
      ['+1 415 555 2671', '+14155552671'],
      ['+44 20 7946 0018', '+442079460018'],
    ])('validates %s and preserves its source spelling', async (raw, expected) => {
      const out = await importText(`${header}Mobile: ${raw}`)
      expect(out.profile.phone).toBe(expected)
      expect(out.provenance).toContainEqual({ field: 'phone', source: 'text', original: raw })
      const merged = mergeResults([out])
      expect(merged.draft.phone).toBe(expected)
      expect(merged.provenance).toContainEqual({ field: 'phone', source: 'text', original: raw })
    })

    it('does not let a nearby referee contaminate the candidate phone, email or links', async () => {
      const out = await importText(`${header}Phone: 0803 555 0142\nWhatsApp: +234 803 555 0142\nReferee: Jane Doe, phone +234 901 111 2222\nada@example.com\ngithub.com/ada-okafor\nwww.linkedin.com/in/ada-okafor`)
      expect(out.profile).toMatchObject({ phone: '+2348035550142', email: 'ada@example.com', github_url: 'https://github.com/ada-okafor', linkedin_url: 'https://www.linkedin.com/in/ada-okafor' })
    })

    it('prefers an explicitly primary number rather than the first valid number', async () => {
      const out = await importText(`${header}Phone: +1 415 555 2671\nPrimary mobile: 08012345678`)
      expect(out.profile.phone).toBe('+2348012345678')
    })

    it('leaves equally plausible numbers unselected and warns instead of guessing', async () => {
      const out = await importText(`${header}Phone: 08012345678\nMobile: +1 415 555 2671`)
      expect(out.profile.phone).toBeUndefined()
      expect(out.warnings).toContain('Multiple possible contact numbers found; no phone number was selected. Please confirm your number.')
      expect(out.provenance.some((p) => p.field === 'phone')).toBe(false)
    })

    it('ignores employer and reference sections even when they precede personal contacts', async () => {
      const out = await importText(`${header}Employment History\nNorthwind\nOffice phone: +1 415 555 2671\nReferences\nJane Doe\nMobile: +2349011112222\nPersonal contact details\nMobile: 08012345678`)
      expect(out.profile.phone).toBe('+2348012345678')
    })

    it.each([
      'References\nJane Doe\nMobile: +2349011112222',
      'Experience\nNorthwind\nPhone: +14155552671',
      'Employer phone: +14155552671',
      'Account number: 08012345678',
      'BVN:\n08012345678',
      'Employee ID: 2348012345678',
      'DOB: 12/05/1990\n2018-2024\nSalary: 08012345678',
      'Phone: +23480\nMobile: 12345',
      'Phone: +23480123456789012345',
      'Phone: ABC08012345678XYZ',
      'No contact number supplied.',
    ])('does not select numeric noise or third-party contacts: %s', async (text) => {
      const out = await importText(header + text)
      expect(out.profile.phone).toBeUndefined()
      expect(out.provenance.some((p) => p.field === 'phone')).toBe(false)
    })

    it('discards an invented model phone number', async () => {
      vi.mocked(structure).mockResolvedValueOnce({ profile: { phone: '+14155552671' }, warnings: ['Check the draft.'] })
      const out = await importText(header)
      expect(out.profile.phone).toBeUndefined()
      expect(out.warnings).toEqual(['Check the draft.'])
    })

    it.each(['pdf', 'docx'] as const)('extracts the phone through the actual %s worker', async (kind) => {
      const text = `${header}Mobile: 08012345678`
      const buffer = kind === 'pdf' ? await pdfBuffer((doc) => doc.text(text))
        : await Packer.toBuffer(new Document({ sections: [{ children: text.split('\n').map((line) => new Paragraph(line)) }] }))
      const out = await importDocument({ buffer })
      expect(out.profile.phone).toBe('+2348012345678')
      expect(out.provenance).toContainEqual({ field: 'phone', source: 'document', original: '08012345678' })
    })
  })
  it('detects type by magic bytes, not by name', () => {
    expect(detectKind(Buffer.from('%PDF-1.7 ...'))).toBe('pdf')
    expect(detectKind(Buffer.concat([Buffer.from([0x50, 0x4b, 3, 4]), Buffer.from('word/document.xml')]))).toBe('docx')
    expect(detectKind(Buffer.concat([Buffer.from([0x50, 0x4b, 3, 4]), Buffer.from('xl/workbook.xml')]))).toBeNull()
    expect(detectKind(Buffer.from('MZ an exe'))).toBeNull()
  })
  it('rejects unsupported and oversized files', async () => {
    await expect(importDocument({ buffer: Buffer.from('hello') })).rejects.toMatchObject({ code: 'unsupported_type' })
    await expect(importDocument({ buffer: Buffer.alloc(5 * 1024 * 1024 + 1) })).rejects.toMatchObject({ code: 'file_too_large' })
  })
  it('rejects corrupt PDFs with an ImportError', async () => {
    await expect(importDocument({ buffer: Buffer.from('%PDF-1.4 garbage') })).rejects.toBeInstanceOf(ImportError)
  })
  it('enforces the text length bounds with 422-class codes', async () => {
    await expect(importText('too short')).rejects.toMatchObject({ code: 'no_text' })
    await expect(importText('word '.repeat(3000))).rejects.toMatchObject({ code: 'too_long' })
  })
})

describe('document profile links (AI mocked; no external calls)', () => {
  const cv = 'Ada Okafor\nwww.linkedin.com/in/ada-okafor-\nsynth-1\nhttps://github.com/\nada-okafor-synth-1\nBuilt APIs'

  it.each(['text', 'pdf', 'docx'] as const)('extracts wrapped links through the real %s reader', async (kind) => {
    let out: ConnectorResult
    if (kind === 'text') {
      out = await importText(cv)
    } else if (kind === 'pdf') {
      out = await importDocument({ buffer: await pdfBuffer((doc) => doc.text(cv)) })
    } else {
      const paragraphs = ['Ada Okafor', 'www.linkedin.com/in/ada-okafor-\nsynth-1', 'https://github.com/\nada-okafor-synth-1', 'Built APIs']
      const buffer = await Packer.toBuffer(new Document({ sections: [{ children: paragraphs.map((p) => new Paragraph({
        children: p.split('\n').map((line, i) => new TextRun({ text: line, break: i ? 1 : 0 })),
      })) }] }))
      out = await importDocument({ buffer })
    }
    expect(out.profile.linkedin_url).toBe('https://www.linkedin.com/in/ada-okafor-synth-1')
    expect(out.profile.github_url).toBe('https://github.com/ada-okafor-synth-1')
    expect(structure).toHaveBeenLastCalledWith(expect.stringContaining('www.linkedin.com/in/ada-okafor-synth-1'), { names: undefined })
  })

  it('repairs multiple breaks while retaining following text and project URLs for AI grounding', async () => {
    const text = 'Ada Okafor builds APIs.\nhttps://github.com/\nada-\nokafor Skills: Go\nProject: https://example.com/my-\nproject'
    const repaired = 'Ada Okafor builds APIs.\nhttps://github.com/ada-okafor\nSkills: Go\nProject: https://example.com/my-project'
    expect(dewrapUrls(text)).toBe(repaired)
    const out = await importText(text)
    expect(out.profile.github_url).toBe('https://github.com/ada-okafor')
    expect(structure).toHaveBeenLastCalledWith(repaired, { names: undefined })
  })

  it('does not merge prose, complete links, blank lines or section labels into URLs', () => {
    const text = 'A state-\nof-the-art system\nhttps://github.com/ada/\nExperience\nwww.linkedin.com/in/ada/\nSkills: Go\ngithub.com/\nSkills: Go\ngithub.com/ada-\n\nWork\nhttps://example.com/project.\nExperience'
    expect(dewrapUrls(text)).toBe(text)
  })

  it('preserves plain, trailing-slash and query links without capturing surrounding punctuation', async () => {
    const out = await importText('Ada Okafor builds APIs. GitHub: (github.com/ada-okafor/). LinkedIn: https://ng.linkedin.com/in/ada-okafor/?trk=cv;')
    expect(out.profile.github_url).toBe('https://github.com/ada-okafor/')
    expect(out.profile.linkedin_url).toBe('https://ng.linkedin.com/in/ada-okafor/?trk=cv')
  })

  it('skips repo paths, invalid logins and lookalike URLs rather than capturing profile substrings', async () => {
    const text = [
      'Ada Okafor builds APIs.', 'https://github.com/other/project', 'github.com/bad--login',
      'notgithub.com/wrong', 'github.com.evil.example/wrong', 'https://evil.example/github.com/wrong',
      'https://github.com@evil.example/wrong', 'https://evil.example/?link=linkedin.com/in/wrong',
      'linkedin.com.evil.example/in/wrong', 'https://user@linkedin.com/in/wrong',
      'https://github.com/ada-okafor', 'www.linkedin.com/in/ada-okafor',
    ].join('\n')
    const out = await importText(text)
    expect(out.profile.github_url).toBe('https://github.com/ada-okafor')
    expect(out.profile.linkedin_url).toBe('https://www.linkedin.com/in/ada-okafor')
  })
})

describe('embedded links and PDF reader regression', () => {
  const summary = 'Ada Okafor builds payment APIs with Go and PostgreSQL.'
  const links = [
    ['LinkedIn', 'https://www.linkedin.com/in/ada-okafor'],
    ['GitHub', 'https://github.com/ada-okafor'],
    ['Ledger project', 'https://example.com/ledger?view=demo&lang=en'],
    ['Email', 'mailto:ada%40example.com?subject=Hello'],
    ['Unsupported action', 'javascript:alert(1)'],
    ['Local file', 'file:///private/cv.txt'],
  ]

  it('retains Word links displayed without schemes through the onboarding review draft', async () => {
    const targets = ['https://linkedin.com/in/ada-okafor', 'https://github.com/ada-okafor', 'https://example.com/portfolio']
    const buffer = await Packer.toBuffer(new Document({ sections: [{ children: [
      new Paragraph(summary),
      new Paragraph({ children: targets.flatMap((link) => [
        new ExternalHyperlink({ link, children: [new TextRun(link.replace('https://', ''))] }),
        new TextRun(' | '),
      ]) }),
    ] }] }))
    const imported = await importDocument({ buffer })
    expect(imported.profile.linkedin_url).toBe(targets[0])
    expect(imported.profile.github_url).toBe(targets[1])
    const reviewed = sanitizeDraft(draftFromImport(imported.profile))!
    expect(reviewed.linkedin_url).toBe(targets[0])
    expect(reviewed.github_url).toBe(targets[1])
    expect(structure).toHaveBeenLastCalledWith(expect.stringContaining(targets[2]), { names: undefined })
  })

  it.each(['pdf', 'docx'] as const)('recovers labelled %s hyperlinks and email without fetching targets', async (kind) => {
    const buffer = kind === 'pdf'
      ? await pdfBuffer((doc) => {
        doc.text(summary)
        for (const [label, link] of links) doc.text(label, { link })
      })
      : await Packer.toBuffer(new Document({ sections: [{ children: [
        new Paragraph(summary),
        ...links.map(([label, link]) => new Paragraph({ children: [new ExternalHyperlink({
          link, children: [new TextRun(label)],
        })] })),
      ] }] }))
    const fetch = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Unexpected network request'))
    try {
      const text = await extractText(buffer, kind)
      expect(text).toContain(summary)
      expect(text).toContain('Ledger project')
      expect(text).toContain('https://example.com/ledger?view=demo&lang=en')
      expect(text).not.toContain('javascript:')
      expect(text).not.toContain('file:///')
      const out = await importDocument({ buffer })
      expect(out.profile).toMatchObject({
        github_url: 'https://github.com/ada-okafor',
        linkedin_url: 'https://www.linkedin.com/in/ada-okafor',
        email: 'ada@example.com',
      })
      expect(structure).toHaveBeenLastCalledWith(expect.stringContaining('https://example.com/ledger?view=demo&lang=en'), { names: undefined })
      expect(fetch).not.toHaveBeenCalled()
    } finally {
      fetch.mockRestore()
    }
  })

  it('reads identical generated PDFs repeatedly and concurrently without XRef failures', async () => {
    const buffer = await pdfBuffer((doc) => doc.text(summary), { compress: false })
    for (let i = 0; i < 3; i++) expect(await extractText(buffer, 'pdf')).toBe(summary)
    const concurrent = await Promise.allSettled(Array.from({ length: 4 }, () => extractText(buffer, 'pdf')))
    expect(concurrent.filter((r) => r.status === 'fulfilled')).toEqual(Array(2).fill({ status: 'fulfilled', value: summary }))
    for (const result of concurrent) if (result.status === 'rejected') expect(result.reason).toMatchObject({ code: 'parser_unavailable' })
  })

  it('keeps the six-page boundary and rejects scans and encrypted PDFs before AI', async () => {
    const pages = (n: number) => pdfBuffer((doc) => {
      for (let i = 0; i < n; i++) { if (i) doc.addPage(); doc.text(summary) }
    })
    await expect(importDocument({ buffer: await pages(6) })).resolves.toMatchObject({ source: 'document' })
    vi.mocked(structure).mockClear()
    await expect(importDocument({ buffer: await pages(7) })).rejects.toMatchObject({ code: 'too_many_pages' })
    await expect(importDocument({ buffer: await pdfBuffer((doc) => doc.rect(50, 50, 200, 200).fill()) })).rejects.toMatchObject({ code: 'no_text', message: expect.stringContaining('scanned or image-based') })
    await expect(importDocument({ buffer: await pdfBuffer((doc) => doc.text(summary), { userPassword: 'test-only' }) })).rejects.toMatchObject({ code: 'encrypted_document' })
    expect(structure).not.toHaveBeenCalled()
  })

  it('keeps LinkedIn extraction stable when referee contact details are present', async () => {
    const out = await importText([
      'Ada Okafor',
      'Phone: +14155552671',
      'Referee: Jane Doe, phone +234 901 111 2222',
      'LinkedIn: www.linkedin.com/in/ada-okafor',
    ].join('\n'))
    expect(out.profile.linkedin_url).toBe('https://www.linkedin.com/in/ada-okafor')
  })
})
