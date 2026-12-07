// After the CDN build: copy the bundle next to each HTML page, and write a single-file
// standalone.html (bundle inlined) that works when opened from anywhere, even on its own.
import { readFileSync, writeFileSync, copyFileSync } from 'node:fs'

const bundle = 'packages/nativesheet/dist/nativesheet.umd.js'
const js = readFileSync(bundle, 'utf8').replace(/<\/script/gi, '<\\/script')

for (const dir of ['examples/html', 'site']) {
  copyFileSync(bundle, `${dir}/nativesheet.umd.js`)
  const page = readFileSync(`${dir}/index.html`, 'utf8')
  const html = page.replace(/<script src="\.\/nativesheet\.umd\.js"><\/script>/, () => `<script>${js}</script>`)
  if (html === page) throw new Error(`bundle script tag not found in ${dir}/index.html`)
  writeFileSync(`${dir}/standalone.html`, html)
  console.log(`${dir}: nativesheet.umd.js, standalone.html`)
}
