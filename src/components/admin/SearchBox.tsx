import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { SearchItem } from '@/server/queries/admin/shell'
import { api, errorMessage } from './api'
import { Icon, type IconName } from './ui'

const ICONS: Record<string, IconName> = {
  Proyek: 'project', Sertifikat: 'certificate', Pengalaman: 'timeline', Skill: 'skill', Teknologi: 'technology', Kategori: 'category', Kontak: 'contact',
}
const LIMIT = 8

/** Mencari semua isi dashboard. Ctrl+K dari halaman mana pun; panah dan Enter untuk membuka. */
export default function SearchBox() {
  const id = useId()
  const root = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const requested = useRef(false)
  const [items, setItems] = useState<SearchItem[] | null>(null)
  const [failure, setFailure] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)

  const load = async () => {
    if (requested.current) return
    requested.current = true
    setFailure(null)
    try {
      setItems(await api<SearchItem[]>('/api/admin/search'))
    } catch (error) {
      requested.current = false
      setFailure(errorMessage(error))
    }
  }

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); input.current?.select(); input.current?.focus() }
    }
    const onPointerDown = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false) }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown)
    return () => { document.removeEventListener('keydown', onKeyDown); document.removeEventListener('pointerdown', onPointerDown) }
  }, [])

  const needle = query.trim().toLowerCase()
  const results = useMemo(() => (needle
    ? (items ?? []).filter(item => `${item.title} ${item.kind}`.toLowerCase().includes(needle))
      .sort((a, b) => Number(b.title.toLowerCase().startsWith(needle)) - Number(a.title.toLowerCase().startsWith(needle))).slice(0, LIMIT)
    : []), [items, needle])
  const showList = open && Boolean(needle)

  return (
    <div className="global-search" ref={root} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false) }}>
      <Icon name="search" size={17} />
      <input ref={input} type="search" role="combobox" placeholder="Cari…" aria-label="Cari isi dashboard" autoComplete="off"
        aria-expanded={showList} aria-controls={`${id}-list`} aria-activedescendant={showList && results[active] ? `${id}-${active}` : undefined}
        value={query}
        onFocus={() => { load(); setOpen(true) }}
        onChange={event => { setQuery(event.target.value); setActive(0); setOpen(true) }}
        onKeyDown={event => {
          if (event.key === 'ArrowDown') { event.preventDefault(); setActive(index => Math.min(index + 1, results.length - 1)) }
          if (event.key === 'ArrowUp') { event.preventDefault(); setActive(index => Math.max(index - 1, 0)) }
          if (event.key === 'Enter' && results[active]) window.location.href = results[active].href
          if (event.key === 'Escape') { setOpen(false); input.current?.blur() }
        }} />
      <kbd aria-hidden="true">Ctrl K</kbd>
      {showList && (
        <div className="search-results">
          {failure ? <p>{failure}</p> : !items ? <p>Memuat…</p> : !results.length ? <p>Tidak ada yang cocok dengan "{query.trim()}".</p> : null}
          <ul id={`${id}-list`} role="listbox">
            {results.map((item, index) => (
              <li key={item.href} id={`${id}-${index}`} role="option" aria-selected={index === active}>
                <a href={item.href} tabIndex={-1} onPointerMove={() => setActive(index)}><Icon name={ICONS[item.kind] ?? 'project'} size={17} /><span>{item.title}</span><small>{item.kind}</small></a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
