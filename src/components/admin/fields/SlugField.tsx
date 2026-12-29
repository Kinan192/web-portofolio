import { slugify } from '@/lib/slug'
import { Field } from '../ui'

/** Prefix statis + input slug + tombol "Buat dari judul". */
export default function SlugField({ value, onChange, source, prefix, error, sourceLabel = 'judul' }: {
  value: string
  onChange: (value: string) => void
  source: string
  prefix: string
  error?: string
  sourceLabel?: string
}) {
  return (
    <Field label="Slug" error={error} help="Huruf kecil, angka, dan tanda hubung. Dipakai di URL.">
      {props => (
        <div className="slug-field">
          <div className="slug-input">
            <span aria-hidden="true">{prefix}</span>
            <input {...props} value={value} onChange={event => onChange(event.target.value.toLowerCase())} maxLength={80} spellCheck={false} autoCapitalize="off" />
          </div>
          <button type="button" className="button secondary" onClick={() => onChange(slugify(source))} disabled={!source.trim()}>Buat dari {sourceLabel}</button>
        </div>
      )}
    </Field>
  )
}
