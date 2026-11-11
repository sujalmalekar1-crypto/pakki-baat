import Button from './ui/Button.jsx'
import Card from './ui/Card.jsx'
import FormField from './ui/FormField.jsx'
import { useT } from '../services/i18n.jsx'

export default function ClarificationForm({ fieldLabel, evidence, role, setRole, worker, contractor, apiMode, draft, setDraft, onSubmit, onCancel, busy }) {
  const t = useT()
  const participants = [{ value: 'worker', label: worker.name || t('worker') }, { value: 'contractor', label: contractor.name || t('contractor') }]
  return <Card as="form" className="clarification-panel" onSubmit={onSubmit}>
    <header><strong>{t('clarify', { field: fieldLabel })}</strong><Button variant="quiet" type="button" onClick={onCancel}>{t('cancel')}</Button></header>
    <p>{t('statementsRemain')}</p>
    {evidence?.map((item, index) => <blockquote key={`${item.speaker}-${index}`}><small>{t(item.speaker === 'worker' ? 'workerSaid' : 'contractorSaid')}</small>{item.original_text}</blockquote>)}
    {apiMode === 'mock'
      ? <FormField label={t('speakingAs')} as="select" value={role} onChange={(event) => setRole(event.target.value)} options={participants} />
      : <p className="clarification-user">{t('signedInIdentity')}</p>}
    <FormField label={t('yourClarificationLabel')} as="textarea" required value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={t('clarificationPlaceholder')} />
    <Button disabled={!draft.trim() || busy}>{busy ? t('sending') : t('sendClarification')}</Button>
  </Card>
}