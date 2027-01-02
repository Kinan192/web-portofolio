import { useRef, useState, type ReactNode } from 'react'
import { Icon } from '../ui'
import { moveItem } from '../useRows'
import { TablePager } from './TablePager'
import { ROWS_PER_PAGE } from './useListView'

export type Column<T> = {
  key: string
  label: string
  render: (row: T) => ReactNode
  className?: string
}

type Props<T extends { id: number }> = {
  /** Semua baris yang lolos saringan; tabel menampilkan satu halaman saja. */
  rows: T[]
  page: number
  onPage: (page: number) => void
  /** Sebutan barisnya di bawah tabel, misalnya "sertifikat". */
  noun: string
  columns: Column<T>[]
  /** Nama baris untuk pembaca layar. */
  rowLabel: (row: T) => string
  /** Menu "⋯" di ujung baris. */
  actions: (row: T, index: number) => ReactNode
  /** Bila diisi, baris bisa diseret lewat pegangannya (atau panah ↑/↓ saat pegangan difokuskan). */
  onReorder?: (rows: T[]) => void
  caption: string
}

/** Tabel data admin. Di layar sempit tiap baris menjadi kartu (styles/admin/table.css). */
export default function DataTable<T extends { id: number }>({ rows, page, onPage, noun, columns, rowLabel, actions, onReorder, caption }: Props<T>) {
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [overIndex, setOverIndex] = useState<number | null>(null)
  const handles = useRef<(HTMLButtonElement | null)[]>([])
  const panel = useRef<HTMLDivElement>(null)
  const offset = (page - 1) * ROWS_PER_PAGE

  const openPage = (next: number) => {
    onPage(next)
    // Daftar kartu di ponsel panjang, jadi halaman baru dimulai lagi dari atas.
    if ((panel.current?.getBoundingClientRect().top ?? 0) < -200) panel.current?.scrollIntoView({ block: 'start' })
  }

  const move = (from: number, to: number, focus = false) => {
    if (!onReorder || from === to || to < 0 || to >= rows.length) return
    onReorder(moveItem(rows, from, to))
    if (!focus) return
    onPage(Math.floor(to / ROWS_PER_PAGE) + 1)
    requestAnimationFrame(() => handles.current[to]?.focus())
  }
  const endDrag = () => { setDragIndex(null); setOverIndex(null) }
  const rowClass = (index: number) => {
    if (dragIndex === index) return 'is-dragging'
    if (overIndex === index && dragIndex !== null) return dragIndex < index ? 'is-drop-after' : 'is-drop-before'
    return undefined
  }

  return (
    <div ref={panel} className={`table-panel${rows.length > ROWS_PER_PAGE ? ' is-paged' : ''}`}>
      <table className={`data-table${onReorder ? ' is-sortable' : ''}`}>
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            {onReorder && <th scope="col"><span className="sr-only">Urutan</span></th>}
            {columns.map(column => <th key={column.key} scope="col" className={column.className}>{column.label}</th>)}
            <th scope="col"><span className="sr-only">Tindakan</span></th>
          </tr>
        </thead>
        <tbody>
          {rows.slice(offset, offset + ROWS_PER_PAGE).map((row, position) => {
            const index = offset + position
            return <tr
              key={row.id}
              className={rowClass(index)}
              onDragOver={onReorder && dragIndex !== null ? event => { event.preventDefault(); setOverIndex(index) } : undefined}
              onDrop={onReorder ? event => { event.preventDefault(); if (dragIndex !== null) move(dragIndex, index); endDrag() } : undefined}
            >
              {onReorder && (
                <td className="cell-handle">
                  <button
                    ref={element => { handles.current[index] = element }}
                    type="button"
                    className="drag-handle"
                    draggable
                    onDragStart={event => {
                      setDragIndex(index)
                      event.dataTransfer.effectAllowed = 'move'
                      event.dataTransfer.setData('text/plain', String(row.id))
                      const tr = event.currentTarget.closest('tr')
                      if (tr) event.dataTransfer.setDragImage(tr, 16, 24)
                    }}
                    onDragEnd={endDrag}
                    onKeyDown={event => {
                      if (event.key === 'ArrowUp') { event.preventDefault(); move(index, index - 1, true) }
                      if (event.key === 'ArrowDown') { event.preventDefault(); move(index, index + 1, true) }
                    }}
                    title="Seret untuk mengubah urutan"
                    aria-label={`Ubah urutan ${rowLabel(row)}, posisi ${index + 1} dari ${rows.length}. Tekan panah atas atau bawah.`}
                  ><Icon name="grip" /></button>
                </td>
              )}
              {columns.map(column => (
                <td key={column.key} className={column.className} data-label={column.className?.includes('cell-title') ? undefined : column.label}>
                  {column.render(row)}
                </td>
              ))}
              <td className="cell-actions">{actions(row, index)}</td>
            </tr>
          })}
        </tbody>
      </table>
      <TablePager page={page} total={rows.length} noun={noun} onPage={openPage} />
    </div>
  )
}
