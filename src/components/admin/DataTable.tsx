import { useRef, useState, type ReactNode } from 'react'

export type Column<T> = {
  key: string
  label: string
  render: (row: T) => ReactNode
  className?: string
}

type Props<T extends { id: number }> = {
  rows: T[]
  columns: Column<T>[]
  /** Teks untuk aria-label handle drag, misalnya judul item. */
  rowLabel: (row: T) => string
  /** Bila diisi, kolom pertama berisi drag handle (drag atau tombol panah ↑/↓). */
  onReorder?: (rows: T[]) => void
  caption: string
}

/**
 * Tabel data admin: header overline, baris 56 px, hover --surface-muted.
 * Di < 760 px tabel ditampilkan sebagai daftar kartu (lihat admin.css).
 */
export default function DataTable<T extends { id: number }>({ rows, columns, rowLabel, onReorder, caption }: Props<T>) {
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [overIndex, setOverIndex] = useState<number | null>(null)
  const handles = useRef<(HTMLButtonElement | null)[]>([])

  const move = (from: number, to: number, focus = false) => {
    if (!onReorder || from === to || to < 0 || to >= rows.length) return
    const next = [...rows]
    const [item] = next.splice(from, 1)
    next.splice(to, 0, item!)
    onReorder(next)
    if (focus) requestAnimationFrame(() => handles.current[to]?.focus())
  }

  return (
    <table className="data-table">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr>
          {onReorder && <th scope="col"><span className="sr-only">Urutan</span></th>}
          {columns.map(column => <th key={column.key} scope="col">{column.label}</th>)}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, index) => (
          <tr
            key={row.id}
            className={`${dragIndex === index ? 'is-dragging' : ''} ${overIndex === index && dragIndex !== index ? 'is-drop-target' : ''}`}
            onDragOver={onReorder ? event => { event.preventDefault(); setOverIndex(index) } : undefined}
            onDrop={onReorder ? event => { event.preventDefault(); if (dragIndex !== null) move(dragIndex, index); setDragIndex(null); setOverIndex(null) } : undefined}
          >
            {onReorder && (
              <td className="cell-handle">
                <button
                  ref={element => { handles.current[index] = element }}
                  type="button"
                  className="icon-button drag-handle"
                  draggable
                  onDragStart={event => { setDragIndex(index); event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', String(row.id)) }}
                  onDragEnd={() => { setDragIndex(null); setOverIndex(null) }}
                  onKeyDown={event => {
                    if (event.key === 'ArrowUp') { event.preventDefault(); move(index, index - 1, true) }
                    if (event.key === 'ArrowDown') { event.preventDefault(); move(index, index + 1, true) }
                  }}
                  aria-label={`Ubah urutan ${rowLabel(row)} (posisi ${index + 1} dari ${rows.length}). Tekan panah atas/bawah untuk memindahkan.`}
                >⠿</button>
              </td>
            )}
            {columns.map(column => (
              <td key={column.key} className={column.className} data-label={column.className?.includes('cell-title') || column.className?.includes('cell-actions') ? undefined : column.label}>
                {column.render(row)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
