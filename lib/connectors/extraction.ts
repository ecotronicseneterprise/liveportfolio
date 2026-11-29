import { Worker } from 'node:worker_threads'
import { join } from 'node:path'
import { z } from 'zod'
import { EXTRACTION_LIMITS, LIMITS, ImportError, type ImportErrorCode, type ExtractionMetadata } from './types'

const MESSAGES: Partial<Record<ImportErrorCode, string>> = {
  file_too_large: 'That file is larger than 5MB.',
  no_file: 'No file was uploaded.',
  unsupported_type: 'Please upload a PDF or Word (.docx) file.',
  parse_failed: 'This document could not be read. Try exporting a new PDF or Word file.',
  encrypted_document: 'This PDF is password-protected. Upload an unlocked copy.',
  resource_limit: 'This document is too complex to process. Export a simpler or smaller copy.',
  too_many_pages: `CVs longer than ${LIMITS.maxPages} pages aren't supported.`,
  too_long: `This document exceeds ${LIMITS.maxTextChars.toLocaleString()} characters. Upload only the key pages.`,
  extraction_timeout: 'Reading this document took too long. Try a simpler file or paste your text.',
  parser_unavailable: 'Document reading is temporarily unavailable. Please try again later or paste your text.',
  internal_error: 'Something went wrong while processing the document. Please try again later.',
}
export function extractionError(code: string): ImportError {
  const key = Object.prototype.hasOwnProperty.call(MESSAGES, code) ? code as ImportErrorCode : 'internal_error'
  return new ImportError(key, MESSAGES[key]!)
}

const resultSchema = z.object({
  pages: z.number().int().min(1).max(LIMITS.maxPages).optional(),
  blocks: z.array(z.object({
    text: z.string().max(LIMITS.maxTextChars), page: z.number().int().min(1).max(LIMITS.maxPages).optional(),
    label: z.string().max(80).optional(),
    links: z.array(z.object({ label: z.string().max(LIMITS.maxTextChars), url: z.string().max(2000) })).max(EXTRACTION_LIMITS.annotations).optional(),
  })).max(EXTRACTION_LIMITS.textItems),
})

async function native(buffer: Buffer, kind: 'pdf' | 'docx') {
  return new Promise<z.infer<typeof resultSchema>>((resolve, reject) => {
    const worker = new Worker(join(process.cwd(), 'lib', 'connectors', 'native-worker.mjs'), {
      workerData: { buffer, kind, limits: EXTRACTION_LIMITS, product: LIMITS },
      resourceLimits: { maxOldGenerationSizeMb: 128, stackSizeMb: 4 },
      stdout: true, stderr: true,
    })
    // Library diagnostics may contain document data. Only classified codes leave the worker.
    worker.stdout.resume(); worker.stderr.resume()
    let finished = false
    const finish = async (error?: ImportError, result?: z.infer<typeof resultSchema>) => {
      if (finished) return
      finished = true; clearTimeout(timer)
      await worker.terminate()
      if (error) reject(error)
      else resolve(result!)
    }
    const timer = setTimeout(() => void finish(extractionError('extraction_timeout')), EXTRACTION_LIMITS.nativeDeadlineMs)
    worker.once('error', (error: Error & { code?: string }) => void finish(extractionError(error.code === 'ERR_WORKER_OUT_OF_MEMORY' ? 'resource_limit' : 'parser_unavailable')))
    worker.once('exit', () => { if (!finished) void finish(extractionError('internal_error')) })
    worker.once('message', (message: { ok: boolean; code?: string; result?: unknown }) => {
      if (!message.ok) return void finish(extractionError(message.code ?? 'internal_error'))
      const parsed = resultSchema.safeParse(message.result)
      void finish(parsed.success ? undefined : extractionError('internal_error'), parsed.success ? parsed.data : undefined)
    })
  })
}

let active = 0
export async function extractDocument(buffer: Buffer, kind: 'pdf' | 'docx'): Promise<ExtractionMetadata> {
  if (buffer.length > LIMITS.maxFileBytes) throw new ImportError('file_too_large', 'That file is larger than 5MB.')
  if (process.env.CV_EXTRACTION_ENGINE && process.env.CV_EXTRACTION_ENGINE !== 'native') throw extractionError('parser_unavailable')
  if (active >= EXTRACTION_LIMITS.concurrency) throw extractionError('parser_unavailable')
  active++
  try {
    const result = await native(buffer, kind)
    if (result.blocks.reduce((n, block) => n + block.text.length, 0) > LIMITS.maxTextChars) throw extractionError('too_long')
    return { ...result, engine: 'native' }
  } finally { active-- }
}
