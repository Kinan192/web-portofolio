// Tata letak timeline zigzag: 3 milestone per baris, baris genap kiri→kanan, baris ganjil
// kanan→kiri, disambung lengkungan di sisi kanan/kiri. Garis membentang dari tepi kartu pertama
// sampai tepi kartu terakhir; posisinya dihitung di sini karena jumlah milestone dinamis.

export const PER_ROW = 3
const GAP = 'var(--journey-gap)'
const colLeft = (col: number) => `(${col} * (100% + ${GAP}) / ${PER_ROW})`
const leftEdge = (col: number) => `calc${colLeft(col)}`
const rightEdge = (col: number) => `calc(${colLeft(col + 1)} - ${GAP})`

export type JourneyCell<T> = { item: T; index: number; col: number }
export type JourneyRow<T> = { items: JourneyCell<T>[]; reverse: boolean; hasNext: boolean; lineStyle: string }

export function buildJourneyRows<T>(items: T[]): JourneyRow<T>[] {
  return Array.from({ length: Math.ceil(items.length / PER_ROW) }, (_, row) => {
    const reverse = row % 2 === 1
    const cells = items.slice(row * PER_ROW, row * PER_ROW + PER_ROW).map((item, k) => ({
      item,
      index: row * PER_ROW + k,
      col: reverse ? PER_ROW - 1 - k : k,
    }))
    const hasPrev = row > 0
    const hasNext = (row + 1) * PER_ROW < items.length
    const cols = cells.map(cell => cell.col)
    // Baris normal masuk dari kiri & keluar ke kanan; baris terbalik sebaliknya.
    const leftX = (reverse ? hasNext : hasPrev) ? '0%' : leftEdge(Math.min(...cols))
    const rightX = (reverse ? hasPrev : hasNext) ? '100%' : rightEdge(Math.max(...cols))
    return { items: cells, reverse, hasNext, lineStyle: `left: ${leftX}; right: calc(100% - ${rightX});` }
  })
}
