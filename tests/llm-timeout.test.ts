import { afterEach, expect, it, vi } from 'vitest'
const h = vi.hoisted(() => ({ signal: undefined as AbortSignal | undefined, attempts: 0, retries: -1 }))
vi.mock('openai', () => ({ default: class {
  chat = { completions: { parse: async (_args: unknown, options: { signal: AbortSignal; maxRetries: number }) => {
    h.signal = options.signal; h.attempts++; h.retries = options.maxRetries
    return new Promise((_resolve, reject) => options.signal.addEventListener('abort', () => reject(new Error('cancelled'))))
  } } }
} }))
import { importText } from '../lib/connectors/document'
afterEach(() => { vi.useRealTimers(); vi.unstubAllEnvs() })
it('cancels an actual pending structuring request and surfaces an AI timeout, not a bad document', async () => {
  vi.stubEnv('OPENAI_API_KEY', 'synthetic'); vi.useFakeTimers()
  const result = importText('Ada develops payment APIs with Go and PostgreSQL.').catch((e) => e)
  await vi.advanceTimersByTimeAsync(20_001)
  expect(await result).toMatchObject({ code: 'ai_timeout', status: 504 })
  expect(h.signal?.aborted).toBe(true)
  expect(h.attempts).toBe(1); expect(h.retries).toBe(0)
})
