// /llms.txt: what LivePortfolio is, for AI agents and assistants. The text is built in lib/copy/llms.ts from the same sources as the site.
import { llmsText } from '@/lib/copy/llms'

export const dynamic = 'force-static'

export function GET() {
  return new Response(llmsText(), { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } })
}
