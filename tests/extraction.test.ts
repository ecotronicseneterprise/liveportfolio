import { afterEach, describe, expect, it, vi } from 'vitest'
import { EXTRACTION_LIMITS } from '../lib/connectors/types'

const h = vi.hoisted(() => ({ hang: false, terminated: 0, workers: 0, error: '', invalid: false }))
vi.mock('node:worker_threads', async () => {
  const { EventEmitter } = await import('node:events')
  return { Worker: class extends EventEmitter {
    stdout = { resume() {} }; stderr = { resume() {} }
    constructor() {
      super(); h.workers++
      if (!h.hang) queueMicrotask(() => h.error
        ? this.emit('error', Object.assign(new Error('not logged'), { code: h.error }))
        : this.emit('message', { ok: true, result: h.invalid ? {} : { pages: 1, blocks: [] } }))
    }
    async terminate() { h.terminated++; return 0 }
  } }
})

import { extractDocument } from '../lib/connectors/extraction'

const bytes = Buffer.from('%PDF-synthetic')

afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); vi.unstubAllEnvs(); h.hang = false; h.terminated = 0; h.workers = 0; h.error = ''; h.invalid = false })

describe('native extraction adapter', () => {
  it.each([
    ['MODULE_NOT_FOUND', 'parser_unavailable', 503],
    ['ERR_WORKER_OUT_OF_MEMORY', 'resource_limit', 413],
  ])('classifies worker %s without blaming a malformed document', async (error, code, status) => {
    h.error = error
    await expect(extractDocument(bytes, 'pdf')).rejects.toMatchObject({ code, status })
    expect(h.terminated).toBe(1)
  })

  it('rejects invalid worker output', async () => {
    h.invalid = true
    await expect(extractDocument(bytes, 'pdf')).rejects.toMatchObject({ code: 'internal_error', status: 500 })
  })

  it('rejects unsupported configuration without a silent fallback', async () => {
    vi.stubEnv('CV_EXTRACTION_ENGINE', 'unsupported')
    await expect(extractDocument(bytes, 'pdf')).rejects.toMatchObject({ code: 'parser_unavailable' })
    expect(h.workers).toBe(0)
  })
  it('kills stuck native workers, caps concurrent jobs and releases slots afterwards', async () => {
    vi.useFakeTimers(); h.hang = true
    const results = Array.from({ length: 3 }, () => extractDocument(bytes, 'pdf').catch((e) => e))
    await vi.advanceTimersByTimeAsync(EXTRACTION_LIMITS.nativeDeadlineMs)
    expect((await Promise.all(results)).map((e) => e.code)).toEqual(['extraction_timeout', 'extraction_timeout', 'parser_unavailable'])
    expect(h.terminated).toBe(2)
    h.hang = false
    await expect(extractDocument(bytes, 'pdf')).resolves.toMatchObject({ engine: 'native' })
  })
})
