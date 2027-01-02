import { useState } from 'react'
import type { Status } from '@/lib/constants'
import { fieldErrors } from '@/lib/validation'
import type { AdminMedia } from '@/server/queries/admin'
import { api, errorMessage, toast, toastAfterNavigation } from '../api'
import MediaUpload from '../fields/MediaUpload'
import StatusPicker from '../fields/StatusPicker'
import { RESOURCES, toFormValues, type Row, type Values } from '../resources/config'
import { ResourceFields } from '../resources/ResourceFields'
import { ConfirmDialog, Icon, SaveBar } from '../ui'
import { useAdminForm } from '../useAdminForm'

const config = RESOURCES.credentials
/** Isian di kolom kanan; sisanya di kolom utama. */
const SIDE_FIELDS = ['issuedMonth', 'issuedYear', 'categoryId']
const mainConfig = { ...config, fields: config.fields.filter(field => !SIDE_FIELDS.includes(field.name)) }
const sideConfig = { ...config, fields: config.fields.filter(field => SIDE_FIELDS.includes(field.name)) }

/** Form sertifikat di halaman sendiri (/admin/credentials/new dan /admin/credentials/[id]). */
export default function CredentialForm({ credential, categoryOptions, uploadReady }: { credential?: Row; categoryOptions: { id: number; name: string }[]; uploadReady: boolean }) {
  const { formRef, values, saved, errors, saving, dirty, update, submit, leaveTo } = useAdminForm<Values>(toFormValues(config, credential))
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const image = values.image as AdminMedia | null
  const live = Boolean(credential) && saved.status === 'published'

  const save = () => {
    const { image: _image, ...rest } = values
    const body = { ...rest, imageMediaId: image?.id ?? null }
    const parsed = config.schema.safeParse(body)
    return submit({
      problems: parsed.success ? {} : fieldErrors(parsed.error),
      request: () => (credential
        ? api<Row>(`${config.endpoint}/${credential.id}`, { method: 'PUT', body })
        : api<Row>(config.endpoint, { body })),
      onSaved: row => {
        if (credential) { toast('Sertifikat disimpan'); return }
        toastAfterNavigation('Sertifikat ditambahkan')
        leaveTo(`${config.pageHref}/${row.id}`)
      },
    })
  }

  async function remove() {
    if (!credential) return
    setDeleting(true)
    try {
      await api(`${config.endpoint}/${credential.id}`, { method: 'DELETE' })
      toastAfterNavigation('Sertifikat dihapus')
      leaveTo(config.pageHref!)
    } catch (error) {
      toast(errorMessage(error), 'error')
      setDeleting(false)
    }
  }

  return (
    <form ref={formRef} className="admin-form" onSubmit={event => { event.preventDefault(); save() }} noValidate>
      <div className="form-columns">
        <div className="form-main">
          <section className="form-section">
            <h2>Isi utama</h2>
            <MediaUpload label="Gambar sertifikat" hint="Opsional. Tampil di beranda, daftar, dan halaman sertifikat." folder="credentials" acceptPdf value={image} error={errors.imageMediaId} uploadReady={uploadReady}
              onChange={next => update({ image: next }, 'imageMediaId')} />
            <ResourceFields config={mainConfig} values={values} onChange={update} errors={errors} />
          </section>
        </div>
        <aside className="form-side" aria-label="Pengaturan tayang">
          <section className="form-section">
            <h2>Tayang</h2>
            <StatusPicker value={values.status as Status} onChange={status => update({ status })} />
          </section>
          <section className="form-section">
            <h2>Info</h2>
            <ResourceFields config={sideConfig} values={values} onChange={update} errors={errors} categoryOptions={categoryOptions} />
          </section>
        </aside>
      </div>
      <SaveBar dirty={dirty} saving={saving} isNew={!credential}>
        {credential && <button type="button" className="button ghost is-danger" onClick={() => setConfirmDelete(true)}>Hapus</button>}
        {live && <a className="button ghost" href={`/certifications/${String(credential?.slug)}`} target="_blank" rel="noopener noreferrer">Lihat di situs <Icon name="external" size={14} /></a>}
      </SaveBar>
      <ConfirmDialog open={confirmDelete} title="Hapus sertifikat?" message={`"${String(saved.title)}" akan dihapus permanen.`} busy={deleting} onConfirm={remove} onCancel={() => setConfirmDelete(false)} />
    </form>
  )
}
