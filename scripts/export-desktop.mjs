import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { mkdirSync, readFileSync, accessSync } from 'node:fs'
import sharp from 'sharp'

const require = createRequire(import.meta.url)
const version = require('../package.json').version
if (
  require('../desktop/package.json').version !== version ||
  (process.env.GITHUB_REF_TYPE === 'tag' && process.env.GITHUB_REF_NAME !== 'v' + version)
) {
  throw new Error('桌面版、网页版与发布标签的版本号必须一致')
}
mkdirSync('build', { recursive: true })
const logo = readFileSync('app/icon.svg', 'utf8')
  .replace(/<svg[^>]*>/, '')
  .replace('</svg>', '')
const icon =
  '<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="-4 -4 40 40"><rect x="-4" y="-4" width="40" height="40" rx="9" fill="white"/>' +
  logo +
  '</svg>'
await sharp(Buffer.from(icon)).png().toFile('build/icon.png')
execFileSync(process.execPath, [require.resolve('next/dist/bin/next'), 'build'], {
  stdio: 'inherit',
  env: { ...process.env, ORIGIN_DESKTOP: '1' },
})
accessSync('desktop-web/index.html')
