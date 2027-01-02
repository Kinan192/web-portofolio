import { MONTH_NAMES } from '@/lib/format'
import { toTool } from '@/lib/techIcons'
import IconPicker from '../fields/IconPicker'
import MarkdownEditor from '../fields/MarkdownEditor'
import { SelectField, TagsField, TextField, Toggle } from '../ui'
import type { FieldDef, ResourceConfig, Values } from './config'

const splitTools = (value: unknown) => String(value ?? '').split(',').map(item => item.trim()).filter(Boolean)

/** Merender semua isian menurut konfigurasi. */
export function ResourceFields({ config, values, onChange, errors, categoryOptions = [], usedValues }: {
  config: ResourceConfig
  values: Values
  onChange: (values: Values) => void
  errors: Record<string, string>
  categoryOptions?: { id: number; name: string }[]
  /** Nilai yang sudah dipakai baris lain, untuk pilihan `unique`. */
  usedValues?: (name: string) => Set<unknown>
}) {
  const set = (name: string, value: unknown) => {
    const next = { ...values, [name]: value }
    onChange(config.derive?.(values, next) ?? next)
  }

  const render = (field: FieldDef) => {
    const value = values[field.name]
    const shared = { label: field.label, error: errors[field.name], help: field.help, optional: field.optional }
    switch (field.kind) {
      case 'text':
      case 'url':
      case 'textarea':
        return <TextField {...shared} type={field.kind === 'url' ? 'url' : 'text'} multiline={field.kind === 'textarea'} value={String(value ?? '')} onChange={next => set(field.name, next)} placeholder={field.placeholder} />
      case 'number':
        return <TextField {...shared} type="number" value={String(value ?? '')} onChange={next => set(field.name, next === '' ? '' : Number(next))} />
      case 'markdown':
        return <MarkdownEditor label={field.label} error={shared.error} help={field.help} placeholder={field.placeholder} rows={7} value={String(value ?? '')} onChange={next => set(field.name, next)} />
      case 'select': {
        const used = field.unique ? usedValues?.(field.name) : undefined
        return <SelectField {...shared} value={String(value ?? '')} onChange={next => set(field.name, next)}
          options={field.options.map(option => (used?.has(option.value) ? { ...option, label: `${option.label} (sudah ada)`, disabled: true } : option))} />
      }
      case 'category':
        return <SelectField {...shared} value={value == null ? '' : String(value)} onChange={next => set(field.name, next ? Number(next) : null)}
          options={[{ value: '', label: 'Tanpa kategori' }, ...categoryOptions.map(option => ({ value: String(option.id), label: option.name }))]} />
      case 'month':
        return <SelectField {...shared} value={value == null ? '' : String(value)} onChange={next => set(field.name, next ? Number(next) : null)}
          options={[{ value: '', label: 'Pilih' }, ...MONTH_NAMES.map((label, index) => ({ value: String(index + 1), label }))]} />
      case 'toggle':
        return <Toggle label={field.label} help={field.help} checked={Boolean(value)} onChange={next => set(field.name, next)} />
      case 'tags':
        return <TagsField {...shared} value={(value as string[]) ?? []} onChange={next => set(field.name, next)} />
      case 'tools':
        return <TagsField {...shared} value={splitTools(value)} onChange={next => set(field.name, next.join(', '))} iconOf={name => toTool(name).icon} placeholder="Ketik nama tool, lalu Enter" />
      case 'icon':
        return <IconPicker label={field.label} error={shared.error} name={String(values.name ?? '')} value={String(value ?? '')} onChange={next => set(field.name, next)} />
    }
  }

  return (
    <div className="form-grid">
      {config.fields.map(field => (
        <div key={field.name} className={field.wide || field.kind === 'toggle' ? 'span-2' : undefined}>{render(field)}</div>
      ))}
    </div>
  )
}
