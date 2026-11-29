const assert = require('node:assert/strict')
const path = require('node:path')
const PDFDocument = require('pdfkit')
const { NextRequest } = require('next/server')

process.env.REQUIRE_AUTH_FOR_LLM = 'false'
process.env.IMPORT_ENABLED = 'true'
process.env.OPENAI_API_KEY = 'synthetic-build-check'
let aiCalls = 0
globalThis.fetch = async (input) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
  assert.equal(url, 'https://api.openai.com/v1/chat/completions', 'Unexpected outbound request')
  aiCalls++
  return new Response(JSON.stringify({
    id: 'synthetic', object: 'chat.completion', created: 0, model: 'gpt-4o-mini',
    choices: [{ index: 0, finish_reason: 'stop', message: { role: 'assistant', content: JSON.stringify({
      name: 'Ada Okafor', role: 'Engineer', location: null, bio: null,
      skills: [], certifications: [], projects: [], experience: [], education: [],
    }) } }],
  }), { headers: { 'Content-Type': 'application/json' } })
}

const build = path.resolve(process.env.NEXT_BUILD_DIR || '.next')
function pdf(pages) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument()
    const chunks = []
    doc.on('data', (chunk) => chunks.push(chunk))
    doc.on('error', reject)
    doc.on('end', () => resolve(Buffer.concat(chunks)))
    for (let i = 0; i < pages; i++) {
      if (i) doc.addPage()
      doc.text('Ada Okafor builds payment APIs with Go and PostgreSQL.')
      doc.text('GitHub', { link: 'https://github.com/ada-okafor' })
      doc.text('LinkedIn', { link: 'https://www.linkedin.com/in/ada-okafor' })
    }
    doc.end()
  })
}

async function run() {
  const buffer = await pdf(1)
  for (const route of ['parse-cv', 'import']) {
    const post = require(path.join(build, 'server', 'app', 'api', route, 'route.js')).routeModule.userland.POST
    const form = new FormData()
    form.append('file', new File([buffer], 'synthetic.pdf', { type: 'application/pdf' }))
    const res = await post(new NextRequest(`http://localhost/api/${route}`, { method: 'POST', body: form }))
    const result = await res.json()
    assert.equal(res.status, 200, JSON.stringify(result))
    const draft = result.draft ?? result
    assert.equal(draft.github_url, 'https://github.com/ada-okafor')
    assert.equal(draft.linkedin_url, 'https://www.linkedin.com/in/ada-okafor')
    console.log(`Compiled /api/${route}: embedded PDF links recovered`)
  }
  assert.equal(aiCalls, 2)
  const post = require(path.join(build, 'server', 'app', 'api', 'parse-cv', 'route.js')).routeModule.userland.POST
  const form = new FormData()
  form.append('file', new File([await pdf(7)], 'seven-pages.pdf', { type: 'application/pdf' }))
  const res = await post(new NextRequest('http://localhost/api/parse-cv', { method: 'POST', body: form }))
  assert.equal(res.status, 422)
  assert.equal((await res.json()).error, 'too_many_pages')
  assert.equal(aiCalls, 2)
  console.log('Compiled parser page guard passed; all AI responses mocked, no network used')
}

run().catch((err) => { console.error(err); process.exitCode = 1 })
