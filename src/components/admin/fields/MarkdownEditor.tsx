import { useId, useState } from 'react'
import { api, errorMessage } from '../api'

/** Dua tab Tulis / Pratinjau. Pratinjau memakai render + sanitasi server dan CSS case study publik. */
export default function MarkdownEditor({ label, value, onChange, error }: {
  label: string
  value: string
  onChange: (value: string) => void
  error?: string
}) {
  const id = useId()
  const [tab, setTab] = useState<'write' | 'preview'>('write')
  const [html, setHtml] = useState('')
  const [loading, setLoading] = useState(false)

  async function showPreview() {
    setTab('preview')
    setLoading(true)
    try {
      const result = await api<{ html: string }>('/api/admin/markdown', { body: { markdown: value } })
      setHtml(result.html)
    } catch (previewError) {
      setHtml(`<p>${errorMessage(previewError)}</p>`)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={`field${error ? ' has-error' : ''}`}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <label htmlFor={id}>{label}</label>
        <div className="md-tabs" role="tablist" aria-label={`Mode ${label}`}>
          <button type="button" role="tab" id={`${id}-tab-write`} aria-controls={`${id}-panel-write`} aria-selected={tab === 'write'} onClick={() => setTab('write')}>Tulis</button>
          <button type="button" role="tab" id={`${id}-tab-preview`} aria-controls={`${id}-panel-preview`} aria-selected={tab === 'preview'} onClick={showPreview}>Pratinjau</button>
        </div>
      </div>
      <div id={`${id}-panel-write`} role="tabpanel" aria-labelledby={`${id}-tab-write`} hidden={tab !== 'write'}>
        <textarea id={id} className="md-textarea" value={value} onChange={event => onChange(event.target.value)} placeholder="Tulis case study dalam Markdown…" aria-describedby={error ? `${id}-error` : undefined} />
      </div>
      <div id={`${id}-panel-preview`} role="tabpanel" aria-labelledby={`${id}-tab-preview`} hidden={tab !== 'preview'} className="md-preview">
        {loading ? <p className="field-help">Memuat pratinjau…</p> : html ? <div className="case-study" dangerouslySetInnerHTML={{ __html: html }} /> : <p className="field-help">Belum ada isi.</p>}
      </div>
      {error && <p className="field-error" id={`${id}-error`}>{error}</p>}
    </div>
  )
}
