import { useState, type ReactNode } from 'react'
import { Field } from './Field'

/** Input chip untuk daftar teks bebas (tag timeline, skill sertifikat). */
export function TagsField({ label, value, onChange, error, help, placeholder = 'Ketik lalu tekan Enter' }: {
  label: string
  value: string[]
  onChange: (value: string[]) => void
  error?: string
  help?: ReactNode
  placeholder?: string
}) {
  const [draft, setDraft] = useState('')
  const add = () => {
    const tag = draft.trim()
    if (tag && !value.includes(tag)) onChange([...value, tag])
    setDraft('')
  }
  return (
    <Field label={label} error={error} help={help}>
      {props => (
        <div className="chip-input">
          {value.map(tag => (
            <span className="chip" key={tag}>{tag}<button type="button" aria-label={`Hapus ${tag}`} onClick={() => onChange(value.filter(item => item !== tag))}>×</button></span>
          ))}
          <input {...props} value={draft} placeholder={placeholder}
            onChange={event => setDraft(event.target.value)}
            onBlur={add}
            onKeyDown={event => {
              if (event.key === 'Enter' || event.key === ',') { event.preventDefault(); add() }
              if (event.key === 'Backspace' && !draft && value.length) onChange(value.slice(0, -1))
            }} />
        </div>
      )}
    </Field>
  )
}
