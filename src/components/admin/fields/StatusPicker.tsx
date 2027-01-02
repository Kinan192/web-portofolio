import { STATUS, STATUS_LABELS, type Status } from '@/lib/constants'

const STATUS_HELP: Record<Status, string> = {
  draft: 'Hanya terlihat di dashboard.',
  published: 'Bisa dilihat semua orang.',
}

/** Pilihan draf atau tayang di sisi kanan form. */
export default function StatusPicker({ value, onChange }: { value: Status; onChange: (value: Status) => void }) {
  return (
    <fieldset className="status-picker">
      <legend className="sr-only">Status</legend>
      {STATUS.map(status => (
        <label key={status}>
          <input type="radio" name="status" checked={value === status} onChange={() => onChange(status)} />
          <span><strong>{STATUS_LABELS[status]}</strong><small>{STATUS_HELP[status]}</small></span>
        </label>
      ))}
    </fieldset>
  )
}
