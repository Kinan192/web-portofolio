import type { getAdminProfile } from '@/server/queries/admin'
import { fieldErrors, profileSchema } from '@/lib/validation'
import { api, toast } from '../api'
import MediaUpload from '../fields/MediaUpload'
import { Icon, SaveBar, TextField, Toggle } from '../ui'
import { useAdminForm } from '../useAdminForm'

type Profile = NonNullable<Awaited<ReturnType<typeof getAdminProfile>>>

const toState = ({ id: _id, updatedAt: _updated, photoMediaId: _photo, aboutPhotoMediaId: _about, ...profile }: Profile) => ({
  ...profile,
  responseNote: profile.responseNote ?? '',
  location: profile.location ?? '',
  timezoneLabel: profile.timezoneLabel ?? '',
  cvUrl: profile.cvUrl ?? '',
  seoTitle: profile.seoTitle ?? '',
  seoDescription: profile.seoDescription ?? '',
})
type State = ReturnType<typeof toState>
type TextKey = { [K in keyof State]: State[K] extends string ? K : never }[keyof State]

/** Isi situs yang hanya ada satu: nama, foto, teks About dan Contact, CV, dan tampilan di Google. Bagiannya urut seperti di beranda. */
export default function ProfileForm({ profile, uploadReady }: { profile: Profile; uploadReady: boolean }) {
  const { formRef, values, errors, saving, dirty, update, submit } = useAdminForm(toState(profile))

  const text = (key: TextKey, label: string, options: { help?: string; multiline?: boolean; rows?: number; wide?: boolean; optional?: boolean; maxLength?: number; placeholder?: string } = {}) => {
    const { wide, ...rest } = options
    return <TextField key={key} {...rest} label={label} value={values[key]} error={errors[key]} className={wide ? 'span-2' : undefined} onChange={value => update({ [key]: value } as Partial<State>)} />
  }

  const save = () => {
    // Bidang, intro, dan judul About tidak tampil di situs; nilai lamanya ikut dikirim apa adanya.
    const { photo, aboutPhoto, ...rest } = values
    const payload = { ...rest, photoMediaId: photo?.id ?? null, aboutPhotoMediaId: aboutPhoto?.id ?? null }
    const parsed = profileSchema.safeParse(payload)
    return submit({ problems: parsed.success ? {} : fieldErrors(parsed.error), request: () => api('/api/admin/profile', { method: 'PUT', body: payload }), onSaved: () => toast('Profil disimpan') })
  }

  return (
    <form ref={formRef} className="admin-form" onSubmit={event => { event.preventDefault(); save() }} noValidate>
      <section className="form-section is-split">
        <header><h2>Hero</h2><p>Layar pertama yang dilihat pengunjung.</p></header>
        <div className="form-grid">
          {text('heroName', 'Nama panggilan', { help: 'Untuk sapaan "Halo, saya …".', maxLength: 30 })}
          {text('shortName', 'Nama di navbar', { maxLength: 60 })}
          {text('name', 'Nama lengkap', { help: 'Berjalan di belakang foto.', wide: true, maxLength: 120 })}
          <div className="span-2">
            <MediaUpload label="Foto hero" hint="Setengah badan dengan latar transparan." folder="profile" value={values.photo} error={errors.photoMediaId} uploadReady={uploadReady}
              onChange={photo => update({ photo }, 'photoMediaId')} />
          </div>
        </div>
      </section>

      <section className="form-section is-split">
        <header><h2>About</h2><p>Perkenalan singkat dan CV.</p></header>
        <div className="form-grid">
          {text('aboutDescription', 'Tentang Anda', { multiline: true, rows: 6, wide: true })}
          <div className="span-2">
            <MediaUpload label="Foto About" hint="Berdiri dengan latar transparan. Tampil sebagai potret titik." folder="profile" value={values.aboutPhoto} error={errors.aboutPhotoMediaId} uploadReady={uploadReady}
              onChange={aboutPhoto => update({ aboutPhoto }, 'aboutPhotoMediaId')} />
          </div>
          {text('cvUrl', 'File CV', { wide: true, optional: true, placeholder: '/nama-file.pdf', help: 'Simpan PDF di folder public, lalu tulis namanya di sini. Bisa juga tautan Google Drive.' })}
        </div>
      </section>

      <section className="form-section is-split">
        <header><h2>Contact</h2><p>Email dan media sosial ada di menu <a href="/admin/socials">Kontak</a>.</p></header>
        <div className="form-grid">
          {text('contactDescription', 'Ajakan menghubungi', { multiline: true, wide: true })}
          {text('responseNote', 'Catatan balasan', { optional: true, wide: true, placeholder: 'Dibalas dalam 1–2 hari kerja.' })}
          {text('location', 'Lokasi', { optional: true })}
          {text('timezoneLabel', 'Zona waktu', { optional: true, placeholder: 'WIB / UTC+7', help: 'Dipakai untuk jam yang berjalan di situs.' })}
          <div className="span-2"><Toggle label="Sedang menerima proyek baru" help="Mengubah kalimat status di bawah daftar kontak." checked={values.isAvailable} onChange={isAvailable => update({ isAvailable })} /></div>
        </div>
      </section>

      <section className="form-section is-split">
        <header><h2>Tampilan di Google</h2><p>Juga dipakai saat tautan situs dibagikan.</p></header>
        <div className="form-grid">
          <div className="span-2 search-preview" aria-hidden="true">
            <strong>{values.seoTitle || `${values.name} — Portfolio`}</strong>
            <span>{values.seoDescription || values.role}</span>
          </div>
          {text('seoTitle', 'Judul', { optional: true, wide: true, maxLength: 120 })}
          {text('seoDescription', 'Deskripsi', { optional: true, multiline: true, wide: true, maxLength: 300 })}
        </div>
      </section>

      <SaveBar dirty={dirty} saving={saving}>
        <a className="button ghost" href="/" target="_blank" rel="noopener noreferrer">Lihat situs <Icon name="external" size={14} /></a>
      </SaveBar>
    </form>
  )
}
