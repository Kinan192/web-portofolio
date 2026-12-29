import { useState } from 'react'
import { slugify } from '@/lib/slug'
import SlugField from '../fields/SlugField'
import { SelectField, TagsField, TextField, Toggle } from '../ui'
import type { FieldDef, ResourceConfig } from './config'

type Values = Record<string, unknown>

/** Render semua field resource. */
export function ResourceFields({ config, values, onChange, errors, isNew, categoryOptions = [] }: {
  config: ResourceConfig
  values: Values
  onChange: (values: Values) => void
  errors: Record<string, string>
  isNew: boolean
  /** Pilihan untuk field `kind: 'category'` (dari tabel categories). */
  categoryOptions?: { id: number; name: string }[]
}) {
  const [slugTouched, setSlugTouched] = useState(!isNew)
  const slugField = config.fields.find((field): field is Extract<FieldDef, { kind: 'slug' }> => field.kind === 'slug')

  const set = (name: string, value: unknown) => {
    const next = { ...values, [name]: value }
    if (slugField && name === slugField.source && !slugTouched) next[slugField.name] = slugify(String(value))
    onChange(next)
  }

  return (
    <div className="form-grid">
      {config.fields.map(field => {
        const error = errors[field.name]
        const wide = 'wide' in field && field.wide ? 'span-2' : undefined
        switch (field.kind) {
          case 'text':
          case 'url':
            return <TextField key={field.name} className={wide} label={field.label} type={field.kind === 'url' ? 'url' : 'text'} value={String(values[field.name] ?? '')} onChange={value => set(field.name, value)} error={error} help={field.help} placeholder={field.placeholder} />
          case 'textarea':
            return <TextField key={field.name} className={wide ?? 'span-2'} multiline label={field.label} value={String(values[field.name] ?? '')} onChange={value => set(field.name, value)} error={error} help={field.help} placeholder={field.placeholder} />
          case 'number':
            return <TextField key={field.name} label={field.label} type="number" value={String(values[field.name] ?? '')} onChange={value => set(field.name, value === '' ? '' : Number(value))} error={error} help={field.help} />
          case 'select':
            return <SelectField key={field.name} label={field.label} value={String(values[field.name] ?? '')} options={field.options} onChange={value => set(field.name, value)} error={error} help={field.help} />
          case 'category': {
            const current = values[field.name] == null ? '' : String(values[field.name])
            const options = [{ value: '', label: 'Tanpa kategori' }, ...categoryOptions.map(option => ({ value: String(option.id), label: option.name }))]
            return <SelectField key={field.name} label={field.label} value={current} options={options} onChange={value => set(field.name, value ? Number(value) : null)} error={error} help={field.help} />
          }
          case 'toggle':
            return <div key={field.name} style={{ alignSelf: 'end' }}><Toggle label={field.label} checked={Boolean(values[field.name])} onChange={value => set(field.name, value)} /></div>
          case 'tags':
            return <div key={field.name} className="span-2"><TagsField label={field.label} value={(values[field.name] as string[]) ?? []} onChange={value => set(field.name, value)} error={error} help={field.help} /></div>
          case 'slug':
            return (
              <div key={field.name} className="span-2">
                <SlugField value={String(values[field.name] ?? '')} source={String(values[field.source] ?? '')} prefix={field.prefix} sourceLabel={field.sourceLabel} error={error}
                  onChange={value => { setSlugTouched(true); onChange({ ...values, [field.name]: value }) }} />
              </div>
            )
        }
      })}
    </div>
  )
}
