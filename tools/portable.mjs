import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { extname, join } from 'node:path'
const types = {
  '.glb': 'model/gltf-binary',
  '.mp3': 'audio/mpeg',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
}
const load = (file) => readFileSync(join('dist', file))
const data = (file) => 'data:' + types[extname(file)] + ';base64,' + load(file).toString('base64')
const files = readdirSync('dist').filter((n) => types[extname(n)])
for (const n of readdirSync('dist/audio')) if (n.endsWith('.mp3')) files.push('audio/' + n)
const assets = Object.fromEntries(files.map((f) => [f, data(f)]))
let html = load('index.html').toString()
const js = load(html.match(/src="(\.\/assets\/[^"]+\.js)"/)[1]).toString()
const css = load(html.match(/href="(\.\/assets\/[^"]+\.css)"/)[1])
  .toString()
  .replace(
    /url\((?:["']?)(?:\.\/)?([^"'()]+\.woff2?)(?:["']?)\)/g,
    (_, f) => 'url(' + data('assets/' + f) + ')'
  )
const inline = '<script>window.spudAssets=' + JSON.stringify(assets) + '</script>'
html = html
  .replace(/<link rel="stylesheet"[^>]+>/, () => '<style>' + css + '</style>')
  .replace(
    /<script type="module"[^>]+><\/script>/,
    () => inline + '<script type="module">' + js.replaceAll('</script', '<\\/script') + '</script>'
  )
  .replace(
    /href="\.\/(spud\.svg|favicon\.png|apple-touch-icon\.png)"/g,
    (_, file) => 'href="' + assets[file] + '"'
  )
  .replace('src="./logo.webp"', () => 'src="' + assets['logo.webp'] + '"')
html = html.replace(
  '</body>',
  () =>
    '<template id="third-party-notices">' +
    load('NOTICES.txt').toString().replaceAll('&', '&amp;').replaceAll('<', '&lt;') +
    '</template></body>'
)
const outfile = process.argv[2] || 'dist/Potato Bowling.html'
writeFileSync(outfile, html)
console.log(outfile, (Buffer.byteLength(html) / 1e6).toFixed(1) + ' MB')
