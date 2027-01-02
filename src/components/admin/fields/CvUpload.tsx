import { useId, useRef, useState } from 'react'
import { CV_MAX_BYTES } from '@/lib/constants'
import { fileName } from '@/lib/format'
import { api, errorMessage } from '../api'
import { FieldError, Icon } from '../ui'

type Props = {
  value: string
  onChange: (url: string) => void
  error?: string
}

/** CV berupa PDF. File baru langsung tersimpan di server, tetapi baru tampil di situs setelah form disimpan. */
export default function CvUpload({ value, onChange, error }: Props) {
  const id = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const [localError, setLocalError] = useState<string | null>(null)
  const shownError = localError ?? error

  async function handleFile(file: File | undefined) {
    if (!file || uploading) return
    if (file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name)) { setLocalError('CV harus berupa PDF.'); return }
    if (file.size > CV_MAX_BYTES) { setLocalError('Ukuran CV maksimal 10 MB.'); return }
    setLocalError(null)
    setUploading(true)
    try {
      const { url } = await api<{ url: string }>('/api/admin/profile/cv', { body: new Blob([file], { type: 'application/pdf' }) })
      onChange(url)
    } catch (uploadError) {
      setLocalError(errorMessage(uploadError))
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  const fileInput = (
    <input ref={inputRef} id={id} className="file-input" type="file" accept="application/pdf,.pdf" disabled={uploading} tabIndex={value ? -1 : undefined}
      onChange={event => handleFile(event.target.files?.[0])} />
  )

  return (
    <div className={`field${shownError ? ' has-error' : ''}`}>
      <span className="field-label">File CV</span>
      {value ? (
        <div className="media-preview is-file">
          <div className="media-preview-body">
            <strong>{uploading ? 'Mengunggah…' : fileName(value)}</strong>
            <div className="media-preview-actions">
              <button type="button" className="button secondary small" disabled={uploading} onClick={() => inputRef.current?.click()}>Ganti</button>
              <button type="button" className="button ghost small" disabled={uploading} onClick={() => onChange('')}>Hapus</button>
              {fileInput}
            </div>
          </div>
        </div>
      ) : (
        <label className={`dropzone${dragOver ? ' is-over' : ''}`} htmlFor={id}
          onDragOver={event => { event.preventDefault(); setDragOver(true) }}
          onDragLeave={() => setDragOver(false)}
          onDrop={event => { event.preventDefault(); setDragOver(false); handleFile(event.dataTransfer.files[0]) }}>
          <Icon name="up" size={22} />
          <span>{uploading ? 'Mengunggah…' : 'Tarik CV ke sini, atau klik untuk memilih'}</span>
          <small>PDF, maksimal 10 MB.</small>
          {fileInput}
        </label>
      )}
      <FieldError id={`${id}-error`} message={shownError} />
      <p className="field-help">Bisa diunduh siapa saja. Hapus alamat rumah dan nomor telepon bila tidak ingin terlihat publik.</p>
    </div>
  )
}
