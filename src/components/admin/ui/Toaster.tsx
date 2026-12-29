import { useEffect, useState } from 'react'
import { takePendingToast, TOAST_EVENT, type ToastKind } from '../api'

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
