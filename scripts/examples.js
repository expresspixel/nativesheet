// After the CDN build: copy the bundle next to the HTML example, and write a single-file
// version (bundle inlined) that works when opened from anywhere, even on its own.
import { readFileSync, writeFileSync, copyFileSync } from 'node:fs'

const bundle = 'packages/element/dist/nativesheet.umd.js'
const page = 'examples/html/index.html'
copyFileSync(bundle, 'examples/html/nativesheet.umd.js')
const js = readFileSync(bundle, 'utf8').replace(/<\/script/gi, '<\\/script')
const html = readFileSync(page, 'utf8').replace(
  /<script src="\.\/nativesheet\.umd\.js"><\/script>/,
  () => `<script>${js}</script>`,
)
if (html === readFileSync(page, 'utf8')) throw new Error('bundle script tag not found in ' + page)
writeFileSync('examples/html/standalone.html', html)
console.log('examples/html: nativesheet.umd.js, standalone.html')
