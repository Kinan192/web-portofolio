import type { Status } from '@/lib/constants'

export const STATUS_LABELS: Record<Status, string> = { draft: 'Draft', published: 'Published', archived: 'Archived' }
export function StatusBadge({ status }: { status: Status }) {
  return <span className={`status-badge is-${status}`}>{STATUS_LABELS[status]}</span>
}
