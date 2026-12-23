import { cpSync, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const html = readFileSync(resolve(root, 'dist/index.html'), 'utf8')
if (html.includes('/src/main.js') || !html.includes('/assets/')) {
  throw new Error('Expected bundled production HTML before publishing')
}
cpSync(resolve(root, 'dist/assets'), resolve(root, 'assets'), { recursive: true })
for (const match of html.matchAll(/(?:src|href)="(\/assets\/[^"?#]+)"/g)) {
  if (!existsSync(resolve(root, match[1].slice(1)))) throw new Error(`Missing production asset: ${match[1]}`)
}
// Publish HTML after its assets so a Git checkout can serve the static app directly.
writeFileSync(resolve(root, 'index.html'), html)
console.log('Verified production index.html and assets/ at repository root (main).')
