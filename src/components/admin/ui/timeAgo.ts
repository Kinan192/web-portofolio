import { formatDate } from './format'

const UNITS: [label: string, size: number][] = [['hari', 86_400_000], ['jam', 3_600_000], ['menit', 60_000]]

/** "12 menit lalu"; lebih dari seminggu memakai tanggal. */
export function timeAgo(value: Date | string | number) {
  const elapsed = Date.now() - new Date(value).getTime()
  if (elapsed > 7 * 86_400_000) return formatDate(value).split(',')[0]!.replace(/ \d{2}[.:]\d{2}$/, '')
  const unit = UNITS.find(([, size]) => elapsed >= size)
  return unit ? `${Math.floor(elapsed / unit[1])} ${unit[0]} lalu` : 'baru saja'
}
