import { useEffect, useRef, useState } from 'react'
import { fieldErrors } from '@/lib/validation'
import { api, ApiFailure, errorMessage, toast } from '../api'
import DataTable, { type Column } from '../tables/DataTable'
import { formatCell } from './cells'
import { RESOURCES, toFormValues, type ResourceKey, type Row } from './config'
import { ResourceFields } from './ResourceFields'
import { ConfirmDialog, EmptyState } from '../ui'

/** Daftar + form (dialog) untuk sosial, timeline, teknologi, skill; daftar untuk kredensial. */
export default function ResourceManager({ resource, initialRows }: { resource: ResourceKey; initialRows: Row[] }) {
  const config = RESOURCES[resource]
  const pageHref = 'pageHref' in config ? config.pageHref : undefined
  const [rows, setRows] = useState(initialRows)
  const [editing, setEditing] = useState<{ row?: Row; values: Record<string, unknown> } | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<Row | null>(null)
  const [deleting, setDeleting] = useState(false)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const label = (row: Row) => String(row[config.columns[0]!.key] ?? `#${row.id}`)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (editing && !dialog.open) dialog.showModal()
    if (!editing && dialog.open) dialog.close()
  }, [editing])

  const openForm = (row?: Row) => {
    setErrors({})
    setEditing({ row, values: toFormValues(config, row) })
  }

  async function save() {
    if (!editing) return
    const parsed = config.schema.safeParse(editing.values)
    if (!parsed.success) { setErrors(fieldErrors(parsed.error)); return }
    setSaving(true)
    try {
      if (editing.row) {
        const updated = await api<Row>(`${config.endpoint}/${editing.row.id}`, { method: 'PUT', body: editing.values })
        setRows(current => current.map(row => (row.id === updated.id ? updated : row)))
        toast(`${capitalize(config.singular)} disimpan`)
      } else {
        const created = await api<Row>(config.endpoint, { body: editing.values })
        setRows(current => [...current, created])
        toast(`${capitalize(config.singular)} ditambahkan`)
      }
      setEditing(null)
    } catch (error) {
      if (error instanceof ApiFailure) setErrors(error.fields)
      toast(`Gagal menyimpan: ${errorMessage(error)}`, 'error')
    } finally {
      setSaving(false)
    }
  }

  async function saveOrder(next: Row[]) {
    const previous = rows
    const ordered = next.map((row, sortOrder) => ({ ...row, sortOrder }))
    setRows(ordered)
    try {
      await api(`${config.endpoint}/reorder`, { method: 'PATCH', body: ordered.map(({ id }, sortOrder) => ({ id, sortOrder })) })
      toast('Urutan disimpan')
    } catch (error) {
      setRows(previous)
      toast(errorMessage(error), 'error')
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return
    setDeleting(true)
    try {
      await api(`${config.endpoint}/${pendingDelete.id}`, { method: 'DELETE' })
      setRows(current => current.filter(row => row.id !== pendingDelete.id))
      toast(`"${label(pendingDelete)}" dihapus`)
      setPendingDelete(null)
    } catch (error) {
      toast(errorMessage(error), 'error')
    } finally {
      setDeleting(false)
    }
  }

  const columns: Column<Row>[] = [
    ...config.columns.map(column => ({
      key: column.key,
      label: column.label,
      className: column.format === 'title' ? 'cell-title' : column.format === 'text' ? 'cell-muted' : undefined,
      render: (row: Row) => formatCell(row, column),
    })),
    {
      key: 'actions',
      label: 'Aksi',
      className: 'cell-actions',
      render: row => <>
        {pageHref
          ? <a className="button secondary small" href={`${pageHref}/${row.id}`}>Ubah</a>
          : <button type="button" className="button secondary small" onClick={() => openForm(row)}>Ubah</button>}
        <button type="button" className="button ghost small" onClick={() => setPendingDelete(row)}>Hapus</button>
      </>,
    },
  ]

  const addButton = pageHref
    ? <a className="button primary" href={`${pageHref}/new`}>Tambah {config.singular}</a>
    : <button type="button" className="button primary" onClick={() => openForm()}>Tambah {config.singular}</button>

  return (
    <>
      {rows.length ? (
        <>
          <div className="table-toolbar" style={{ justifyContent: 'flex-end' }}>{addButton}</div>
          <DataTable caption={`Daftar ${config.singular}`} rows={rows} columns={columns} rowLabel={label} onReorder={saveOrder} />
          <p className="table-hint">Seret handle ⠿ atau fokuskan lalu tekan panah atas/bawah untuk mengubah urutan tampil.</p>
        </>
      ) : <EmptyState message={config.emptyMessage} action={addButton} />}

      {!pageHref && (
        <dialog ref={dialogRef} className="admin-dialog is-wide" aria-labelledby={`${resource}-dialog-title`} onCancel={event => { event.preventDefault(); setEditing(null) }}>
          {editing && (
            <form onSubmit={event => { event.preventDefault(); save() }} noValidate>
              <h2 id={`${resource}-dialog-title`}>{editing.row ? `Ubah ${config.singular}` : `Tambah ${config.singular}`}</h2>
              <ResourceFields config={config} values={editing.values} errors={errors} isNew={!editing.row}
                onChange={values => setEditing(current => (current ? { ...current, values } : current))} />
              <div className="dialog-actions">
                <button type="button" className="button secondary" onClick={() => setEditing(null)}>Batal</button>
                <button type="submit" className="button primary" disabled={saving}>{saving ? 'Menyimpan…' : 'Simpan'}</button>
              </div>
            </form>
          )}
        </dialog>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={`Hapus ${config.singular}?`}
        message={pendingDelete ? `"${label(pendingDelete)}" akan dihapus permanen.` : ''}
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </>
  )
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)
