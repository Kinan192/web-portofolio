import { useId, useRef, useState } from 'react'
import { api, errorMessage } from '../api'
import { FieldError, Icon, type IconName } from '../ui'

type Tool = { label: string; icon: IconName; apply: (selected: string) => { text: string; select: [number, number] } }

/** Membungkus teks terpilih; bila kosong, memakai contoh yang langsung terpilih untuk ditimpa. */
const wrap = (before: string, after: string, sample: string) => (selected: string) => {
  const inner = selected || sample
  return { text: before + inner + after, select: [before.length, before.length + inner.length] as [number, number] }
}
const TOOLS: Tool[] = [
  { label: 'Judul', icon: 'heading', apply: wrap('## ', '', 'Judul bagian') },
  { label: 'Tebal', icon: 'bold', apply: wrap('**', '**', 'teks tebal') },
  { label: 'Daftar', icon: 'list', apply: selected => {
    const text = (selected || 'Poin pertama\nPoin kedua').split('\n').map(line => `- ${line}`).join('\n')
    return { text, select: [0, text.length] }
  } },
  { label: 'Tautan', icon: 'link', apply: selected => {
    const label = selected || 'teks tautan'
    return { text: `[${label}](https://)`, select: [label.length + 3, label.length + 11] }
  } },
]

/** Editor Markdown dengan tombol format. Pratinjau memakai render dan gaya yang sama dengan situs. */
export default function MarkdownEditor({ label, value, onChange, error, help, placeholder, rows = 14 }: {
  label: string
  value: string
  onChange: (value: string) => void
  error?: string
  help?: string
  placeholder?: string
  rows?: number
}) {
  const id = useId()
  const input = useRef<HTMLTextAreaElement>(null)
  const [html, setHtml] = useState<string | null>(null)
  const [preview, setPreview] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)

  async function showPreview() {
    setPreview(true)
    setHtml(null)
    setFailure(null)
    try {
      setHtml((await api<{ html: string }>('/api/admin/markdown', { body: { markdown: value } })).html)
    } catch (previewError) {
      setFailure(errorMessage(previewError))
    }
  }

  function applyTool(tool: Tool) {
    const element = input.current
    if (!element) return
    const { selectionStart: start, selectionEnd: end } = element
    const { text, select } = tool.apply(value.slice(start, end))
    onChange(value.slice(0, start) + text + value.slice(end))
    requestAnimationFrame(() => {
      element.focus()
      element.setSelectionRange(start + select[0], start + select[1])
    })
  }

  return (
    <div className={`field${error ? ' has-error' : ''}`}>
      <div className="field-head"><label htmlFor={id}>{label}</label></div>
      <div className="md-editor">
        <div className="md-bar">
          <div className="md-tools" role="group" aria-label="Format teks">
            {TOOLS.map(tool => <button key={tool.label} type="button" className="icon-button" title={tool.label} aria-label={tool.label} disabled={preview} onClick={() => applyTool(tool)}><Icon name={tool.icon} size={16} /></button>)}
          </div>
          <div className="segmented" role="group" aria-label="Tampilan editor">
            <button type="button" aria-pressed={!preview} onClick={() => setPreview(false)}>Tulis</button>
            <button type="button" aria-pressed={preview} onClick={showPreview}>Pratinjau</button>
          </div>
        </div>
        <textarea ref={input} id={id} rows={rows} hidden={preview} value={value} onChange={event => onChange(event.target.value)} placeholder={placeholder}
          aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined} />
        {preview && (
          <div className="md-preview" aria-live="polite">
            {failure ? <FieldError message={failure} />
              : html === null ? <p className="field-help">Memuat pratinjau…</p>
              : html ? <div className="case-study" dangerouslySetInnerHTML={{ __html: html }} />
              : <p className="field-help">Belum ada isi.</p>}
          </div>
        )}
      </div>
      <FieldError id={`${id}-error`} message={error} />
      {help && <p className="field-help">{help}</p>}
    </div>
  )
}
