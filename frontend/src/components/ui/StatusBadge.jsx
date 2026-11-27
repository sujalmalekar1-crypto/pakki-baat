import { useT } from '../../services/i18n.jsx'

export default function StatusBadge({ status, label }) {
  const t = useT()
  return <span className={`badge ${status}`}><span className="status-dot" aria-hidden="true" />{label || t(`status_${status}`)}</span>
}