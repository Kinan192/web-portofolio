// Halaman publik yang sudah jadi disimpan di memori, jadi tidak dirakit ulang di setiap kunjungan.
// Semuanya dibuang saat ada perubahan dari dashboard (lihat middleware.ts) dan saat aplikasi dijalankan ulang.

export const PUBLIC_CACHE_CONTROL = 'public, max-age=60'
export const NO_STORE = 'no-store'

// Landing, daftar (termasuk /category/<slug>/page/<n>), dan detail proyek/sertifikat.
const PUBLIC_PATH = /^\/(?:(?:projects|certifications)(?:\/[^/]+){0,4})?\/?$/
const MAX_PAGES = 300
const MAX_AGE_MS = 24 * 60 * 60 * 1000

type Page = { body: string; headers: [string, string][]; storedAt: number }
const pages = new Map<string, Page>()
let version = 0

/** Kunci halaman, atau null bila tidak boleh disimpan. Alamat dengan `?…` selalu dirakit baru. */
export function cacheKey(request: Request, url: URL) {
  if (request.method !== 'GET' || url.search || !PUBLIC_PATH.test(url.pathname)) return null
  return url.pathname.replace(/\/+$/, '') || '/'
}

export function readCache(key: string) {
  const page = pages.get(key)
  if (!page || Date.now() - page.storedAt > MAX_AGE_MS) return null
  return new Response(page.body, { headers: page.headers })
}

/** Ambil sebelum merakit halaman; `writeCache` menolak bila isinya sudah berubah di tengah jalan. */
export const cacheVersion = () => version

export function writeCache(key: string, body: string, headers: Headers, renderedVersion: number) {
  if (renderedVersion !== version) return
  if (pages.size >= MAX_PAGES) pages.delete(pages.keys().next().value!)
  pages.set(key, { body, headers: [...headers], storedAt: Date.now() })
}

export function clearCache() {
  version++
  pages.clear()
}
