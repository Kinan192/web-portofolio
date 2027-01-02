import { env } from 'cloudflare:workers'
import { destroyParams, signedForm, signParams, uploadParams } from './cloudinary-sign'

/** Lebar yang diizinkan untuk URL gambar (hemat transformasi Cloudinary). */
export const IMAGE_WIDTHS = [400, 800, 1200, 1600] as const
export type ImageWidth = (typeof IMAGE_WIDTHS)[number]
export const UPLOAD_FOLDERS = ['projects', 'profile', 'gallery', 'credentials'] as const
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
    alt: media.alt || fallbackAlt,
  }
}

/** Akun Cloudinary sudah diisi lewat `npm run upload:setup`. */
export const isUploadReady = () =>
  [env.CLOUDINARY_CLOUD_NAME, env.CLOUDINARY_API_KEY, env.CLOUDINARY_API_SECRET].every(Boolean)

/** Parameter signed upload untuk dikirim browser langsung ke Cloudinary. */
export async function signUpload(folder: UploadFolder) {
  const params = uploadParams(folder)
  return {
    ...params,
    signature: await signParams(params, env.CLOUDINARY_API_SECRET),
    apiKey: env.CLOUDINARY_API_KEY,
    cloudName: env.CLOUDINARY_CLOUD_NAME,
  }
}

/** Menghapus aset di Cloudinary (signed `destroy`). Aset yang sudah tidak ada dianggap berhasil. */
export async function destroyAsset(publicId: string) {
  if (publicId.startsWith('local/')) return // berkas di public/images, bukan di Cloudinary
  const body = await signedForm(destroyParams(publicId), env.CLOUDINARY_API_KEY, env.CLOUDINARY_API_SECRET)
  const response = await fetch(`https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/image/destroy`, { method: 'POST', body })
  const result = await response.json().catch(() => null) as { result?: string } | null
  if (!response.ok || (result?.result !== 'ok' && result?.result !== 'not found')) {
    throw new Error(`Cloudinary destroy gagal untuk ${publicId}`)
  }
}
