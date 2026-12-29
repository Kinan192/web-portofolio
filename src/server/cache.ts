/** Cache-Control untuk halaman publik (architecture.md §4). */
export const PUBLIC_CACHE_CONTROL = 'public, max-age=60, s-maxage=600'
export const NO_STORE = 'no-store'

// Landing, daftar (termasuk /category/<slug>/page/<n>), dan detail proyek/sertifikat.
const PUBLIC_PATH = /^\/(?:(?:projects|certifications)(?:\/[^/]+){0,4})?\/?$/

/** Apakah request GET ini menuju halaman publik yang boleh di-cache. */
export const isCacheablePublicPath = (pathname: string) => PUBLIC_PATH.test(pathname)

/** Cache API hanya aktif di domain kustom; di workers.dev atau lokal pemanggilan ini tidak berpengaruh. */
const edgeCache = () => (globalThis as unknown as { caches?: { default?: Cache } }).caches?.default

/** Kunci cache dinormalisasi supaya `/projects` dan `/projects/` berbagi entri yang sama. */
export function cacheKey(url: URL | string) {
  const key = new URL(url)
  if (key.pathname.length > 1) key.pathname = key.pathname.replace(/\/+$/, '')
  key.hash = ''
  return new Request(key.toString())
}

export async function readCache(url: URL) {
  try {
    return await edgeCache()?.match(cacheKey(url))
  } catch {
    return undefined
  }
}

export async function writeCache(url: URL, response: Response) {
  try {
    await edgeCache()?.put(cacheKey(url), response)
  } catch {
    // Gagal menyimpan cache tidak boleh menggagalkan respons.
  }
}

/** Menghapus kunci cache URL publik. Bila gagal, cache tetap kedaluwarsa paling lama 10 menit. */
export async function purgePaths(origin: string, paths: Iterable<string>) {
  const cache = edgeCache()
  if (!cache) return
  const unique = [...new Set(paths)]
  await Promise.allSettled(unique.map(path => cache.delete(cacheKey(new URL(path, origin)))))
}
