import { useEffect, useId, useState } from 'react'
import { deviconUrl } from '@/lib/techIcons'
import { Field, FieldError } from '../ui'

type Entry = { name: string; altnames: string[]; versions: { svg: string[] } }

// Daftar logo Devicon dimuat sekali, saat pemilih pertama kali dibuka.
let catalogue: Promise<Entry[]> | null = null
const loadCatalogue = () => catalogue ??= fetch('https://cdn.jsdelivr.net/gh/devicons/devicon@latest/devicon.json')
  .then(response => {
    if (!response.ok) throw new Error(String(response.status))
    return response.json() as Promise<Entry[]>
  })
  .catch(error => { catalogue = null; throw error })

const VERSIONS = ['original', 'plain', 'original-wordmark', 'plain-wordmark', 'line']
const iconPath = ({ name, versions }: Entry) => `${name}/${name}-${VERSIONS.find(version => versions.svg.includes(version)) ?? versions.svg[0]}.svg`
const normalize = (text: string) => text.toLowerCase().replace(/[^a-z0-9+#]/g, '')
const RESULT_LIMIT = 24

/** Memilih logo teknologi dari Devicon tanpa menulis path. */
export default function IconPicker({ label, value, onChange, name, error }: {
  label: string
  value: string
  onChange: (path: string) => void
  /** Nama teknologi, dipakai sebagai kata pencarian awal. */
  name: string
  error?: string
}) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [entries, setEntries] = useState<Entry[] | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!open || entries) return
    setFailed(false)
    loadCatalogue().then(setEntries, () => setFailed(true))
  }, [open, entries])

  const needle = normalize(query)
  const results = (entries ?? [])
    .filter(entry => entry.versions.svg.length && [entry.name, ...entry.altnames].some(text => normalize(text).includes(needle)))
    .sort((a, b) => Number(normalize(b.name).startsWith(needle)) - Number(normalize(a.name).startsWith(needle)))
    .slice(0, RESULT_LIMIT)

  return (
    <div className={`field${error ? ' has-error' : ''}`}>
      <span className="field-label">{label}</span>
      <div className="icon-current">
        <span className="icon-tile">{value ? <img src={deviconUrl(value)} alt="" /> : <span aria-hidden="true">—</span>}</span>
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
          {failed && <FieldError message="Daftar logo gagal dimuat. Periksa koneksi internet, lalu buka lagi." />}
          {!entries && !failed && <p className="field-help">Memuat daftar logo…</p>}
          {entries && (results.length
            ? <div className="icon-grid">
                {results.map(entry => {
                  const path = iconPath(entry)
                  return (
                    <button key={entry.name} type="button" aria-pressed={path === value} onClick={() => { onChange(path); setOpen(false) }}>
                      <img src={deviconUrl(path)} alt="" loading="lazy" /><span>{entry.name}</span>
                    </button>
                  )
                })}
              </div>
            : <p className="field-help">Logo "{query}" tidak ada di Devicon. Teknologi tetap bisa disimpan tanpa logo.</p>)}
        </div>
      )}
      <FieldError message={error} />
    </div>
  )
}
