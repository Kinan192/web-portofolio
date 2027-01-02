import { useEffect, useId, useRef, useState } from 'react'
import { fieldErrors } from '@/lib/validation'
import { api, toast } from '../api'
import { capitalize, ConfirmDialog, Icon } from '../ui'
import { useAdminForm } from '../useAdminForm'
import { toFormValues, type ResourceConfig, type Row, type Values } from './config'
import { ResourceFields } from './ResourceFields'

/** Form tambah/ubah di panel samping, sehingga daftar di belakangnya tetap terlihat. */
export function ResourceSheet({ config, row, rows, onSaved, onClose }: {
  config: ResourceConfig
  row?: Row
  rows: Row[]
  onSaved: (row: Row) => void
  onClose: () => void
}) {
  const id = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  const { formRef, values, errors, saving, dirty, update, submit } = useAdminForm<Values>(toFormValues(config, row))
  const [confirmClose, setConfirmClose] = useState(false)

  useEffect(() => {
    dialog.current?.showModal()
    dialog.current?.querySelector<HTMLElement>('.sheet-body :is(input, select, textarea)')?.focus()
  }, [])
  const requestClose = () => (dirty ? setConfirmClose(true) : onClose())

  const save = () => {
    const parsed = config.schema.safeParse(values)
    return submit({
      problems: parsed.success ? {} : fieldErrors(parsed.error),
      request: () => (row
        ? api<Row>(`${config.endpoint}/${row.id}`, { method: 'PUT', body: values })
        : api<Row>(config.endpoint, { body: values })),
      onSaved: saved => {
        toast(`${capitalize(config.singular)} ${row ? 'disimpan' : 'ditambahkan'}`)
        onSaved(saved)
      },
    })
  }

  return (
    <dialog ref={dialog} className="admin-sheet" aria-labelledby={id} onCancel={event => { event.preventDefault(); requestClose() }}
      onPointerDown={event => { if (event.target === dialog.current) requestClose() }}>
      <form ref={formRef} onSubmit={event => { event.preventDefault(); save() }} noValidate>
        <header>
          <h2 id={id}>{row ? `Ubah ${config.singular}` : `Tambah ${config.singular}`}</h2>
          <button type="button" className="icon-button" aria-label="Tutup" onClick={requestClose}><Icon name="close" /></button>
        </header>
        <div className="sheet-body">
          <ResourceFields config={config} values={values} errors={errors} onChange={update}
            usedValues={name => new Set(rows.filter(item => item.id !== row?.id).map(item => item[name]))} />
        </div>
        <footer>
          <button type="button" className="button secondary" onClick={requestClose}>Batal</button>
          <button type="submit" className="button primary" disabled={saving}>{saving ? 'Menyimpan…' : 'Simpan'}</button>
        </footer>
      </form>
      <ConfirmDialog open={confirmClose} title="Tutup tanpa menyimpan?" message="Isian yang baru saja Anda ubah akan hilang." confirmLabel="Buang perubahan" cancelLabel="Lanjut mengisi"
        onConfirm={onClose} onCancel={() => setConfirmClose(false)} />
    </dialog>
  )
}
