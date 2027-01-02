import { useEffect, useId, useState } from 'react'
import { searchIcons } from '@/lib/iconSearch'
import { iconUrl } from '@/lib/techIcons'
import { Field, FieldError } from '../ui'

const SEARCH_DELAY_MS = 250
/** `logos:tableau-icon` → "tableau icon" */
const readable = (icon: string) => icon.slice(icon.indexOf(':') + 1).replaceAll('-', ' ')

/** Memilih logo teknologi dengan mencari namanya. */
export default function IconPicker({ label, value, onChange, name, error }: {
  label: string
  value: string
  onChange: (icon: string) => void
  /** Nama teknologi, dipakai sebagai kata pencarian awal. */
  name: string
  error?: string
}) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  /** null = masih mencari. */
  const [results, setResults] = useState<string[] | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!open) return
    const request = new AbortController()
    setResults(null)
    setFailed(false)
    const timer = setTimeout(() => {
      searchIcons(query, request.signal).then(setResults, () => { if (!request.signal.aborted) setFailed(true) })
    }, SEARCH_DELAY_MS)
    return () => { clearTimeout(timer); request.abort() }
  }, [open, query])

  return (
    <div className={`field${error ? ' has-error' : ''}`}>
      <span className="field-label">{label}</span>
      <div className="icon-current">
        <span className="icon-tile">{value ? <img src={iconUrl(value)} alt="" /> : <span aria-hidden="true">—</span>}</span>
        <button type="button" className="button secondary" aria-expanded={open} aria-controls={`${id}-panel`} onClick={() => { setQuery(name.trim()); setOpen(current => !current) }}>
          {open ? 'Tutup' : value ? 'Ganti logo' : 'Pilih logo'}
        </button>
        {value && <button type="button" className="button ghost" onClick={() => onChange('')}>Hapus logo</button>}
      </div>
      {open && (
        <div className="icon-panel" id={`${id}-panel`}>
          <Field label="Cari logo">
            {props => <input {...props} type="search" value={query} placeholder="Misalnya docker" onChange={event => setQuery(event.target.value)} />}
          </Field>
          {failed && <FieldError message="Logo gagal dicari. Periksa koneksi internet, lalu ketik ulang." />}
          {!results && !failed && <p className="field-help">Mencari logo…</p>}
          {results && (results.length
            ? <div className="icon-grid">
                {results.map(icon => (
                  <button key={icon} type="button" aria-pressed={icon === value} onClick={() => { onChange(icon); setOpen(false) }}>
                    <img src={iconUrl(icon)} alt="" loading="lazy" /><span>{readable(icon)}</span>
                  </button>
                ))}
              </div>
            : <p className="field-help">{query.trim() ? `Logo "${query.trim()}" tidak ditemukan. Coba kata yang lebih pendek, atau simpan tanpa logo.` : 'Ketik nama teknologinya.'}</p>)}
        </div>
      )}
      <FieldError message={error} />
    </div>
  )
}
