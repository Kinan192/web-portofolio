import type { AdminMedia, AdminProject, CategoryOption } from '@/server/queries/admin'
import type { Status } from '@/lib/constants'
import { toMonth } from '@/lib/format'
import { fieldErrors, projectSchema, type ProjectInput } from '@/lib/validation'
import { api, toast, toastAfterNavigation } from '../api'
import LinkListField, { newLinkKey, type LinkItem } from '../fields/LinkListField'
import MarkdownEditor from '../fields/MarkdownEditor'
import MediaUpload from '../fields/MediaUpload'
import PreviewKindPicker, { type PreviewKind } from '../fields/PreviewKindPicker'
import StatusPicker from '../fields/StatusPicker'
import TechMultiSelect from '../fields/TechMultiSelect'
import { Icon, SaveBar, SelectField, TextField, Toggle } from '../ui'
import { useAdminForm } from '../useAdminForm'

type GalleryItem = { key: string; media: AdminMedia; caption: string }

const fromProject = (project?: AdminProject) => ({
  title: project?.title ?? '',
  categoryId: project?.categoryId ?? null,
  problem: project?.problem ?? '',
  contribution: project?.contribution ?? '',
  approach: project?.approach ?? '',
  result: project?.result ?? '',
  caseStudyMd: project?.caseStudyMd ?? '',
  previewKind: (project?.previewKind ?? 'forecast') as PreviewKind,
  thumbnail: project?.thumbnail ?? null,
  status: (project?.status ?? 'draft') as Status,
  isFeatured: project?.isFeatured ?? false,
  publishedMonth: toMonth(project?.publishedAt),
  technologies: project?.technologies ?? [],
  links: (project?.links.map(link => ({ ...link, key: newLinkKey() })) ?? []) as LinkItem[],
  gallery: (project?.media.map(item => ({ key: newLinkKey(), media: item.media, caption: item.caption ?? '' })) ?? []) as GalleryItem[],
})
type FormState = ReturnType<typeof fromProject>

const toPayload = ({ thumbnail, gallery, links, ...state }: FormState): ProjectInput => ({
  ...state,
  categoryId: state.categoryId as number,
  thumbnailMediaId: thumbnail?.id ?? null,
  links: links.map(({ type, label, url }) => ({ type, label, url })),
  media: gallery.map(item => ({ mediaId: item.media.id, caption: item.caption })),
})

