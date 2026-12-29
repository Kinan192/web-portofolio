/**
 * URL daftar yang bersih (tanpa query string):
 *   /projects, /projects/page/2, /projects/category/data-science, /projects/category/data-science/page/2
 * Sama untuk /certifications.
 */
export function listPath(base: '/projects' | '/certifications', category?: string | null, page = 1) {
  return `${base}${category ? `/category/${encodeURIComponent(category)}` : ''}${page > 1 ? `/page/${page}` : ''}`
}

/** Membaca nomor halaman dari segmen URL; null bila tidak valid. */
export function parsePage(value: string | undefined) {
  if (!value || !/^\d+$/.test(value)) return null
  const page = Number(value)
  return page >= 1 ? page : null
}
