import { useMemo, useState } from 'react'
import type { AdminMedia, AdminProject, CategoryOption } from '@/server/queries/admin'
import { fieldErrors, projectSchema, type ProjectInput } from '@/lib/validation'
import { slugify } from '@/lib/slug'
import { api, ApiFailure, errorMessage, toast, toastAfterNavigation } from '../api'
import LinkListField, { newLinkKey, type LinkItem } from '../fields/LinkListField'
import MarkdownEditor from '../fields/MarkdownEditor'
import MediaUpload from '../fields/MediaUpload'
import PreviewKindPicker, { type PreviewKind } from '../fields/PreviewKindPicker'
import SlugField from '../fields/SlugField'
import TechMultiSelect from '../fields/TechMultiSelect'
import type { Status } from '@/lib/constants'
import { ConfirmDialog, StatusBadge, TextField, Toggle } from '../ui'
import Arrow from '@/components/ui/Arrow'

type GalleryItem = { key: string; media: AdminMedia; caption: string }
type FormState = {
  title: string
  slug: string
  categoryId: number | null
  problem: string
  contribution: string
  approach: string
  result: string
  caseStudyMd: string
  previewKind: PreviewKind
  thumbnail: AdminMedia | null
  isFeatured: boolean
  technologies: string[]
  links: LinkItem[]
  gallery: GalleryItem[]
}

const fromProject = (project?: AdminProject): FormState => ({
  title: project?.title ?? '',
  slug: project?.slug ?? '',
  categoryId: project?.categoryId ?? null,
  problem: project?.problem ?? '',
  contribution: project?.contribution ?? '',
  approach: project?.approach ?? '',
  result: project?.result ?? '',
  caseStudyMd: project?.caseStudyMd ?? '',
  previewKind: project?.previewKind ?? 'forecast',
  thumbnail: project?.thumbnail ?? null,
  isFeatured: project?.isFeatured ?? false,
  technologies: project?.technologies ?? [],
  links: project?.links.map(link => ({ ...link, key: newLinkKey() })) ?? [],
  gallery: project?.media.map(item => ({ key: newLinkKey(), media: item.media, caption: item.caption ?? '' })) ?? [],
})

const toPayload = (state: FormState, status: Status): ProjectInput => ({
  slug: state.slug,
  title: state.title,
  categoryId: state.categoryId as number,
  problem: state.problem,
  contribution: state.contribution,
  approach: state.approach,
  result: state.result,
  caseStudyMd: state.caseStudyMd,
  previewKind: state.previewKind,
  thumbnailMediaId: state.thumbnail?.id ?? null,
  status,
  isFeatured: state.isFeatured,
  technologies: state.technologies,
  links: state.links.map(({ type, label, url }) => ({ type, label, url })),
  media: state.gallery.map(item => ({ mediaId: item.media.id, caption: item.caption })),
})

