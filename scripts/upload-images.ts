// Mengunggah public/images/*.webp sekali ke Cloudinary (folder portofolio/profile/),
// lalu menulis hasilnya ke scripts/media.json untuk dipakai scripts/seed.ts.
//
// Pakai: npx tsx scripts/upload-images.ts
// Butuh akun Cloudinary yang sudah disambungkan dengan `npm run upload:setup`.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, extname, join } from 'node:path'
import { signedForm, uploadParams } from '../src/server/cloudinary-sign'
import { getEnvValue, root } from './lib/envFile'

const config = (name: string) => {
  const value = process.env[name] || getEnvValue(name)
  if (!value) throw new Error(`${name} belum diisi. Jalankan \`npm run upload:setup\` dulu.`)
  return value
}

const cloudName = config('CLOUDINARY_CLOUD_NAME')
const apiKey = config('CLOUDINARY_API_KEY')
const apiSecret = config('CLOUDINARY_API_SECRET')

const imagesDir = join(root, 'public', 'images')
const files = readdirSync(imagesDir).filter(file => extname(file) === '.webp').sort()
const results = []

for (const file of files) {
  const body = await signedForm({ ...uploadParams('profile'), public_id: basename(file, '.webp') }, apiKey, apiSecret)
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

writeFileSync(join(root, 'scripts', 'media.json'), `${JSON.stringify(results, null, 2)}\n`)
console.log('Hasil ditulis ke scripts/media.json. Lanjutkan dengan `npm run db:seed`.')
