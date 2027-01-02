import { useId, type ReactNode } from 'react'
import { Icon } from './Icon'

type FieldProps = {
  label: string
  error?: string
  help?: ReactNode
  /** Tulisan kecil "opsional" di samping label. */
  optional?: boolean
  /** Penghitung karakter di kanan label. */
  count?: string
  className?: string
  /** Render kontrol; menerima id dan aria-describedby yang sudah terhubung ke label/pesan. */
  children: (props: { id: string; 'aria-describedby'?: string; 'aria-invalid'?: boolean }) => ReactNode
}

/** Label di atas kontrol, teks bantu, dan pesan error yang dihubungkan dengan aria-describedby. */
export function Field({ label, error, help, optional, count, className = '', children }: FieldProps) {
  const id = useId()
  const describedBy = [help ? `${id}-help` : '', error ? `${id}-error` : ''].filter(Boolean).join(' ') || undefined
  return (
    <div className={`field${error ? ' has-error' : ''} ${className}`}>
      <div className="field-head">
        <label htmlFor={id}>{label}{optional && <small>opsional</small>}</label>
        {count && <small>{count}</small>}
      </div>
      {children({ id, 'aria-describedby': describedBy, 'aria-invalid': error ? true : undefined })}
      <FieldError id={`${id}-error`} message={error} />
      {help && <p className="field-help" id={`${id}-help`}>{help}</p>}
    </div>
  )
}

export function FieldError({ id, message }: { id?: string; message?: string | null }) {
  return message ? <p className="field-error" id={id}><Icon name="warning" size={14} />{message}</p> : null
}

type TextFieldProps = Omit<FieldProps, 'children' | 'count'> & {
  value: string
  onChange: (value: string) => void
  type?: string
  placeholder?: string
  maxLength?: number
  multiline?: boolean
  rows?: number
}

export function TextField({ value, onChange, type = 'text', placeholder, maxLength, multiline, rows = 3, ...field }: TextFieldProps) {
  // Penghitung hanya muncul saat mendekati batas, supaya form tidak ramai.
  const count = maxLength && value.length > maxLength * 0.7 ? `${value.length}/${maxLength}` : undefined
  return (
    <Field {...field} count={count}>
      {props => multiline
        ? <textarea {...props} rows={rows} value={value} onChange={event => onChange(event.target.value)} placeholder={placeholder} maxLength={maxLength} />
        : <input {...props} type={type} value={value} onChange={event => onChange(event.target.value)} placeholder={placeholder} maxLength={maxLength} />}
    </Field>
  )
}

export type SelectOption<T extends string = string> = { value: T; label: string; disabled?: boolean }

export function SelectField<T extends string>({ value, onChange, options, ...field }: Omit<FieldProps, 'children' | 'count'> & {
  value: T
  onChange: (value: T) => void
  options: readonly SelectOption<T>[]
}) {
  return (
    <Field {...field}>
      {props => (
        <select {...props} value={value} onChange={event => onChange(event.target.value as T)}>
          {options.map(option => <option key={option.value} value={option.value} disabled={option.disabled}>{option.label}</option>)}
        </select>
      )}
    </Field>
  )
}
