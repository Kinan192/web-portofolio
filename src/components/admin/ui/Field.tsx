import { useId, type ReactNode } from 'react'

const ErrorIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="M12 7v6M12 17h.01" /></svg>
)

type FieldProps = {
  label: string
  error?: string
  help?: ReactNode
  className?: string
  /** Render kontrol; menerima id dan aria-describedby yang sudah terhubung ke label/pesan. */
  children: (props: { id: string; 'aria-describedby'?: string; 'aria-invalid'?: boolean }) => ReactNode
}

/** Label 13 px di atas kontrol, teks bantu, dan pesan error yang dihubungkan dengan aria-describedby. */
export function Field({ label, error, help, className = '', children }: FieldProps) {
  const id = useId()
  const describedBy = [help ? `${id}-help` : '', error ? `${id}-error` : ''].filter(Boolean).join(' ') || undefined
  return (
    <div className={`field${error ? ' has-error' : ''} ${className}`}>
      <label htmlFor={id}>{label}</label>
      {children({ id, 'aria-describedby': describedBy, 'aria-invalid': error ? true : undefined })}
      {help && <p className="field-help" id={`${id}-help`}>{help}</p>}
      {error && <p className="field-error" id={`${id}-error`}><ErrorIcon />{error}</p>}
    </div>
  )
}

type TextFieldProps = {
  label: string
  value: string
  onChange: (value: string) => void
  error?: string
  help?: ReactNode
  type?: string
  placeholder?: string
  required?: boolean
  maxLength?: number
  multiline?: boolean
  className?: string
  autoComplete?: string
}

export function TextField({ label, value, onChange, error, help, type = 'text', placeholder, required, maxLength, multiline, className, autoComplete }: TextFieldProps) {
  return (
    <Field label={label} error={error} help={help} className={className}>
      {props => multiline
        ? <textarea {...props} value={value} onChange={event => onChange(event.target.value)} placeholder={placeholder} required={required} maxLength={maxLength} />
        : <input {...props} type={type} value={value} onChange={event => onChange(event.target.value)} placeholder={placeholder} required={required} maxLength={maxLength} autoComplete={autoComplete} />}
    </Field>
  )
}

export function SelectField<T extends string>({ label, value, onChange, options, error, help, className }: {
  label: string
  value: T
  onChange: (value: T) => void
  options: readonly { value: T; label: string }[]
  error?: string
  help?: ReactNode
  className?: string
}) {
  return (
    <Field label={label} error={error} help={help} className={className}>
      {props => (
        <select {...props} value={value} onChange={event => onChange(event.target.value as T)}>
          {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      )}
    </Field>
  )
}
