import { STATUS_LABELS, type Status } from '@/lib/constants'

export function StatusBadge({ status }: { status: Status }) {
  return <span className={`status-badge is-${status}`}>{STATUS_LABELS[status]}</span>
}
