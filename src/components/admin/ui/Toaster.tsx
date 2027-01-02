import { useEffect, useRef, useState } from 'react'
import { takePendingToast, TOAST_EVENT, type ToastKind } from '../api'
import { Icon } from './Icon'

type Item = { id: number; message: string; kind: ToastKind }
const DURATION: Record<ToastKind, number> = { success: 3500, error: 8000 }

/** Pemberitahuan di pojok kanan bawah. Pesan galat tampil lebih lama dan bisa ditutup. */
export function Toaster() {
  const [items, setItems] = useState<Item[]>([])
  const region = useRef<HTMLDivElement>(null)
  const close = (id: number) => setItems(current => current.filter(item => item.id !== id))

  useEffect(() => {
    let nextId = 0
    const push = (message: string, kind: ToastKind) => {
      const id = ++nextId
      setItems(current => [...current.slice(-2), { id, message, kind }])
      window.setTimeout(() => close(id), DURATION[kind])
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

  // Popover dibuka ulang supaya pemberitahuan selalu di atas dialog dan panel yang sedang terbuka.
  useEffect(() => {
    const element = region.current
    if (!element) return
    if (element.matches(':popover-open')) element.hidePopover()
    if (items.length) element.showPopover()
  }, [items])

  return (
    <div ref={region} popover="manual" className="toast-region" role="status" aria-live="polite">
      {items.map(item => (
        <div key={item.id} className={`toast is-${item.kind}`}>
          <Icon name={item.kind === 'error' ? 'warning' : 'check'} size={16} />
          <span>{item.message}</span>
          <button type="button" aria-label="Tutup pemberitahuan" onClick={() => close(item.id)}><Icon name="close" size={14} /></button>
        </div>
      ))}
    </div>
  )
}
