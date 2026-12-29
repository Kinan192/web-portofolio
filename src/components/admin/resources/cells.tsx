import type { Status } from '@/lib/constants'
import { StatusBadge } from '../ui'
import type { ColumnDef, Row } from './config'

/** Isi sel tabel berdasarkan format kolom di konfigurasi resource. */
export function formatCell(row: Row, column: ColumnDef) {
  const value = row[column.key]
  if (column.format === 'title') {
    return <><strong>{String(value ?? '')}</strong>{column.sub && row[column.sub] ? <small>{String(row[column.sub])}</small> : null}</>
  }
  if (column.format === 'bool') return value ? 'Ya' : 'Tidak'
  if (column.format === 'status') return <StatusBadge status={value as Status} />
  return value === null || value === undefined || value === '' ? '—' : String(value)
}
