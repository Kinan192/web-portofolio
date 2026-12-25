import { useId, useRef, useState } from 'react'
import type { AdminMedia } from '@/server/queries/admin'
import { UPLOAD_MAX_BYTES, UPLOAD_MIME_TYPES } from '@/lib/validation'
import { api, errorMessage, toast } from './api'

type SignResponse = {
  allowed_formats: string
  eager: string
  folder: string
  timestamp: number
  signature: string
  apiKey: string
  cloudName: string
}

type Props = {
  label: string
  folder: 'projects' | 'profile' | 'gallery'
  value: AdminMedia | null
  onChange: (media: AdminMedia | null) => void
  error?: string
  /** Konten tambahan di samping pratinjau, misalnya input caption galeri. */
  extra?: React.ReactNode
}

/** Validasi di browser sebelum upload: JPG/PNG/WebP ≤ 5 MB. */
export function checkImageFile(file: File) {
  if (!(UPLOAD_MIME_TYPES as readonly string[]).includes(file.type)) return 'Format harus JPG, PNG, atau WebP.'
  if (file.size > UPLOAD_MAX_BYTES) return 'Ukuran gambar maksimal 5 MB.'
  return null
}

/** Signed upload langsung dari browser ke Cloudinary, lalu dicatat di tabel `media`. */
export async function uploadImage(file: File, folder: Props['folder'], onProgress: (percent: number) => void) {
  const sign = await api<SignResponse>('/api/admin/media/sign', { body: { folder } })
  const body = new FormData()
  body.set('file', file)
  body.set('api_key', sign.apiKey)
  body.set('timestamp', String(sign.timestamp))
  body.set('signature', sign.signature)
  body.set('folder', sign.folder)
  body.set('allowed_formats', sign.allowed_formats)
  body.set('eager', sign.eager)

  const result = await new Promise<Record<string, unknown>>((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', `https://api.cloudinary.com/v1_1/${sign.cloudName}/image/upload`)
    xhr.upload.onprogress = event => { if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100)) }
    xhr.onload = () => {
      const json = JSON.parse(xhr.responseText || '{}')
      if (xhr.status >= 200 && xhr.status < 300) resolve(json)
      else reject(new Error(json.error?.message ?? 'Upload ke Cloudinary gagal'))
    }
    xhr.onerror = () => reject(new Error('Upload ke Cloudinary gagal (jaringan)'))
    xhr.send(body)
  })

  return api<AdminMedia>('/api/admin/media', {
    body: {
      public_id: result.public_id,
      version: result.version,
      format: result.format,
      bytes: result.bytes,
      width: result.width,
      height: result.height,
      alt: null,
    },
  })
}

export default function MediaUpload({ label, folder, value, onChange, error, extra }: Props) {
  const id = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [progress, setProgress] = useState<number | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const [localError, setLocalError] = useState<string | null>(null)
  const [alt, setAlt] = useState(value?.alt ?? '')
  const decorative = value?.alt === ''
  const shownError = localError ?? error

  async function handleFile(file: File | undefined) {
    if (!file) return
    const problem = checkImageFile(file)
    if (problem) { setLocalError(problem); return }
    setLocalError(null)
    setProgress(0)
    try {
      const previous = value
      const media = await uploadImage(file, folder, setProgress)
      setAlt('')
      onChange(media)
      // "Ganti": gambar lama dihapus dari Cloudinary setelah yang baru berhasil diunggah.
      if (previous) await api(`/api/admin/media/${previous.id}`, { method: 'DELETE' }).catch(() => undefined)
      toast('Gambar diunggah. Jangan lupa isi teks alternatif.')
    } catch (uploadError) {
      setLocalError(errorMessage(uploadError))
    } finally {
      setProgress(null)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  async function saveAlt(nextAlt: string | null) {
    if (!value || nextAlt === value.alt) return
    try {
      const media = await api<AdminMedia>(`/api/admin/media/${value.id}`, { method: 'PATCH', body: { alt: nextAlt } })
      onChange(media)
    } catch (saveError) {
      toast(errorMessage(saveError), 'error')
    }
  }

  async function remove() {
    if (!value) return
    try {
      await api(`/api/admin/media/${value.id}`, { method: 'DELETE' })
      onChange(null)
      toast('Gambar dihapus')
    } catch (removeError) {
      toast(errorMessage(removeError), 'error')
    }
  }

  const fileInput = (
    <input ref={inputRef} id={id} className="file-input" type="file" accept="image/jpeg,image/png,image/webp" onChange={event => handleFile(event.target.files?.[0])} />
  )

  return (
    <div className={`field${shownError ? ' has-error' : ''}`}>
      <span className="field-label" id={`${id}-label`}>{label}</span>
      {value && progress === null ? (
        <div className="media-preview">
          <img src={value.url} alt="" width={value.width ?? undefined} height={value.height ?? undefined} />
          <div className="media-preview-body">
            <div className="field">
              <label htmlFor={`${id}-alt`}>Teks alternatif</label>
              <input id={`${id}-alt`} value={decorative ? '' : alt} disabled={decorative} placeholder="Jelaskan isi gambar"
                aria-describedby={shownError ? `${id}-error` : undefined}
                onChange={event => setAlt(event.target.value)}
                onBlur={() => saveAlt(alt.trim() || null)} />
            </div>
            <label className="check">
              <input type="checkbox" checked={decorative} onChange={event => saveAlt(event.target.checked ? '' : (alt.trim() || null))} />
              Gambar dekoratif (tanpa teks alternatif)
            </label>
            {extra}
            <div className="media-preview-actions">
              <button type="button" className="button secondary small" onClick={() => inputRef.current?.click()}>Ganti</button>
              <button type="button" className="button ghost small" onClick={remove}>Hapus</button>
              {fileInput}
            </div>
          </div>
        </div>
      ) : (
        <label
          className={`dropzone${dragOver ? ' is-over' : ''}`}
          htmlFor={id}
          aria-labelledby={`${id}-label`}
          onDragOver={event => { event.preventDefault(); setDragOver(true) }}
          onDragLeave={() => setDragOver(false)}
          onDrop={event => { event.preventDefault(); setDragOver(false); handleFile(event.dataTransfer.files[0]) }}
        >
          {progress !== null ? (
            <>
              <span>Mengunggah ke Cloudinary… {progress}%</span>
              <span className="upload-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}><span style={{ width: `${progress}%` }} /></span>
            </>
          ) : (
            <>
              <span>Tarik gambar ke sini atau pilih file</span>
              <small className="field-help">JPG, PNG, atau WebP · maksimal 5 MB</small>
            </>
          )}
          {fileInput}
        </label>
      )}
      {shownError && <p className="field-error" id={`${id}-error`}>{shownError}</p>}
    </div>
  )
}
