import { useId, useRef, useState, type ReactNode } from 'react'
import type { AdminMedia } from '@/server/queries/admin'
import { PDF_MAX_BYTES, UPLOAD_MAX_BYTES, UPLOAD_MIME_TYPES } from '@/lib/constants'
import { api, errorMessage } from '../api'
import { FieldError, Icon } from '../ui'
import { trimTransparent } from './trimTransparent'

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
  folder: 'projects' | 'profile' | 'gallery' | 'credentials'
  value: AdminMedia | null
  onChange: (media: AdminMedia | null) => void
  error?: string
  hideLabel?: boolean
  hint?: string
  /** Cloudinary sudah diatur; bila belum, kotak unggah dinonaktifkan dengan penjelasan. */
  uploadReady: boolean
  /** Terima PDF juga; halaman pertamanya diubah menjadi gambar. */
  acceptPdf?: boolean
  /** Isian tambahan di samping pratinjau, misalnya keterangan galeri. */
  extra?: ReactNode
  /** Tombol tambahan di samping Ganti dan Hapus. */
  actions?: ReactNode
}

/** Validasi di browser sebelum upload: JPG/PNG/WebP ≤ 5 MB. */
export function checkImageFile(file: File) {
  if (!(UPLOAD_MIME_TYPES as readonly string[]).includes(file.type)) return 'Format harus JPG, PNG, atau WebP.'
  if (file.size > UPLOAD_MAX_BYTES) return 'Ukuran gambar maksimal 5 MB.'
  return null
}

const isPdf = (file: File) => file.type === 'application/pdf' || /\.pdf$/i.test(file.name)

async function convertPdf(file: File) {
  // Tanpa penjaga ini pembaca PDF ikut masuk ke bundel server.
  if (import.meta.env.SSR) throw new Error('Hanya di browser')
  const { pdfToImage } = await import('./pdfToImage')
  return pdfToImage(file)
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
    },
  })
}

/** Unggahan di halaman ini. Yang batal dipakai langsung dibuang; server menolak bila ternyata sudah tersimpan. */
const freshUploads = new Set<number>()

export default function MediaUpload({ label, hideLabel = false, hint, folder, value, onChange, error, uploadReady, acceptPdf = false, extra, actions }: Props) {
  const id = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [progress, setProgress] = useState<number | null>(null)
  const [converting, setConverting] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const [localError, setLocalError] = useState<string | null>(null)
  const shownError = localError ?? error

  /** Gambar lama yang sudah tersimpan baru dihapus server setelah form disimpan, jadi batal tetap aman. */
  const discard = (media: AdminMedia | null) => {
    if (media && freshUploads.delete(media.id)) api(`/api/admin/media/${media.id}`, { method: 'DELETE' }).catch(() => undefined)
  }

  async function handleFile(file: File | undefined) {
    if (!file) return
    const fromPdf = acceptPdf && isPdf(file)
    const problem = fromPdf ? (file.size > PDF_MAX_BYTES ? 'Ukuran PDF maksimal 20 MB.' : null) : checkImageFile(file)
    if (problem) { setLocalError(problem); return }
    setLocalError(null)
    setProgress(0)
    try {
      let image = file
      if (fromPdf) {
        setConverting(true)
        image = await convertPdf(file)
        setConverting(false)
      }
      if (folder === 'profile') image = await trimTransparent(image)
      const media = await uploadImage(image, folder, setProgress)
      discard(value)
      freshUploads.add(media.id)
      onChange(media)
    } catch (uploadError) {
      setLocalError(errorMessage(uploadError))
    } finally {
      setConverting(false)
      setProgress(null)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  const fileInput = (
    <input ref={inputRef} id={id} className="file-input" type="file" accept={`image/jpeg,image/png,image/webp${acceptPdf ? ',application/pdf,.pdf' : ''}`} disabled={!uploadReady} tabIndex={value ? -1 : undefined}
      onChange={event => handleFile(event.target.files?.[0])} />
  )

  return (
    <div className={`field${shownError ? ' has-error' : ''}`}>
      <span className={hideLabel ? 'sr-only' : 'field-label'} id={`${id}-label`}>{label}</span>
      {value && progress === null ? (
        <div className="media-preview">
          <img src={value.url} alt="" />
          <div className="media-preview-body">
            {hint && <p className="field-help">{hint}</p>}
            {extra}
            <div className="media-preview-actions">
              {/* Tanpa unggah, foto yang dilepas tidak bisa dipasang lagi, jadi kedua tombol disembunyikan. */}
              {uploadReady
                ? <>
                    <button type="button" className="button secondary small" onClick={() => inputRef.current?.click()}>Ganti</button>
                    <button type="button" className="button ghost small" onClick={() => { discard(value); onChange(null) }}>Hapus</button>
                  </>
                : <p className="field-help">Bisa diganti setelah unggah gambar aktif.</p>}
              {actions}
              {fileInput}
            </div>
          </div>
        </div>
      ) : (
        <label
          className={`dropzone${dragOver ? ' is-over' : ''}${uploadReady ? '' : ' is-disabled'}`}
          htmlFor={id}
          onDragOver={event => { event.preventDefault(); setDragOver(uploadReady) }}
          onDragLeave={() => setDragOver(false)}
          onDrop={event => { event.preventDefault(); setDragOver(false); if (uploadReady) handleFile(event.dataTransfer.files[0]) }}
        >
          {progress !== null ? (
            <>
              <span>{converting ? 'Mengubah PDF menjadi gambar…' : `Mengunggah… ${progress}%`}</span>
              <span className="upload-progress" role="progressbar" aria-label="Kemajuan unggah" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}><span style={{ width: `${progress}%` }} /></span>
            </>
          ) : (
            <>
              <Icon name="image" size={22} />
              <span>{uploadReady ? `Tarik ${acceptPdf ? 'file' : 'gambar'} ke sini, atau klik untuk memilih` : 'Unggah gambar belum aktif'}</span>
              <small>{uploadReady ? acceptPdf ? 'PDF, JPG, PNG, atau WebP. PDF otomatis menjadi gambar.' : 'JPG, PNG, atau WebP. Maksimal 5 MB.' : 'Akun Cloudinary belum diatur.'}</small>
            </>
          )}
          {fileInput}
        </label>
      )}
      <FieldError id={`${id}-error`} message={shownError} />
      {hint && !value && <p className="field-help">{hint}</p>}
    </div>
  )
}
