import { useEffect, useRef, type ReactNode } from 'react'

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
