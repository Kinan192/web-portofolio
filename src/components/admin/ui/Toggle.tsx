/** Switch 36×20 px. `hideLabel` untuk sel tabel: label tetap dibaca pembaca layar. */
export function Toggle({ label, checked, onChange, help, hideLabel = false }: {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
  help?: string
  hideLabel?: boolean
}) {
  return (
    <label className="toggle">
      <input type="checkbox" role="switch" checked={checked} onChange={event => onChange(event.target.checked)} />
      <span className="toggle-track" aria-hidden="true" />
      <span className={hideLabel ? 'sr-only' : 'toggle-text'}>{label}{help && <small>{help}</small>}</span>
    </label>
  )
}
