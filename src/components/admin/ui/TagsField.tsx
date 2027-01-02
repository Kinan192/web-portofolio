import { useState, type ReactNode } from 'react'
import { Field } from './Field'
import { Icon } from './Icon'

/** Input chip untuk daftar teks bebas. Enter atau koma menambah, Backspace menghapus yang terakhir. */
export function TagsField({ label, value, onChange, error, help, optional, placeholder = 'Ketik lalu tekan Enter', iconOf }: {
  label: string
  value: string[]
  onChange: (value: string[]) => void
  error?: string
  help?: ReactNode
  optional?: boolean
  placeholder?: string
  /** URL logo untuk sebuah tag, bila ada. */
  iconOf?: (tag: string) => string | null
}) {
  const [draft, setDraft] = useState('')
  const add = (text = draft) => {
    const tags = text.split(',').map(tag => tag.trim()).filter(Boolean)
    const next = [...new Set([...value, ...tags])]
    if (next.length !== value.length) onChange(next)
    setDraft('')
  }
  return (
    <Field label={label} error={error} help={help} optional={optional}>
      {props => (
        <div className="chip-input">
          {value.map(tag => {
            const icon = iconOf?.(tag)
            return (
              <span className="chip" key={tag}>
                {icon && <img src={icon} alt="" width="14" height="14" />}{tag}
                <button type="button" aria-label={`Hapus ${tag}`} onClick={() => onChange(value.filter(item => item !== tag))}><Icon name="close" size={12} /></button>
              </span>
            )
          })}
          <input {...props} value={draft} placeholder={value.length ? '' : placeholder}
            onChange={event => (event.target.value.includes(',') ? add(event.target.value) : setDraft(event.target.value))}
            onBlur={() => add()}
            onKeyDown={event => {
              if (event.key === 'Enter') { event.preventDefault(); add() }
              if (event.key === 'Backspace' && !draft && value.length) onChange(value.slice(0, -1))
            }} />
        </div>
      )}
    </Field>
  )
}
