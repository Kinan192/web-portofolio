// Menyambungkan unggah gambar ke akun Cloudinary: npm run upload:setup
// Datanya diuji dengan mengunggah lalu menghapus satu gambar kecil, baru disimpan ke .dev.vars.
import { destroyParams, signedForm, uploadParams } from '../src/server/cloudinary-sign'
import { setDevVars } from './lib/devVars'
import { ask, closePrompt, fail } from './lib/prompt'

// PNG transparan 1×1.
const PIXEL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='

console.error('Ambil datanya di https://console.cloudinary.com/app/settings/api-keys\n')
const cloudName = (await ask('Cloud name: ')).trim()
if (!/^[a-z0-9_-]+$/i.test(cloudName)) fail('Cloud name hanya berisi huruf, angka, dan tanda hubung. Belum ada yang disimpan.')
const apiKey = (await ask('API key: ')).trim()
if (!/^\d{6,}$/.test(apiKey)) fail('API key berupa deretan angka. Belum ada yang disimpan.')
const secret = (await ask('API secret (ketikan tidak terlihat): ', true)).trim()
if (!/^[\w-]{10,}$/.test(secret)) fail('API secret tidak lengkap. Salin lewat tombol salin di halaman API Keys. Belum ada yang disimpan.')
closePrompt()

async function send(action: 'upload' | 'destroy', body: FormData) {
  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/${action}`, { method: 'POST', body })
    .catch(() => fail('Cloudinary tidak bisa dihubungi. Periksa koneksi internet, lalu ulangi. Belum ada yang disimpan.'))
  const json = await response.json().catch(() => ({})) as { public_id?: string; result?: string; error?: { message?: string } }
  return { ok: response.ok, status: response.status, json }
}

console.error('Menguji unggahan…')
const form = await signedForm(uploadParams('uji'), apiKey, secret)
form.set('file', PIXEL)
const upload = await send('upload', form)
if (!upload.ok || !upload.json.public_id) {
  const detail = upload.json.error?.message ?? `status ${upload.status}`
  const hint = /signature/i.test(detail) ? 'API secret tidak cocok dengan API key.'
    : /api.?key/i.test(detail) ? 'API key tidak dikenali.'
    : /cloud.?name/i.test(detail) || upload.status === 404 ? 'Cloud name tidak ditemukan.'
    : 'Cloudinary menolak unggahan.'
  fail(`${hint} Belum ada yang disimpan.\nPesan Cloudinary: ${detail}`)
}

setDevVars({ CLOUDINARY_CLOUD_NAME: cloudName, CLOUDINARY_API_KEY: apiKey, CLOUDINARY_API_SECRET: secret })
const cleanup = await send('destroy', await signedForm(destroyParams(upload.json.public_id), apiKey, secret))
if (cleanup.json.result !== 'ok') console.error(`Gambar uji ${upload.json.public_id} belum terhapus; boleh dihapus manual di Cloudinary.`)
console.log('Cloudinary tersambung dan tersimpan. Jalankan ulang `npm run dev`, lalu unggah gambar dari dashboard.')
