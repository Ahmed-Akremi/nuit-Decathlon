import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

const dir = 'public/images'
const tmp = path.join(process.env.TEMP || '.', 'smarttwin-img')
fs.mkdirSync(tmp, { recursive: true })
let before = 0
let after = 0
for (const file of fs.readdirSync(dir)) {
  if (!/\.(jpe?g|png)$/i.test(file)) continue
  const full = path.join(dir, file)
  const size = fs.statSync(full).size
  before += size
  const buf = await sharp(full)
    .rotate()
    .resize({ width: 1400, withoutEnlargement: true })
    .jpeg({ quality: 82, mozjpeg: true, progressive: true })
    .toBuffer()
  let finalSize = size
  if (buf.length < size) {
    const target = path.join(tmp, file)
    fs.writeFileSync(target, buf)
    fs.rmSync(full, { force: true })
    fs.copyFileSync(target, full)
    fs.rmSync(target, { force: true })
    finalSize = buf.length
  }
  after += finalSize
  console.log(file, `${Math.round(size / 1024)}kb → ${Math.round(finalSize / 1024)}kb`)
}
console.log('TOTAL', Math.round(before / 1024) + 'kb →', Math.round(after / 1024) + 'kb')
