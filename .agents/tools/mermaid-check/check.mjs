// usage: node mmd-check.mjs <file.md>...  → validates every ```mermaid block
import { JSDOM } from 'jsdom'
import fs from 'node:fs'
const dom = new JSDOM('<!doctype html><body></body>')
globalThis.window = dom.window; globalThis.document = dom.window.document
globalThis.DOMParser = dom.window.DOMParser; globalThis.Element = dom.window.Element
const { default: mermaid } = await import('mermaid')
mermaid.initialize({ startOnLoad: false })
let bad = 0, total = 0
for (const f of process.argv.slice(2)) {
  const md = fs.readFileSync(f, 'utf8')
  // blocks may sit inside callouts ("> " prefixed)
  const re = /^((?:> ?)*)```mermaid\n([\s\S]*?)^\1```/gm
  let m
  while ((m = re.exec(md))) {
    total++
    const prefix = m[1]
    const code = m[2].split('\n').map((l) => (l.startsWith(prefix) ? l.slice(prefix.length) : l)).join('\n')
    try { await mermaid.parse(code) } catch (e) { bad++; console.log(`✗ ${f}\n  ${String(e.message || e).split('\n').slice(0, 4).join('\n  ')}\n`) }
  }
}
console.log(`${total - bad}/${total} mermaid blocks OK`)
process.exit(bad ? 1 : 0)