/** Form proyek: info utama, case study, tautan, media, teknologi, status (FR-A02–A04, A07). */
export default function ProjectForm({ project, technologyOptions, categoryOptions }: {
  project?: AdminProject
  technologyOptions: string[]
  categoryOptions: CategoryOption[]
}) {
  const [saved, setSaved] = useState(() => fromProject(project))
  const [state, setState] = useState(saved)
  const [status, setStatus] = useState<Status>(project?.status ?? 'draft')
  const [slug, setSlug] = useState(project?.slug ?? '')
  const [slugTouched, setSlugTouched] = useState(Boolean(project))
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState<Status | null>(null)
  const [confirmArchive, setConfirmArchive] = useState(false)
  const dirty = useMemo(() => JSON.stringify(state) !== JSON.stringify(saved), [state, saved])

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setState(current => {
      const next = { ...current, [key]: value }
      // Slug otomatis dari judul selama belum diedit manual.
      if (key === 'title' && !slugTouched) next.slug = slugify(String(value))
      return next
    })
  }

  async function save(nextStatus: Status) {
    setFormError(null)
    const payload = toPayload(state, nextStatus)
    const parsed = projectSchema.safeParse(payload)
    const clientErrors = parsed.success ? {} : fieldErrors(parsed.error)
    // Gambar wajib punya alt, kecuali ditandai dekoratif ('').
    if (state.thumbnail && state.thumbnail.alt === null) clientErrors.thumbnailMediaId = 'Isi teks alternatif thumbnail atau tandai dekoratif'
    state.gallery.forEach((item, index) => {
      if (item.media.alt === null) clientErrors[`media.${index}`] = 'Isi teks alternatif atau tandai dekoratif'
    })
    if (Object.keys(clientErrors).length) {
      setErrors(clientErrors)
      setFormError('Periksa kembali isian yang ditandai.')
      toast('Proyek belum disimpan: periksa isian form', 'error')
      return
    }

    setErrors({})
    setSaving(nextStatus)
    try {
      if (project) {
        await api(`/api/admin/projects/${project.id}`, { method: 'PUT', body: payload })
        setSaved(state)
        setStatus(nextStatus)
        setSlug(state.slug)
        toast(nextStatus === 'published' ? 'Proyek dipublikasikan' : nextStatus === 'archived' ? 'Proyek diarsipkan' : 'Draft disimpan')
      } else {
        const created = await api<{ id: number }>('/api/admin/projects', { body: payload })
        toastAfterNavigation(nextStatus === 'published' ? 'Proyek dibuat dan dipublikasikan' : 'Draft proyek dibuat')
        window.location.href = `/admin/projects/${created.id}`
      }
    } catch (error) {
      if (error instanceof ApiFailure) setErrors(error.fields)
      setFormError(errorMessage(error))
      toast(`Gagal menyimpan: ${errorMessage(error)}`, 'error')
    } finally {
      setSaving(null)
      setConfirmArchive(false)
    }
  }

  const moveGallery = (index: number, delta: number) => {
    const next = [...state.gallery]
    const target = index + delta
    if (target < 0 || target >= next.length) return
    ;[next[index], next[target]] = [next[target]!, next[index]!]
    set('gallery', next)
  }

  return (
    <form className="admin-form" onSubmit={event => { event.preventDefault(); save(status === 'archived' ? 'draft' : status) }} noValidate>
      {formError && <div className="form-error" role="alert">{formError}</div>}

      <section className="form-section">
        <h2>Info utama</h2>
        <div className="form-grid">
          <TextField className="span-2" label="Judul" value={state.title} onChange={value => set('title', value)} error={errors.title} maxLength={120} required />
          <div className="span-2">
            <SlugField value={state.slug} source={state.title} prefix="/projects/" error={errors.slug}
              onChange={value => { setSlugTouched(true); set('slug', value) }} />
          </div>
          <div className={`field${errors.categoryId ? ' has-error' : ''}`}>
            <label htmlFor="project-category">Kategori</label>
            <select id="project-category" value={state.categoryId ?? ''} onChange={event => set('categoryId', event.target.value ? Number(event.target.value) : null)}
              aria-invalid={errors.categoryId ? true : undefined} aria-describedby={errors.categoryId ? 'project-category-error' : 'project-category-help'}>
              <option value="" disabled>Pilih kategori</option>
              {categoryOptions.map(option => <option key={option.id} value={option.id}>{option.name}</option>)}
            </select>
            <p className="field-help" id="project-category-help">Daftar yang sama dipakai sertifikat. Kelola di <a href="/admin/categories" style={{ textDecoration: 'underline' }}>Kategori</a>.</p>
            {errors.categoryId && <p className="field-error" id="project-category-error">{errors.categoryId}</p>}
          </div>
          <div style={{ alignSelf: 'end' }}>
            <Toggle label="Featured (tampil di Work Gallery, maks. 6)" checked={state.isFeatured} onChange={value => set('isFeatured', value)} />
          </div>
          <TextField className="span-2" label="Ringkasan masalah" multiline value={state.problem} onChange={value => set('problem', value)} error={errors.problem}
            maxLength={200} help={`Tampil di kartu proyek. ${state.problem.length}/200 karakter.`} />
          <TextField label="Kontribusi" multiline value={state.contribution} onChange={value => set('contribution', value)} error={errors.contribution} />
          <TextField label="Pendekatan" multiline value={state.approach} onChange={value => set('approach', value)} error={errors.approach} />
          <TextField className="span-2" label="Hasil utama" value={state.result} onChange={value => set('result', value)} error={errors.result}
            maxLength={120} help="Satu hasil nyata, misalnya akurasi model atau jumlah data yang diolah. Tampil di Work Gallery; kosongkan bila belum ada." />
        </div>
      </section>

      <section className="form-section">
        <h2>Case study</h2>
        <MarkdownEditor label="Isi case study (Markdown)" value={state.caseStudyMd} onChange={value => set('caseStudyMd', value)} error={errors.caseStudyMd} />
      </section>

      <section className="form-section">
        <h2>Teknologi &amp; tautan</h2>
        <TechMultiSelect value={state.technologies} onChange={value => set('technologies', value)} options={technologyOptions} error={errors.technologies} />
        <LinkListField value={state.links} onChange={value => set('links', value)} errors={errors} />
      </section>

      <section className="form-section">
        <h2>Kartu &amp; media</h2>
        <PreviewKindPicker value={state.previewKind} onChange={value => set('previewKind', value)} thumbnailUrl={state.thumbnail?.url} />
        <MediaUpload label={state.previewKind === 'image' ? 'Thumbnail (wajib untuk pratinjau gambar)' : 'Thumbnail'} folder="projects"
          value={state.thumbnail} onChange={media => set('thumbnail', media)} error={errors.thumbnailMediaId} />
        <div className="field">
          <span className="field-label">Galeri</span>
          <div className="gallery-items">
            {state.gallery.map((item, index) => (
              <MediaUpload key={item.key} label={`Gambar ${index + 1}`} folder="gallery" value={item.media} error={errors[`media.${index}`]}
                onChange={media => set('gallery', media
                  ? state.gallery.map(current => current.key === item.key ? { ...current, media } : current)
                  : state.gallery.filter(current => current.key !== item.key))}
                extra={<>
                  <div className="field">
                    <label htmlFor={`caption-${item.key}`}>Caption</label>
                    <input id={`caption-${item.key}`} value={item.caption} maxLength={300}
                      onChange={event => set('gallery', state.gallery.map(current => current.key === item.key ? { ...current, caption: event.target.value } : current))} />
                  </div>
                  <div className="media-preview-actions">
                    <button type="button" className="button ghost small" onClick={() => moveGallery(index, -1)} disabled={index === 0} aria-label={`Naikkan gambar ${index + 1}`}><Arrow dir="up" /> Naik</button>
                    <button type="button" className="button ghost small" onClick={() => moveGallery(index, 1)} disabled={index === state.gallery.length - 1} aria-label={`Turunkan gambar ${index + 1}`}><Arrow dir="down" /> Turun</button>
                  </div>
                </>}
              />
            ))}
            <MediaUpload label="Tambah gambar galeri" folder="gallery" value={null}
              onChange={media => { if (media) set('gallery', [...state.gallery, { key: newLinkKey(), media, caption: '' }]) }} />
          </div>
        </div>
      </section>

      <div className="save-bar">
        <span className={`save-bar-status${dirty ? ' is-dirty' : ''}`} role="status">
          {project && <StatusBadge status={status} />}{' '}
          {dirty ? 'Perubahan belum disimpan' : project ? 'Semua perubahan tersimpan' : 'Proyek baru'}
        </span>
        <div className="save-bar-actions">
          {project && status === 'published' && <a className="button ghost" href={`/projects/${slug}`} target="_blank" rel="noopener noreferrer">Lihat di situs <Arrow dir="up-right" /></a>}
          {project && status !== 'published' && <a className="button ghost" href={`/admin/projects/${project.id}/preview`} target="_blank" rel="noopener noreferrer">Pratinjau <Arrow dir="up-right" /></a>}
          {project && status !== 'archived' && <button type="button" className="button ghost" onClick={() => setConfirmArchive(true)} disabled={Boolean(saving)}>Arsipkan</button>}
          <button type="button" className="button secondary" onClick={() => save('draft')} disabled={Boolean(saving)}>{saving === 'draft' ? 'Menyimpan…' : 'Simpan draft'}</button>
          <button type="button" className="button primary" onClick={() => save('published')} disabled={Boolean(saving)}>{saving === 'published' ? 'Menyimpan…' : 'Publish'}</button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmArchive}
        title="Arsipkan proyek?"
        message="Proyek yang diarsipkan tidak tampil di halaman publik mana pun. Kamu bisa mempublikasikannya lagi kapan saja."
        confirmLabel="Arsipkan"
        busy={saving === 'archived'}
        onConfirm={() => save('archived')}
        onCancel={() => setConfirmArchive(false)}
      />
    </form>
  )
}
