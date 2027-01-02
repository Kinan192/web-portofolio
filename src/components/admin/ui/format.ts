/** Tanggal + jam dalam zona WIB. */
export const formatDate = (value: Date | string | number | null | undefined) => {
  if (!value) return '—'
  return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' }).format(new Date(value))
}

export const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)
