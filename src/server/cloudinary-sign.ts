// Tanda tangan Cloudinary. Dipisah dari cloudinary.ts supaya bisa dipakai scripts/ (tanpa modul khusus Cloudflare).

/** Parameter diurutkan, digabung `k=v&...`, ditambah API secret, lalu di-SHA-1. */
export async function signParams(params: Record<string, string | number>, secret: string) {
  const payload = Object.keys(params).sort().map(key => `${key}=${params[key]}`).join('&')
  const digest = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(payload + secret))
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('')
}

const timestamp = () => Math.floor(Date.now() / 1000)

/** Parameter yang ditandatangani untuk unggah gambar. */
export const uploadParams = (folder: string) => ({
  allowed_formats: 'jpg,png,webp',
  eager: 'c_limit,w_2000',
  folder: `portofolio/${folder}`,
  timestamp: timestamp(),
})

export const destroyParams = (publicId: string) => ({ invalidate: 'true', public_id: publicId, timestamp: timestamp() })

/** Body multipart untuk API Cloudinary. */
export async function signedForm(params: Record<string, string | number>, apiKey: string, secret: string) {
  const body = new FormData()
  for (const [key, value] of Object.entries(params)) body.set(key, String(value))
  body.set('api_key', apiKey)
  body.set('signature', await signParams(params, secret))
  return body
}
