// Helper format teks kecil yang dipakai beberapa komponen.

/** "/cv/Nama-CV.pdf?v=1" → "Nama-CV.pdf" (atribut download). */
export const fileName = (path: string | null | undefined) => path?.split('?')[0]!.split('/').pop()

/** Nama bulan dalam bahasa Indonesia; indeks 0 = Januari. */
export const MONTH_NAMES = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'] as const

/** "Mei 2026", atau "2026" bila bulannya tidak diketahui. */
export const monthYear = (year: number, month?: number | null) => (month ? `${MONTH_NAMES[month - 1]} ${year}` : String(year))

/** Tanggal → "Mei 2026" (waktu Jakarta). */
export function dateMonthYear(value: Date | string | number | null | undefined) {
  const [year, month] = toMonth(value).split('-').map(Number)
  return year && month ? monthYear(year, month) : null
}

/** Tanggal → "2026-05" (waktu Jakarta) untuk `<input type="month">`. */
export const toMonth = (value: Date | string | number | null | undefined) =>
  value ? new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', timeZone: 'Asia/Jakarta' }).format(new Date(value)).slice(0, 7) : ''
