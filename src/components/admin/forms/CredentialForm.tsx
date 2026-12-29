import { useMemo, useState } from 'react'
import { fieldErrors } from '@/lib/validation'
import { api, ApiFailure, errorMessage, toast, toastAfterNavigation } from '../api'
import { RESOURCES, toFormValues, type Row } from '../resources/config'
import { ResourceFields } from '../resources/ResourceFields'
import { ConfirmDialog } from '../ui'
import Arrow from '@/components/ui/Arrow'

/** Form kredensial di halaman sendiri (/admin/credentials/new dan /admin/credentials/[id]). */
export default function CredentialForm({ credential, categoryOptions }: { credential?: Row; categoryOptions: { id: number; name: string }[] }) {
  const config = RESOURCES.credentials
  const [saved, setSaved] = useState(() => toFormValues(config, credential))
  const [values, setValues] = useState(saved)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const dirty = useMemo(() => JSON.stringify(values) !== JSON.stringify(saved), [values, saved])

  async function save() {
    const parsed = config.schema.safeParse(values)
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error))
      toast('Kredensial belum disimpan: periksa isian form', 'error')
      return
    }
    setErrors({})
    setSaving(true)
    try {
      if (credential) {
        await api(`/api/admin/credentials/${credential.id}`, { method: 'PUT', body: values })
        setSaved(values)
        toast('Kredensial disimpan')
      } else {
        const created = await api<Row>('/api/admin/credentials', { body: values })
        toastAfterNavigation('Kredensial ditambahkan')
        window.location.href = `/admin/credentials/${created.id}`
      }
    } catch (error) {
      if (error instanceof ApiFailure) setErrors(error.fields)
      toast(`Gagal menyimpan: ${errorMessage(error)}`, 'error')
    } finally {
      setSaving(false)
    }
  }

  async function remove() {
    if (!credential) return
    setDeleting(true)
    try {
      await api(`/api/admin/credentials/${credential.id}`, { method: 'DELETE' })
      toastAfterNavigation('Kredensial dihapus')
      window.location.href = '/admin/credentials'
    } catch (error) {
      toast(errorMessage(error), 'error')
      setDeleting(false)
    }
  }

  const publicPath = credential && saved.status === 'published' && saved.summary ? `/certifications/${String(saved.slug)}` : null

  return (
    <form className="admin-form" onSubmit={event => { event.preventDefault(); save() }} noValidate>
      <section className="form-section">
        <h2>Detail kredensial</h2>
        <ResourceFields config={config} values={values} onChange={setValues} errors={errors} isNew={!credential} categoryOptions={categoryOptions} />
      </section>
      <div className="save-bar">
        <span className={`save-bar-status${dirty ? ' is-dirty' : ''}`} role="status">{dirty ? 'Perubahan belum disimpan' : credential ? 'Semua perubahan tersimpan' : 'Kredensial baru'}</span>
        <div className="save-bar-actions">
          {publicPath && <a className="button ghost" href={publicPath} target="_blank" rel="noopener noreferrer">Lihat di situs <Arrow dir="up-right" /></a>}
          {credential && <button type="button" className="button ghost" onClick={() => setConfirmDelete(true)}>Hapus</button>}
          <button type="submit" className="button primary" disabled={saving}>{saving ? 'Menyimpan…' : 'Simpan'}</button>
        </div>
      </div>
      <ConfirmDialog
        open={confirmDelete}
        title="Hapus kredensial?"
        message={`"${String(saved.title)}" akan dihapus permanen.`}
        busy={deleting}
        onConfirm={remove}
        onCancel={() => setConfirmDelete(false)}
      />
    </form>
  )
}
