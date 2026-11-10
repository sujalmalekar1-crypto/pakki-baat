import Button from './ui/Button.jsx'
import Card from './ui/Card.jsx'
import StatusBadge from './ui/StatusBadge.jsx'

export default function TermCard({ field, label, term, clarifications = [], onClarify }) {
  const value = term.status === 'missing' ? 'Not mentioned yet'
    : term.status === 'conflicting' ? 'Needs clarification'
      : term.status === 'ambiguous' ? 'Could mean more than one thing'
        : `${term.value ?? '—'}${label === 'Daily wage' && term.currency ? ` ${term.currency}` : ''}`

  return <Card as="article" className={'term ' + term.status}>
    <div><b>{label}</b><StatusBadge status={term.status} /></div>
    <strong>{value}</strong>
    {term.evidence?.map((evidence, index) => <blockquote key={`${evidence.message_id || evidence.speaker}-${index}`}>
      <small>{evidence.speaker === 'worker' ? 'WORKER SAID' : 'CONTRACTOR SAID'}</small>
      {evidence.original_text}{evidence.translated_text && <i>{evidence.translated_text}</i>}
    </blockquote>)}
    {clarifications.map((item, index) => <blockquote className="clarification-evidence" key={`clarification-${index}`}>
      <small>{item.speaker === 'you' ? 'YOUR CLARIFICATION' : `${item.speaker.toUpperCase()} CLARIFICATION`}</small>
      {item.original_text}
    </blockquote>)}
    {term.status !== 'agreed' && <Button variant="quiet" className="clarify-button" onClick={() => onClarify(field)}>{term.status === 'conflicting' ? 'Clarify this difference' : 'Add details'} →</Button>}
  </Card>
}
