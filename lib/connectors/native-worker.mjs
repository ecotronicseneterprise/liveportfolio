import { parentPort, workerData } from 'node:worker_threads'
import { join } from 'node:path'

const { kind, limits, product } = workerData
const buffer = Buffer.from(workerData.buffer)
const fail = (code) => { throw Object.assign(new Error(code), { code }) }

async function validateZip() {
  const { default: JSZip } = await import('jszip')
  let zip
  try { zip = await JSZip.loadAsync(buffer) } catch { fail('parse_failed') }
  const entries = Object.values(zip.files)
  if (entries.length > limits.zipEntries) fail('resource_limit')
  for (const name of ['[Content_Types].xml', '_rels/.rels', 'word/document.xml']) {
    if (!zip.file(name)) fail('parse_failed')
  }
  let total = 0
  for (const entry of entries) {
    if (entry.dir) continue
    const name = entry.unsafeOriginalName ?? entry.name
    if (name.includes('..') || name.startsWith('/') || name.includes('\\')) fail('parse_failed')
    let bytes = 0
    const xml = /\.(xml|rels)$/i.test(entry.name)
    const parts = []
    await new Promise((resolve, reject) => {
      const stream = entry.internalStream('uint8array')
      stream.on('data', (chunk) => {
        bytes += chunk.length; total += chunk.length
        if (total > limits.zipBytes || (xml && bytes > limits.xmlBytes)) {
          stream.pause(); reject(Object.assign(new Error('resource_limit'), { code: 'resource_limit' })); return
        }
        if (xml) parts.push(Buffer.from(chunk))
      }).on('error', () => reject(Object.assign(new Error('parse_failed'), { code: 'parse_failed' })))
        .on('end', resolve).resume()
    })
    if (xml && /<!DOCTYPE|<!ENTITY/i.test(Buffer.concat(parts).toString('utf8'))) fail('parse_failed')
  }
}

function wordBlocks(node, blocks, depth = 0) {
  if (depth > 100) fail('resource_limit')
  if (node.type === 'paragraph') {
    const links = []
    const walk = (item, level) => {
      if (level > 100) fail('resource_limit')
      if (item.type === 'text') return item.value ?? ''
      if (item.type === 'break') return '\n'
      if (item.type === 'tab') return '\t'
      const text = (item.children ?? []).map((child) => walk(child, level + 1)).join('')
      if (item.type === 'hyperlink' && item.href) links.push({ label: text, url: item.href })
      return text
    }
    blocks.push({ text: walk(node, 0), label: 'paragraph', links })
    if (blocks.length > limits.textItems) fail('resource_limit')
    return
  }
  for (const child of node.children ?? []) wordBlocks(child, blocks, depth + 1)
}

async function extract() {
  if (kind === 'docx') {
    await validateZip()
    const { default: mammoth } = await import('mammoth')
    const blocks = []
    let result
    try {
      result = await mammoth.convertToHtml({ buffer }, {
        externalFileAccess: false, includeEmbeddedStyleMap: false,
        convertImage: mammoth.images.imgElement(async () => ({ src: '' })),
        transformDocument: (node) => { wordBlocks(node, blocks); return node },
      })
    } catch (error) {
      if (error.code === 'resource_limit') throw error
      fail('parse_failed')
    }
    if (result.messages.some((message) => message.type === 'error')) fail('parse_failed')
    return { blocks }
  }
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const root = join(process.cwd(), 'node_modules', 'pdfjs-dist')
  const task = pdfjs.getDocument({
    data: new Uint8Array(buffer), useSystemFonts: false, stopAtErrors: true, verbosity: 0,
    standardFontDataUrl: join(root, 'standard_fonts') + '/', cMapUrl: join(root, 'cmaps') + '/', cMapPacked: true,
  })
  try {
    const doc = await task.promise
    if (doc.numPages > product.maxPages) fail('too_many_pages')
    const blocks = []
    let count = 0, annotations = 0, chars = 0
    for (let p = 1; p <= doc.numPages; p++) {
      const page = await doc.getPage(p)
      const stream = page.streamTextContent().getReader()
      const items = []
      try {
        while (true) {
          const chunk = await stream.read()
          if (chunk.done) break
          for (const item of chunk.value.items) {
            if (!('str' in item)) continue
            if (++count > limits.textItems) fail('resource_limit')
            chars += item.str.length
            if (chars > product.maxTextChars) fail('too_long')
            items.push(item)
          }
        }
      } finally { await stream.cancel() }
      let text = '', last
      for (const item of items) {
        if (last && text && !/\s$/.test(text) && !/^\s/.test(item.str)) {
          const sameLine = Math.abs(item.transform[5] - last.transform[5]) < Math.max(2, item.height * 0.3)
          const gap = item.transform[4] - (last.transform[4] + last.width)
          if (!sameLine) text += '\n'
          else if (gap > Math.max(1, item.height * 0.15)) text += ' '
        }
        text += item.str + (item.hasEOL ? '\n' : '')
        last = item
      }
      const links = []
      const all = await page.getAnnotations()
      annotations += all.length
      if (annotations > limits.annotations) fail('resource_limit')
      for (const annotation of all) {
        if (annotation.subtype !== 'Link' || typeof annotation.url !== 'string') continue
        const rect = annotation.rect
        const label = Array.isArray(rect) && rect.length === 4
          ? items.filter((item) => {
            const x = item.transform[4], y = item.transform[5]
            return x < rect[2] && x + item.width > rect[0] && y <= rect[3] && y + item.height >= rect[1]
          }).map((item) => item.str).join(' ').trim() : ''
        links.push({ label, url: annotation.url })
      }
      blocks.push({ text, page: p, links })
      page.cleanup()
    }
    return { pages: doc.numPages, blocks }
  } finally { await task.destroy() }
}

try {
  const result = await extract()
  if (Buffer.byteLength(JSON.stringify(result)) > limits.responseBytes) fail('resource_limit')
  parentPort.postMessage({ ok: true, result })
} catch (err) {
  const known = ['resource_limit', 'parse_failed', 'too_many_pages', 'too_long']
  const code = known.includes(err.code) ? err.code
    : err.name === 'PasswordException' ? 'encrypted_document'
    : ['InvalidPDFException', 'FormatError'].includes(err.name) ? 'parse_failed'
    : ['ERR_MODULE_NOT_FOUND', 'MODULE_NOT_FOUND', 'ENOENT'].includes(err.code) ? 'parser_unavailable'
    : 'internal_error'
  parentPort.postMessage({ ok: false, code })
}
