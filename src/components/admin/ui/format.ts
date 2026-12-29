/** Tanggal + jam dalam zona WIB untuk tabel & dashboard admin. */
export const formatDate = (value: Date | string | number | null | undefined) => {
  if (!value) return '—'
  return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' }).format(new Date(value))
}
