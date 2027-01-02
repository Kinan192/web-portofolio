import { useEffect, useMemo, useRef, useState } from 'react'
import { ApiFailure, errorMessage, toast } from './api'

type Errors = Record<string, string>

/**
 * Perilaku yang sama untuk semua form admin: tanda belum disimpan, peringatan saat keluar,
 * Ctrl+S, pesan per isian, dan lompat ke isian pertama yang salah.
 */
export function useAdminForm<T extends object>(initial: T) {
  const [saved, setSaved] = useState(initial)
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState<Errors>({})
  const [saving, setSaving] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)
  const leaving = useRef(false)
  const jumpToError = useRef(false)
  const dirty = useMemo(() => JSON.stringify(values) !== JSON.stringify(saved), [values, saved])

  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => { if (!leaving.current) event.preventDefault() }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        event.preventDefault()
        formRef.current?.requestSubmit()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [])

  // Isian pertama yang salah digulir ke tengah dan difokuskan.
  useEffect(() => {
    if (!jumpToError.current || !Object.keys(errors).length) return
    jumpToError.current = false
    const field = formRef.current?.querySelector('.field.has-error .field.has-error, .field.has-error')
    field?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    field?.querySelector<HTMLElement>('input, select, textarea')?.focus({ preventScroll: true })
  }, [errors])

  /** Mengubah isian dan menghapus pesan salahnya. `errorKey` untuk isian yang namanya berbeda di server. */
  const update = (patch: Partial<T>, errorKey?: string) => {
    const changed = errorKey ? [errorKey] : (Object.keys(patch) as (keyof T & string)[]).filter(key => patch[key] !== values[key])
    setValues(current => ({ ...current, ...patch }))
    setErrors(current => Object.fromEntries(Object.entries(current).filter(([key]) => !changed.some(name => key === name || key.startsWith(`${name}.`)))))
  }

  async function submit<R>({ problems, request, onSaved }: {
    /** Pesan validasi di browser; kosong = lanjut kirim. */
    problems: Errors
    request: () => Promise<R>
    onSaved: (result: R) => void
  }) {
    if (saving) return
    if (Object.keys(problems).length) {
      jumpToError.current = true
      setErrors(problems)
      toast('Belum disimpan. Periksa isian yang ditandai.', 'error')
      return
    }
    setErrors({})
    setSaving(true)
    try {
      const result = await request()
      setSaved(values)
      onSaved(result)
    } catch (error) {
      if (error instanceof ApiFailure) {
        jumpToError.current = true
        setErrors(error.fields)
      }
      toast(`Belum disimpan. ${errorMessage(error)}`, 'error')
    } finally {
      if (!leaving.current) setSaving(false)
    }
  }

  /** Pindah halaman tanpa peringatan, misalnya setelah data baru dibuat. */
  const leaveTo = (href: string) => {
    leaving.current = true
    window.location.href = href
  }

  return { formRef, values, saved, errors, saving, dirty, update, submit, leaveTo }
}
