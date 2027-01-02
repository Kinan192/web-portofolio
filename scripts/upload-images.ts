// Mengunggah public/images/*.webp sekali ke Cloudinary (folder portofolio/profile/),
// lalu menulis hasilnya ke scripts/media.json untuk dipakai scripts/seed.ts.
//
// Pakai: npx tsx scripts/upload-images.ts
// Butuh CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET dari environment
// atau dari file .dev.vars.
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const scriptsDir = fileURLToPath(new URL('.', import.meta.url))

const root = join(scriptsDir, '..')
const devVars = existsSync(join(root, '.dev.vars'))
  ? Object.fromEntries(readFileSync(join(root, '.dev.vars'), 'utf8').split('\n')
    .map(line => line.trim()).filter(line => line && !line.startsWith('#') && line.includes('='))
    .map(line => [line.slice(0, line.indexOf('=')).trim(), line.slice(line.indexOf('=') + 1).trim().replace(/^"|"$/g, '')]))
  : {}
const config = (name: string) => {
  const value = process.env[name] || devVars[name]
  if (!value) throw new Error(`${name} belum diisi (environment atau .dev.vars).`)
  return value
}

const cloudName = config('CLOUDINARY_CLOUD_NAME')
const apiKey = config('CLOUDINARY_API_KEY')
const apiSecret = config('CLOUDINARY_API_SECRET')

const imagesDir = join(root, 'public', 'images')
const files = readdirSync(imagesDir).filter(file => extname(file) === '.webp').sort()
const results = []

for (const file of files) {
  const params: Record<string, string | number> = {
    allowed_formats: 'jpg,png,webp',
    eager: 'c_limit,w_2000',
    folder: 'portofolio/profile',
    public_id: basename(file, '.webp'),
    timestamp: Math.floor(Date.now() / 1000),
  }
  const payload = Object.keys(params).sort().map(key => `${key}=${params[key]}`).join('&')
  const body = new FormData()
  for (const [key, value] of Object.entries(params)) body.set(key, String(value))
  body.set('api_key', apiKey)
  body.set('signature', createHash('sha1').update(payload + apiSecret).digest('hex'))
  body.set('file', new Blob([readFileSync(join(imagesDir, file))], { type: 'image/webp' }), file)

  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, { method: 'POST', body })
  const json = await response.json() as Record<string, unknown>
  if (!response.ok) throw new Error(`Upload ${file} gagal: ${JSON.stringify(json)}`)
  results.push({
    file,
    public_id: json.public_id,
    version: json.version,
    format: json.format,
    bytes: json.bytes,
    width: json.width,
    height: json.height,
  })
  console.log(`✓ ${file} → ${json.public_id}`)
}

writeFileSync(join(scriptsDir, 'media.json'), `${JSON.stringify(results, null, 2)}\n`)
console.log('Hasil ditulis ke scripts/media.json. Lanjutkan dengan `npm run seed:local`.')
