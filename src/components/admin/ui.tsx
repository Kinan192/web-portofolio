import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { takePendingToast, TOAST_EVENT, type ToastKind } from './api'

export const STATUS_LABELS = { draft: 'Draft', published: 'Published', archived: 'Archived' } as const
export type Status = keyof typeof STATUS_LABELS

export function StatusBadge({ status }: { status: Status }) {
  return <span className={`status-badge is-${status}`}>{STATUS_LABELS[status]}</span>
}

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

/** Switch 40×22 px. */
export function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="toggle">
      <input type="checkbox" role="switch" checked={checked} onChange={event => onChange(event.target.checked)} />
      <span className="toggle-track" aria-hidden="true" />
      {label}
    </label>
  )
}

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

/** Dialog konfirmasi native `<dialog>`. */
export function ConfirmDialog({ open, title, message, confirmLabel = 'Hapus', busy, onConfirm, onCancel }: {
  open: boolean
  title: string
  message: ReactNode
  confirmLabel?: string
  busy?: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])
  return (
    <dialog ref={ref} className="admin-dialog" onCancel={event => { event.preventDefault(); onCancel() }} aria-labelledby={`${title}-title`}>
      <h2 id={`${title}-title`}>{title}</h2>
      <p>{message}</p>
      <div className="dialog-actions">
        <button type="button" className="button secondary" onClick={onCancel} autoFocus>Batal</button>
        <button type="button" className="button danger" onClick={onConfirm} disabled={busy}>{busy ? 'Menghapus…' : confirmLabel}</button>
      </div>
    </dialog>
  )
}

export function EmptyState({ message, action }: { message: string; action?: ReactNode }) {
  return (
    <div className="empty-state">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 7.5 12 3l9 4.5-9 4.5-9-4.5Z" /><path d="m3 12 9 4.5 9-4.5M3 16.5 12 21l9-4.5" /></svg>
      <p>{message}</p>
      {action}
    </div>
  )
}

/** Toast pojok kanan bawah, hilang setelah 4 detik. */
export function Toaster() {
  const [items, setItems] = useState<{ id: number; message: string; kind: ToastKind }[]>([])
  useEffect(() => {
    let nextId = 0
    const push = (message: string, kind: ToastKind) => {
      const id = ++nextId
      setItems(current => [...current, { id, message, kind }])
      window.setTimeout(() => setItems(current => current.filter(item => item.id !== id)), 4000)
    }
    const onToast = (event: Event) => {
      const { message, kind } = (event as CustomEvent<{ message: string; kind: ToastKind }>).detail
      push(message, kind)
    }
    window.addEventListener(TOAST_EVENT, onToast)
    const pending = takePendingToast()
    if (pending) push(pending.message, pending.kind)
    return () => window.removeEventListener(TOAST_EVENT, onToast)
  }, [])
  return (
    <div className="toast-region" role="status" aria-live="polite">
      {items.map(item => <div key={item.id} className={`toast${item.kind === 'error' ? ' is-error' : ''}`}>{item.message}</div>)}
    </div>
  )
}

export const formatDate = (value: Date | string | number | null | undefined) => {
  if (!value) return '—'
  return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' }).format(new Date(value))
}
