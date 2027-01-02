import type { ReactNode } from 'react'
import { STATUS, STATUS_LABELS, type Status } from '@/lib/constants'
import { Icon } from '../ui'
import { NO_CATEGORY, type StatusFilter } from './useListView'

/** Cari, saring status, dan tombol tambah di atas tabel. */
export function TableToolbar({ query, onQuery, placeholder, status, onStatus, statusCounts, children }: {
  query?: string
  onQuery?: (value: string) => void
  placeholder?: string
  status?: StatusFilter
  onStatus?: (value: StatusFilter) => void
  statusCounts?: Record<StatusFilter, number>
  children: ReactNode
}) {
  return (
    <div className="table-toolbar">
      {onQuery && (
        <label className="search-box">
          <Icon name="search" size={16} />
          <span className="sr-only">{placeholder}</span>
          <input type="search" placeholder={placeholder} value={query} onChange={event => onQuery(event.target.value)} />
        </label>
      )}
      {onStatus && statusCounts && (
        <div className="segmented" role="group" aria-label="Saring status">
          {(['all', ...STATUS] as const).filter(value => value === 'all' || statusCounts[value] > 0 || value === status).map(value => (
            <button key={value} type="button" aria-pressed={status === value} onClick={() => onStatus(value)}>
              {value === 'all' ? 'Semua' : STATUS_LABELS[value]} <small>{statusCounts[value]}</small>
            </button>
          ))}
        </div>
      )}
      <div className="table-toolbar-end">{children}</div>
    </div>
  )
}

/** Badge kategori di bawah bar cari. Menekan badge yang aktif mematikannya lagi. */
export function CategoryFilter({ categories, value, onChange }: { categories: { name: string; count: number }[]; value: string; onChange: (value: string) => void }) {
  if (categories.length < 2) return null
  return (
    <div className="category-filter" role="group" aria-label="Saring kategori">
      <button type="button" aria-pressed={!value} onClick={() => onChange('')}>Semua kategori</button>
      {categories.map(({ name, count }) => (
        <button key={name} type="button" aria-pressed={value === name} onClick={() => onChange(value === name ? '' : name)}>
          {name === NO_CATEGORY ? 'Tanpa kategori' : name} <small>{count}</small>
        </button>
      ))}
    </div>
  )
}

export function countStatuses(rows: readonly { [key: string]: unknown }[]): Record<StatusFilter, number> {
  const counts = { all: rows.length, draft: 0, published: 0 }
  for (const row of rows) counts[row.status as Status] += 1
  return counts
}
