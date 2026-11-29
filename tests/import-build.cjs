const assert = require('node:assert/strict')
const path = require('node:path')
const fs = require('node:fs')
const os = require('node:os')
const { spawnSync } = require('node:child_process')
const PDFDocument = require('pdfkit')
const { Document, ExternalHyperlink, Packer, Paragraph, TextRun } = require('docx')
const { NextRequest } = require('next/server')

process.env.REQUIRE_AUTH_FOR_LLM = 'false'
process.env.IMPORT_ENABLED = 'true'
process.env.OPENAI_API_KEY = 'synthetic-build-check'
process.env.CV_EXTRACTION_ENGINE = 'native'
let aiCalls = 0
globalThis.fetch = async (input) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
  assert.equal(url, 'https://api.openai.com/v1/chat/completions', 'Unexpected outbound request')
  aiCalls++
  return new Response(JSON.stringify({
    id: 'synthetic', object: 'chat.completion', created: 0, model: 'gpt-4o-mini',
    choices: [{ index: 0, finish_reason: 'stop', message: { role: 'assistant', content: JSON.stringify({
      name: 'Ada Okafor', role: 'Engineer', location: null, bio: null,
      skills: ['Go', 'go', 'SQL'], certifications: [], projects: [], experience: [], education: [],
    }) } }],
  }), { headers: { 'Content-Type': 'application/json' } })
}

const build = path.resolve(process.env.NEXT_BUILD_DIR || '.next')

if (process.argv.includes('--traced')) {
  const root = process.cwd()
  const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), 'lp-import-build-'))
  try {
    for (const route of ['parse-cv', 'import']) {
      const file = path.join(build, 'server', 'app', 'api', route, 'route.js')
      const files = [file, ...JSON.parse(fs.readFileSync(file + '.nft.json', 'utf8')).files.map((f) => path.resolve(path.dirname(file), f))]
      for (const source of files) {
        const relative = path.relative(root, source)
        assert.ok(!relative.startsWith('..') && !path.isAbsolute(relative))
        if (path.basename(source).startsWith('.env')) continue
        const target = path.join(sandbox, relative)
        fs.mkdirSync(path.dirname(target), { recursive: true })
        fs.copyFileSync(source, target)
      }
    }
    const result = spawnSync(process.execPath, [__filename, ...process.argv.slice(2).filter((arg) => arg !== '--traced')], {
      cwd: sandbox, env: { ...process.env, NEXT_BUILD_DIR: path.join(sandbox, path.relative(root, build)), NODE_PATH: '' }, stdio: 'inherit',
    })
    process.exitCode = result.status ?? 1
  } finally { fs.rmSync(sandbox, { recursive: true, force: true }) }
} else {
const lines = ['Ada Okafor builds payment APIs with Go and PostgreSQL.', 'Mobile: 08012345678', 'ada@example.com']
const links = [['github.com/ada-okafor', 'https://github.com/ada-okafor'], ['www.linkedin.com/in/ada-okafor', 'https://www.linkedin.com/in/ada-okafor']]

function pdf(pages, scanned = false) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument()
    const chunks = []
    doc.on('data', (chunk) => chunks.push(chunk))
    doc.on('error', reject)
    doc.on('end', () => resolve(Buffer.concat(chunks)))
    for (let i = 0; i < pages; i++) {
      if (i) doc.addPage()
      if (scanned) doc.rect(50, 50, 200, 200).fill()
      else {
        lines.forEach((line) => doc.text(line))
        links.forEach(([label, link]) => doc.text(label, { link }))
      }
    }
    doc.end()
  })
}

async function run() {
  const files = [
    ['pdf', await pdf(1)],
    ['docx', await Packer.toBuffer(new Document({ sections: [{ children: [
      ...lines.map((line) => new Paragraph(line)),
      ...links.map(([label, link]) => new Paragraph({ children: [new ExternalHyperlink({ link, children: [new TextRun(label)] })] })),
    ] }] }))],
  ]
  let request = 0
  const upload = async (route, form) => {
    const post = require(path.join(build, 'server', 'app', 'api', route, 'route.js')).routeModule.userland.POST
    return post(new NextRequest(`http://localhost/api/${route}`, { method: 'POST', body: form, headers: { 'x-forwarded-for': `192.0.2.${++request}` } }))
  }
  const checkProfile = (result, source) => {
    const draft = result.draft ?? result
    assert.equal(draft.name, 'Ada Okafor')
    assert.equal(draft.phone, '+2348012345678')
    assert.equal(draft.email, 'ada@example.com')
    assert.equal(draft.github_url, 'https://github.com/ada-okafor')
    assert.equal(draft.linkedin_url, 'https://www.linkedin.com/in/ada-okafor')
    assert.deepEqual(draft.skills, ['Go', 'SQL'])
    assert.ok(Array.isArray(result.warnings))
    assert.ok(result.provenance.some((p) => p.field === 'phone' && p.source === source && p.original === '08012345678'))
  }
  for (const route of ['parse-cv', 'import']) {
    for (const [kind, buffer] of files) {
    const form = new FormData()
    form.append('file', new File([buffer], `synthetic.${kind}`))
    const res = await upload(route, form)
    const result = await res.json()
    assert.equal(res.status, 200, JSON.stringify(result))
    checkProfile(result, 'document')
    assert.equal(result.extraction.engine, 'native')
    console.log(`Compiled /api/${route}: ${kind} contacts, normalization and provenance passed`)
    }
  }
  const text = new FormData()
  text.append('text', [...lines, ...links.map(([, url]) => url)].join('\n'))
  process.env.CV_EXTRACTION_ENGINE = 'unsupported'
  const pasted = await upload('import', text)
  assert.equal(pasted.status, 200)
  checkProfile(await pasted.json(), 'text')
  process.env.CV_EXTRACTION_ENGINE = 'native'
  for (const [buffer, code] of [[await pdf(7), 'too_many_pages'], [await pdf(1, true), 'no_text']]) {
    const form = new FormData()
    form.append('file', new File([buffer], 'synthetic.pdf'))
    const res = await upload('parse-cv', form)
    assert.equal(res.status, 422)
    const error = await res.json()
    assert.equal(error.error, code)
    if (code === 'no_text') assert.match(error.message, /text-based PDF or a DOCX/)
  }
  assert.equal(aiCalls, 5)
  console.log('Compiled parser page guard passed; all AI responses mocked, no network used')
}

run().catch((err) => { console.error(err); process.exitCode = 1 })
}
