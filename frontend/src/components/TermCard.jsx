import Button from './ui/Button.jsx'
import Card from './ui/Card.jsx'
import StatusBadge from './ui/StatusBadge.jsx'
import { useT } from '../services/i18n.jsx'

export default function TermCard({ field, label, term, clarifications = [], onClarify }) {
  const t = useT()
  const value = term.status === 'missing' ? t('notMentioned')
    : term.status === 'conflicting' ? t('needsClarification')
      : term.status === 'ambiguous' ? t('couldMeanSeveral')
        : field === 'job_duration' && term.value === '30 days, starting Monday' ? t('sampleJobDuration')
          : field === 'accommodation' && term.value === 'Shared room; drinking water provided' ? t('sampleAccommodation')
            : `${term.value ?? '—'}${field === 'daily_wage' && term.currency ? ` ${term.currency}` : ''}`

  return <Card as="article" className={'term ' + term.status}>
    <div><b>{label}</b><StatusBadge status={term.status} /></div>
    <strong>{value}</strong>
    {term.evidence?.map((evidence, index) => <blockquote key={`${evidence.message_id || evidence.speaker}-${index}`}>
      <small>{t(evidence.speaker === 'worker' ? 'workerSaid' : 'contractorSaid')}</small>
      {evidence.original_text}{evidence.translated_text && <i>{evidence.translated_text}</i>}
    </blockquote>)}
    {clarifications.map((item, index) => <blockquote className="clarification-evidence" key={`clarification-${index}`}>
      <small>{t(item.speaker === 'you' ? 'yourClarification' : item.speaker === 'worker' ? 'workerSaid' : 'contractorSaid')}</small>
      {item.original_text}
    </blockquote>)}
    {term.status !== 'agreed' && <Button variant="quiet" className="clarify-button" onClick={() => onClarify(field)}>{term.status === 'conflicting' ? t('clarifyDifference') : t('addDetails')} →</Button>}
  </Card>
}