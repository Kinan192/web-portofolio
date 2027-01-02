import { env } from 'cloudflare:workers'

/** Lebar yang diizinkan untuk URL gambar (hemat transformasi Cloudinary). */
export const IMAGE_WIDTHS = [400, 800, 1200, 1600] as const
export type ImageWidth = (typeof IMAGE_WIDTHS)[number]
export const UPLOAD_FOLDERS = ['projects', 'profile', 'gallery'] as const
export type UploadFolder = (typeof UPLOAD_FOLDERS)[number]

type MediaRef = { publicId: string; version: number; width: number | null; height: number | null; alt: string | null }
/** Bentuk gambar yang diterima komponen: hanya URL dan atribut, tanpa detail Cloudinary. */
export type ImageView = { src: string; srcset: string; width?: number; height?: number; alt: string }

export function imageUrl(media: Pick<MediaRef, 'publicId' | 'version'>, width: ImageWidth) {
  // `local/<file>`: foto di public/images, untuk pengembangan sebelum Cloudinary diisi.
  if (media.publicId.startsWith('local/')) return `/images/${media.publicId.slice('local/'.length)}`
  return `https://res.cloudinary.com/${env.CLOUDINARY_CLOUD_NAME}/image/upload/f_auto,q_auto,c_limit,w_${width}/v${media.version}/${media.publicId}`
}

export function toImageView(media: MediaRef | null | undefined, width: ImageWidth = 800, fallbackAlt = ''): ImageView | null {
  if (!media) return null
  return {
    src: imageUrl(media, width),
    srcset: IMAGE_WIDTHS.map(w => `${imageUrl(media, w)} ${w}w`).join(', '),
    width: media.width ?? undefined,
    height: media.height ?? undefined,
    alt: media.alt ?? fallbackAlt,
  }
}

async function sha1Hex(value: string) {
  const digest = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(value))
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('')
}

/** Tanda tangan Cloudinary: parameter diurutkan, digabung `k=v&...`, lalu ditambah API secret. */
async function sign(params: Record<string, string | number>) {
  const payload = Object.keys(params).sort().map(key => `${key}=${params[key]}`).join('&')
  return sha1Hex(payload + env.CLOUDINARY_API_SECRET)
}

/** Parameter signed upload untuk dikirim browser langsung ke Cloudinary. */
export async function signUpload(folder: UploadFolder) {
  const params = {
    allowed_formats: 'jpg,png,webp',
    eager: 'c_limit,w_2000',
    folder: `portofolio/${folder}`,
    timestamp: Math.floor(Date.now() / 1000),
  }
  return {
    ...params,
    signature: await sign(params),
    apiKey: env.CLOUDINARY_API_KEY,
    cloudName: env.CLOUDINARY_CLOUD_NAME,
  }
}

/** Menghapus aset di Cloudinary (signed `destroy`). Aset yang sudah tidak ada dianggap berhasil. */
export async function destroyAsset(publicId: string) {
  const params = { invalidate: 'true', public_id: publicId, timestamp: Math.floor(Date.now() / 1000) }
  const body = new FormData()
  for (const [key, value] of Object.entries(params)) body.set(key, String(value))
  body.set('api_key', env.CLOUDINARY_API_KEY)
  body.set('signature', await sign(params))
  const response = await fetch(`https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/image/destroy`, { method: 'POST', body })
  const result = await response.json().catch(() => null) as { result?: string } | null
  if (!response.ok || (result?.result !== 'ok' && result?.result !== 'not found')) {
    throw new Error(`Cloudinary destroy gagal untuk ${publicId}`)
  }
}
