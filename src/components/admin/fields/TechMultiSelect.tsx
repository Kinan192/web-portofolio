import { useId, useMemo, useState } from 'react'
import { toTool } from '@/lib/techIcons'
import { FieldError, Icon } from '../ui'

/** Input pencarian + chip terpilih. Teknologi baru bisa dibuat langsung dari input. */
export default function TechMultiSelect({ value, onChange, options, error }: {
  value: string[]
  onChange: (value: string[]) => void
  options: string[]
  error?: string
}) {
  const id = useId()
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [highlight, setHighlight] = useState(0)

  const suggestions = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const matches = options.filter(option => !value.includes(option) && option.toLowerCase().includes(needle)).slice(0, 8)
    const exists = options.some(option => option.toLowerCase() === needle) || value.some(item => item.toLowerCase() === needle)
    return needle && !exists ? [...matches, `__new__${query.trim()}`] : matches
  }, [query, options, value])

  const add = (name: string) => {
    const clean = name.startsWith('__new__') ? name.slice(7) : name
    if (clean && !value.includes(clean)) onChange([...value, clean])
    setQuery('')
    setHighlight(0)
  }

  return (
    <div className={`field${error ? ' has-error' : ''}`}>
      <div className="field-head"><label htmlFor={id}>Teknologi</label></div>
      <div className="chip-input">
        {value.map(name => (
          <span className="chip" key={name}>
            {toTool(name).icon && <img src={toTool(name).icon!} alt="" width="14" height="14" />}{name}
            <button type="button" aria-label={`Hapus ${name}`} onClick={() => onChange(value.filter(item => item !== name))}><Icon name="close" size={12} /></button>
          </span>
        ))}
        <input
          id={id}
          role="combobox"
          aria-expanded={open && suggestions.length > 0}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={open && suggestions[highlight] ? `${id}-option-${highlight}` : undefined}
          aria-describedby={error ? `${id}-error` : `${id}-help`}
          value={query}
          placeholder={value.length ? '' : 'Cari atau tambah teknologi'}
          onChange={event => { setQuery(event.target.value); setOpen(true); setHighlight(0) }}
          onFocus={() => setOpen(true)}
          onBlur={() => window.setTimeout(() => setOpen(false), 120)}
          onKeyDown={event => {
            if (event.key === 'ArrowDown') { event.preventDefault(); setOpen(true); setHighlight(index => Math.min(index + 1, suggestions.length - 1)) }
            if (event.key === 'ArrowUp') { event.preventDefault(); setHighlight(index => Math.max(index - 1, 0)) }
            if (event.key === 'Enter') { event.preventDefault(); const pick = suggestions[highlight]; if (pick) add(pick) }
            if (event.key === 'Escape') setOpen(false)
            if (event.key === 'Backspace' && !query && value.length) onChange(value.slice(0, -1))
          }}
        />
      </div>
      {open && suggestions.length > 0 && (
        <ul className="suggestions" id={`${id}-list`} role="listbox">
          {suggestions.map((option, index) => (
            <li key={option} id={`${id}-option-${index}`} role="option" aria-selected={index === highlight} onMouseDown={event => { event.preventDefault(); add(option) }}>
              {option.startsWith('__new__') ? `Tambah teknologi baru "${option.slice(7)}"` : option}
            </li>
          ))}
        </ul>
      )}
      <FieldError id={`${id}-error`} message={error} />
      <p className="field-help" id={`${id}-help`}>Ketik untuk mencari. Nama yang belum ada bisa langsung ditambahkan.</p>
    </div>
  )
}
