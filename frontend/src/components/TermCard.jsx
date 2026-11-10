import { FIELD_STATUS_LABELS } from '../services/contract.js'

export default function TermCard({ field, label, term, clarifications = [], onClarify }) {
  const statusLabel = FIELD_STATUS_LABELS[term.status] || term.status
  const value = term.status === 'missing' ? 'Not mentioned yet'
    : term.status === 'conflicting' ? 'Needs clarification'
      : term.status === 'ambiguous' ? 'Could mean more than one thing'
        : `${term.value ?? '—'}${label === 'Daily wage' && term.currency ? ` ${term.currency}` : ''}`

  return <article className={'term ' + term.status}>
    <div><b>{label}</b><span className={'badge ' + term.status}>{statusLabel}</span></div>
    <strong>{value}</strong>
    {term.evidence?.map((evidence, index) => <blockquote key={`${evidence.message_id || evidence.speaker}-${index}`}>
      <small>{evidence.speaker === 'worker' ? 'WORKER SAID' : 'CONTRACTOR SAID'}</small>
      {evidence.original_text}{evidence.translated_text && <i>{evidence.translated_text}</i>}
    </blockquote>)}
    {clarifications.map((item, index) => <blockquote className="clarification-evidence" key={`clarification-${index}`}>
      <small>{item.speaker === 'you' ? 'YOUR CLARIFICATION' : `${item.speaker.toUpperCase()} CLARIFICATION`}</small>
      {item.original_text}
    </blockquote>)}
    {term.status !== 'agreed' && <button className="clarify-button" onClick={() => onClarify(field)}>{term.status === 'conflicting' ? 'Clarify this difference' : 'Add details'} →</button>}
  </article>
}
