import { useEffect, useId, useRef, type ReactNode } from 'react'

/** Dialog konfirmasi native `<dialog>`. */
export function ConfirmDialog({ open, title, message, confirmLabel = 'Hapus', cancelLabel = 'Batal', danger = true, busy, onConfirm, onCancel }: {
  open: boolean
  title: string
  message: ReactNode
  confirmLabel?: string
  cancelLabel?: string
  danger?: boolean
  busy?: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  const id = useId()
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])
  return (
    <dialog ref={ref} className="admin-dialog" aria-labelledby={id} onCancel={event => { event.preventDefault(); event.stopPropagation(); onCancel() }}>
      <h2 id={id}>{title}</h2>
      <p>{message}</p>
      <div className="dialog-actions">
        <button type="button" className="button secondary" onClick={onCancel} autoFocus>{cancelLabel}</button>
        <button type="button" className={`button ${danger ? 'danger' : 'primary'}`} onClick={onConfirm} disabled={busy}>{busy ? 'Memproses…' : confirmLabel}</button>
      </div>
    </dialog>
  )
}
