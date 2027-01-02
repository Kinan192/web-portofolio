import type { Status } from '@/lib/constants'
import { toTool } from '@/lib/techIcons'
import { Icon, StatusBadge, Toggle } from '../ui'
import type { ColumnDef, Row } from './config'

/** Isi sel tabel berdasarkan format kolom di konfigurasi. */
export function formatCell(row: Row, column: ColumnDef, { open, href, toggle }: {
  /** Klik judul membuka form (halaman lewat `href`, selain itu panel). */
  open: () => void
  href?: string
  toggle: (key: string, value: boolean) => void
}) {
  const value = row[column.key]
  switch (column.format) {
    case 'title': {
      const sub = column.sub ? row[column.sub] : null
      const icon = column.icon ? toTool(String(value ?? ''), row[column.icon] as string | null).icon : null
      const content = <>
        {column.icon && <span className="cell-thumb is-icon">{icon ? <img src={icon} alt="" loading="lazy" /> : '—'}</span>}
        {column.image && <span className="cell-thumb">{row[column.image] ? <img src={String(row[column.image])} alt="" loading="lazy" /> : <Icon name="certificate" />}</span>}
        <span><strong>{String(value ?? '')}</strong>{sub ? <small>{String(sub)}</small> : null}</span>
      </>
      return href ? <a className="cell-item" href={href}>{content}</a> : <button type="button" className="cell-item" onClick={open}>{content}</button>
    }
    case 'toggle':
      return <Toggle hideLabel label={column.label} checked={Boolean(value)} onChange={next => toggle(column.key, next)} />
    case 'status':
      return <StatusBadge status={value as Status} />
    case 'usage': {
      const usage = Object.entries(column.units).filter(([key]) => Number(row[key] ?? 0) > 0).map(([key, unit]) => `${row[key]} ${unit}`)
      return usage.join(', ') || 'Belum dipakai'
    }
    default:
      return value === null || value === undefined || value === '' ? '—' : String(value)
  }
}
