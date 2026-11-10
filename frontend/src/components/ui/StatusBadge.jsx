import { FIELD_STATUS_LABELS } from '../../services/contract.js'

export default function StatusBadge({ status, label }) {
  return <span className={`badge ${status}`}><span className="status-dot" aria-hidden="true" />{label || FIELD_STATUS_LABELS[status] || status}</span>
}