/** Form proyek: isi di kiri, pengaturan tayang di kanan (FR-A02–A04, A07). */
export default function ProjectForm({ project, technologyOptions, categoryOptions, uploadReady }: {
  project?: AdminProject
  technologyOptions: string[]
  categoryOptions: CategoryOption[]
  uploadReady: boolean
}) {
  const { formRef, values, saved, errors, saving, dirty, update, submit, leaveTo } = useAdminForm(fromProject(project))
  const live = Boolean(project) && saved.status === 'published'

  const save = () => {
    const payload = toPayload(values)
    const parsed = projectSchema.safeParse(payload)
    return submit({
      problems: parsed.success ? {} : fieldErrors(parsed.error),
      request: () => (project
        ? api<{ id: number }>(`/api/admin/projects/${project.id}`, { method: 'PUT', body: payload })
        : api<{ id: number }>('/api/admin/projects', { body: payload })),
      onSaved: ({ id }) => {
        const message = values.status === saved.status && project ? 'Perubahan disimpan'
          : values.status === 'published' ? 'Proyek sudah tayang'
          : project ? 'Proyek disembunyikan dari situs' : 'Draf disimpan'
        if (project) { toast(message); return }
        toastAfterNavigation(message)
        leaveTo(`/admin/projects/${id}`)
      },
    })
  }

  const setGallery = (gallery: GalleryItem[]) => update({ gallery }, 'media')
  const patchGallery = (key: string, patch: Partial<GalleryItem>) => setGallery(values.gallery.map(item => (item.key === key ? { ...item, ...patch } : item)))
  const moveGallery = (index: number, delta: number) => {
    const next = [...values.gallery]
    const [item] = next.splice(index, 1)
    next.splice(index + delta, 0, item!)
    setGallery(next)
  }

  const saveLabel = values.status === 'published' && !live ? 'Simpan dan tayangkan' : values.status === 'draft' && !live ? 'Simpan draf' : 'Simpan perubahan'

  return (
    <form ref={formRef} className="admin-form" onSubmit={event => { event.preventDefault(); save() }} noValidate>
      <div className="form-columns">
        <div className="form-main">
          <section className="form-section">
            <h2>Isi utama</h2>
            <TextField label="Judul" value={values.title} error={errors.title} maxLength={120} onChange={title => update({ title })} />
            <TextField label="Masalah yang diselesaikan" multiline value={values.problem} error={errors.problem} maxLength={200}
              help="Satu atau dua kalimat. Tampil di kartu proyek." onChange={problem => update({ problem })} />
            <div className="form-grid">
              <TextField label="Kontribusi Anda" optional multiline value={values.contribution} error={errors.contribution} onChange={contribution => update({ contribution })} />
              <TextField label="Pendekatan" optional multiline value={values.approach} error={errors.approach} onChange={approach => update({ approach })} />
            </div>
            <TextField label="Hasil utama" optional value={values.result} error={errors.result} maxLength={120} placeholder="Akurasi 92% pada 10.000 data uji"
              help="Tampil di beranda dan halaman detail." onChange={result => update({ result })} />
          </section>

          <section className="form-section">
            <h2>Case study</h2>
            <MarkdownEditor label="Cerita lengkap proyek" value={values.caseStudyMd} error={errors.caseStudyMd} onChange={caseStudyMd => update({ caseStudyMd })}
              placeholder={'## Latar belakang\n\n## Proses\n\n## Hasil'} />
          </section>

          <section className="form-section">
            <h2>Teknologi dan tautan</h2>
            <TechMultiSelect value={values.technologies} onChange={technologies => update({ technologies })} options={technologyOptions} error={errors.technologies} />
            <LinkListField value={values.links} onChange={links => update({ links })} errors={errors} />
          </section>

          <section className="form-section">
            <h2>Gambar</h2>
            <MediaUpload label="Gambar utama" hint="Tampil di kartu dan bagian atas halaman detail." folder="projects" value={values.thumbnail} error={errors.thumbnailMediaId} uploadReady={uploadReady}
              onChange={thumbnail => update({ thumbnail, ...(thumbnail && !values.thumbnail ? { previewKind: 'image' as const } : {}), ...(!thumbnail && values.previewKind === 'image' ? { previewKind: 'forecast' as const } : {}) }, 'thumbnailMediaId')} />
            <PreviewKindPicker value={values.previewKind} onChange={previewKind => update({ previewKind })} thumbnailUrl={values.thumbnail?.url} />
            <div className="field">
              <span className="field-label">Galeri</span>
              {values.gallery.map((item, index) => (
                <MediaUpload key={item.key} label={`Gambar ${index + 1}`} folder="gallery" value={item.media} error={errors[`media.${index}`]} uploadReady={uploadReady}
                  onChange={media => (media ? patchGallery(item.key, { media }) : setGallery(values.gallery.filter(current => current.key !== item.key)))}
                  extra={<TextField label="Keterangan" optional value={item.caption} maxLength={300} onChange={caption => patchGallery(item.key, { caption })} />}
                  actions={values.gallery.length > 1 && <>
                    <button type="button" className="icon-button" onClick={() => moveGallery(index, -1)} disabled={index === 0} aria-label={`Naikkan gambar ${index + 1}`}><Icon name="up" size={16} /></button>
                    <button type="button" className="icon-button" onClick={() => moveGallery(index, 1)} disabled={index === values.gallery.length - 1} aria-label={`Turunkan gambar ${index + 1}`}><Icon name="down" size={16} /></button>
                  </>} />
              ))}
              <MediaUpload label="Tambah gambar galeri" hideLabel folder="gallery" value={null} uploadReady={uploadReady}
                onChange={media => { if (media) setGallery([...values.gallery, { key: newLinkKey(), media, caption: '' }]) }} />
            </div>
          </section>
        </div>

        <aside className="form-side" aria-label="Pengaturan tayang">
          <section className="form-section">
            <h2>Tayang</h2>
            <StatusPicker value={values.status} onChange={status => update({ status })} />
            <Toggle label="Proyek unggulan" help="Tampil di Work Gallery beranda." checked={values.isFeatured} onChange={isFeatured => update({ isFeatured })} />
          </section>
          <section className="form-section">
            <h2>Info</h2>
            <TextField label="Kapan dibuat" type="month" value={values.publishedMonth} error={errors.publishedMonth} onChange={publishedMonth => update({ publishedMonth })}
              help="Bulan dan tahun ini tampil di kartu dan halaman proyek. Kalau kosong, dipakai tanggal tayangnya." />
            <SelectField label="Kategori" value={values.categoryId === null ? '' : String(values.categoryId)} error={errors.categoryId}
              options={[{ value: '', label: 'Pilih kategori', disabled: true }, ...categoryOptions.map(option => ({ value: String(option.id), label: option.name }))]}
              onChange={value => update({ categoryId: Number(value) })}
              help={<a href="/admin/categories" target="_blank" rel="noopener noreferrer">Kelola kategori</a>} />
          </section>
        </aside>
      </div>

      <SaveBar dirty={dirty} saving={saving} isNew={!project} label={saveLabel}>
        {project && (live
          ? <a className="button ghost" href={`/projects/${project.slug}`} target="_blank" rel="noopener noreferrer">Lihat di situs <Icon name="external" size={14} /></a>
          : <a className="button ghost" href={`/admin/projects/${project.id}/preview`} target="_blank" rel="noopener noreferrer">Pratinjau <Icon name="external" size={14} /></a>)}
      </SaveBar>
    </form>
  )
}
