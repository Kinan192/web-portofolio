import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

// Modul ini besar, jadi hanya dimuat saat file PDF dipilih (lihat MediaUpload).
GlobalWorkerOptions.workerSrc = workerUrl

/** Sisi terpanjang gambar hasil, cukup tajam untuk tampilan penuh. */
const LONG_SIDE = 2000

/** Berkas bantu pdf.js: huruf standar yang tidak disertakan di PDF, dan pembaca format gambar lama. */
const ASSETS = Object.fromEntries(Object.entries(import.meta.glob<string>([
  '/node_modules/pdfjs-dist/standard_fonts/*.{pfb,ttf}',
  '/node_modules/pdfjs-dist/wasm/{openjpeg,jbig2,qcms_bg}.wasm',
], { query: '?url', import: 'default', eager: true })).map(([path, url]) => [path.split('/').pop()!, url]))

class AssetFactory {
  async fetch({ filename }: { filename: string }) {
    const url = ASSETS[filename]
    const response = url ? await fetch(url) : null
    if (!response?.ok) throw new Error(`Berkas ${filename} tidak tersedia`)
    return new Uint8Array(await response.arrayBuffer())
  }
}

/** Halaman pertama PDF menjadi gambar WebP (PNG/JPG di browser yang belum mendukungnya). */
export async function pdfToImage(file: File) {
  const task = getDocument({ data: await file.arrayBuffer(), BinaryDataFactory: AssetFactory, useWorkerFetch: false })
  try {
    const pdf = await task.promise
    const page = await pdf.getPage(1)
    const size = page.getViewport({ scale: 1 })
    const viewport = page.getViewport({ scale: LONG_SIDE / Math.max(size.width, size.height) })
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(viewport.width)
    canvas.height = Math.round(viewport.height)
    await page.render({ canvas, viewport, background: '#fff' }).promise
    const toBlob = (type: string) => new Promise<Blob | null>(resolve => canvas.toBlob(resolve, type, 0.92))
    let blob = await toBlob('image/webp')
    if (blob?.type !== 'image/webp') blob = await toBlob('image/jpeg')
    if (!blob) throw new Error('Gambar tidak bisa dibuat')
    return new File([blob], file.name.replace(/\.pdf$/i, '') + (blob.type === 'image/webp' ? '.webp' : '.jpg'), { type: blob.type })
  } catch (error) {
    const locked = error instanceof Error && error.name === 'PasswordException'
    throw new Error(locked ? 'PDF ini dikunci kata sandi. Simpan ulang tanpa kata sandi, lalu unggah lagi.' : 'PDF ini tidak bisa dibaca. Coba simpan sebagai gambar, lalu unggah.')
  } finally {
    await task.destroy()
  }
}
