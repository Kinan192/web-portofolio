import { useEffect, useRef, useState } from 'react'
import { Icon, type IconName } from './Icon'

export type MenuItem = { label: string; icon: IconName; danger?: boolean; disabled?: boolean } & ({ href: string } | { onSelect: () => void })

/** Menu "⋯" di ujung baris tabel. Panah atas/bawah memindahkan fokus, Escape menutup. */
export function RowMenu({ label, items }: { label: string; items: MenuItem[] }) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    root.current?.querySelector<HTMLElement>('[role=menuitem]')?.focus()
    const onPointerDown = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false) }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (!open) return
    if (event.key === 'Escape') { event.stopPropagation(); setOpen(false); trigger.current?.focus() }
    if (event.key === 'Tab') setOpen(false)
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const options = [...root.current!.querySelectorAll<HTMLElement>('[role=menuitem]:not(:disabled)')]
      const index = options.indexOf(document.activeElement as HTMLElement)
      options[(index + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length]?.focus()
    }
  }

  return (
    <div className="row-menu" ref={root} onKeyDown={onKeyDown}>
      <button ref={trigger} type="button" className="icon-button" aria-haspopup="menu" aria-expanded={open} aria-label={`Tindakan untuk ${label}`} onClick={() => setOpen(value => !value)}>
        <Icon name="more" />
      </button>
      {open && (
        <div className="row-menu-list" role="menu">
          {items.map(item => 'href' in item
            ? <a key={item.label} role="menuitem" href={item.href} target={item.href.startsWith('/admin') && !item.href.endsWith('/preview') ? undefined : '_blank'} rel="noopener noreferrer" onClick={() => setOpen(false)}><Icon name={item.icon} size={16} />{item.label}</a>
            : <button key={item.label} type="button" role="menuitem" className={item.danger ? 'is-danger' : undefined} disabled={item.disabled} onClick={() => { setOpen(false); item.onSelect() }}><Icon name={item.icon} size={16} />{item.label}</button>)}
        </div>
      )}
    </div>
  )
}
