import type { ReactNode } from 'react'

/** Bar simpan yang menempel di bawah layar pada semua form satu halaman. */
export function SaveBar({ dirty, saving, isNew = false, label = 'Simpan', children }: {
  dirty: boolean
  saving: boolean
  isNew?: boolean
  label?: string
  /** Tindakan tambahan di kiri tombol simpan. */
  children?: ReactNode
}) {
  return (
    <div className="save-bar">
      <span className={`save-bar-status${dirty ? ' is-dirty' : ''}`} role="status">
        {dirty ? 'Ada perubahan yang belum disimpan' : isNew ? 'Belum diisi' : 'Semua tersimpan'}
      </span>
      <div className="save-bar-actions">
        {children}
        <button type="submit" className="button primary" disabled={saving || (!dirty && !isNew)} title="Ctrl + S">{saving ? 'Menyimpan…' : label}</button>
      </div>
    </div>
  )
}
