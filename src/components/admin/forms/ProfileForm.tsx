import { useMemo, useState } from 'react'
import type { AdminMedia } from '@/server/queries/admin'
import { fieldErrors, profileSchema } from '@/lib/validation'
import { api, ApiFailure, errorMessage, toast } from '../api'
import MediaUpload from '../fields/MediaUpload'
import { TextField, Toggle } from '../ui'
import Arrow from '@/components/ui/Arrow'

type Profile = {
  name: string
  shortName: string
  heroName: string
  role: string
  intro: string
  aboutHeadline: string
  aboutDescription: string
  contactDescription: string
  responseNote: string | null
  location: string | null
  timezoneLabel: string | null
  isAvailable: boolean
  cvUrl: string | null
  seoTitle: string | null
  seoDescription: string | null
  photo: AdminMedia | null
  aboutPhoto: AdminMedia | null
}

type TextKey = Exclude<keyof Profile, 'isAvailable' | 'photo' | 'aboutPhoto'>
const toState = (profile: Profile) => ({
  ...profile,
  responseNote: profile.responseNote ?? '',
  location: profile.location ?? '',
  timezoneLabel: profile.timezoneLabel ?? '',
  cvUrl: profile.cvUrl ?? '',
  seoTitle: profile.seoTitle ?? '',
  seoDescription: profile.seoDescription ?? '',
})

/** Identitas, teks hero/about/contact, foto, CV, dan metadata SEO default. */
export default function ProfileForm({ profile }: { profile: Profile }) {
  const [saved, setSaved] = useState(() => toState(profile))
  const [state, setState] = useState(saved)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const dirty = useMemo(() => JSON.stringify(state) !== JSON.stringify(saved), [state, saved])

  const text = (key: TextKey, label: string, options: { multiline?: boolean; help?: string; wide?: boolean } = {}) => (
    <TextField key={key} label={label} value={String(state[key] ?? '')} onChange={value => setState(current => ({ ...current, [key]: value }))}
      error={errors[key]} help={options.help} multiline={options.multiline} className={options.wide ? 'span-2' : undefined} />
  )

  async function save() {
    // Intro dan judul About tidak lagi tampil di situs; nilai lamanya ikut dikirim apa adanya.
    const { photo, aboutPhoto, ...rest } = state
    const payload = { ...rest, photoMediaId: photo?.id ?? null, aboutPhotoMediaId: aboutPhoto?.id ?? null }
    const parsed = profileSchema.safeParse(payload)
    const clientErrors = parsed.success ? {} : fieldErrors(parsed.error)
    if (photo && photo.alt === null) clientErrors.photoMediaId = 'Isi teks alternatif foto atau tandai dekoratif'
    if (aboutPhoto && aboutPhoto.alt === null) clientErrors.aboutPhotoMediaId = 'Isi teks alternatif foto atau tandai dekoratif'
    if (Object.keys(clientErrors).length) {
      setErrors(clientErrors)
      toast('Profil belum disimpan: periksa isian form', 'error')
      return
    }
    setErrors({})
    setSaving(true)
    try {
      await api('/api/admin/profile', { method: 'PUT', body: payload })
      setSaved(state)
      toast('Profil disimpan')
    } catch (error) {
      if (error instanceof ApiFailure) setErrors(error.fields)
      toast(`Gagal menyimpan: ${errorMessage(error)}`, 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="admin-form" onSubmit={event => { event.preventDefault(); save() }} noValidate>
      <section className="form-section">
        <h2>Identitas</h2>
        <div className="form-grid">
          {text('name', 'Nama lengkap', { help: 'Berjalan di belakang foto hero.' })}
          {text('shortName', 'Nama pendek', { help: 'Brand di navbar dan footer.' })}
          {text('heroName', 'Nama di hero', { help: 'Tampil sebagai sapaan: "Halo, saya Rizki."' })}
          {text('role', 'Bidang', { help: 'Tampil di footer dan deskripsi SEO cadangan.' })}
        </div>
      </section>

      <section className="form-section">
        <h2>Foto</h2>
        <div className="form-grid">
          <MediaUpload label="Foto hero (setengah badan, latar transparan)" folder="profile" value={state.photo} error={errors.photoMediaId}
            onChange={photo => setState(current => ({ ...current, photo }))} />
          <MediaUpload label="Foto About (berdiri, latar transparan; tampil sebagai potret titik)" folder="profile" value={state.aboutPhoto} error={errors.aboutPhotoMediaId}
            onChange={aboutPhoto => setState(current => ({ ...current, aboutPhoto }))} />
        </div>
      </section>

      <section className="form-section">
        <h2>About &amp; Contact</h2>
        <div className="form-grid">
          {text('aboutDescription', 'Deskripsi About', { multiline: true, wide: true })}
          {text('contactDescription', 'Deskripsi Contact', { multiline: true, wide: true })}
          {text('responseNote', 'Catatan respons')}
          {text('location', 'Lokasi')}
          {text('timezoneLabel', 'Zona waktu', { help: 'Contoh: WIB / UTC+7' })}
          <div style={{ alignSelf: 'end' }}>
            <Toggle label="Tersedia untuk kolaborasi" checked={state.isAvailable} onChange={isAvailable => setState(current => ({ ...current, isAvailable }))} />
          </div>
          {text('cvUrl', 'Path CV', { wide: true, help: 'File statis di public/. Untuk mengganti CV: timpa file lalu deploy ulang.' })}
        </div>
      </section>

      <section className="form-section">
        <h2>SEO default</h2>
        <div className="form-grid">
          {text('seoTitle', 'Meta title', { wide: true })}
          {text('seoDescription', 'Meta description', { multiline: true, wide: true })}
        </div>
      </section>

      <div className="save-bar">
        <span className={`save-bar-status${dirty ? ' is-dirty' : ''}`} role="status">{dirty ? 'Perubahan belum disimpan' : 'Semua perubahan tersimpan'}</span>
        <div className="save-bar-actions">
          <a className="button ghost" href="/" target="_blank" rel="noopener noreferrer">Lihat di situs <Arrow dir="up-right" /></a>
          <button type="submit" className="button primary" disabled={saving}>{saving ? 'Menyimpan…' : 'Simpan'}</button>
        </div>
      </div>
    </form>
  )
}
