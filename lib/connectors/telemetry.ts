import { randomUUID } from 'node:crypto'
import { NextResponse } from 'next/server'
import { ImportError } from './types'

export async function importStage<T>(requestId: string | undefined, stage: 'extract' | 'structure', fn: () => Promise<T>): Promise<T> {
  const start = Date.now()
  let code = 'ok'
  try { return await fn() } catch (error) {
    code = error instanceof ImportError ? error.code : 'internal_error'
    throw error
  } finally {
    if (requestId) console.info('[cv-import]', JSON.stringify({ requestId, stage, code, ms: Date.now() - start }))
  }
}

export async function importRequest(fn: (requestId: string) => Promise<Response>): Promise<Response> {
  const requestId = randomUUID()
  const start = Date.now()
  let response: Response
  try { response = await fn(requestId) } catch (error) {
    const code = error instanceof ImportError ? error.code : 'internal_error'
    console.error('[cv-import]', JSON.stringify({ requestId, stage: 'request', code }))
    response = NextResponse.json({ error: code, message: error instanceof ImportError ? error.message : 'Something went wrong processing your import. Please try again later.' }, { status: error instanceof ImportError ? error.status : 500 })
  }
  response.headers.set('X-Request-ID', requestId)
  console.info('[cv-import]', JSON.stringify({ requestId, stage: 'request', status: response.status, ms: Date.now() - start }))
  return response
}
