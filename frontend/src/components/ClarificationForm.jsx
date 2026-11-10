import Button from './ui/Button.jsx'
import Card from './ui/Card.jsx'
import FormField from './ui/FormField.jsx'

export default function ClarificationForm({ fieldLabel, evidence, role, setRole, worker, contractor, apiMode, draft, setDraft, onSubmit, onCancel, busy }) {
  const participants = [{ value: 'worker', label: worker.name || 'Worker' }, { value: 'contractor', label: contractor.name || 'Contractor' }]
  return <Card as="form" className="clarification-panel" onSubmit={onSubmit}>
    <header><strong>Clarify: {fieldLabel}</strong><Button variant="quiet" type="button" onClick={onCancel}>Cancel</Button></header>
    <p>These statements remain part of the agreement:</p>
    {evidence?.map((item, index) => <blockquote key={`${item.speaker}-${index}`}><small>{item.speaker === 'worker' ? 'WORKER SAID' : 'CONTRACTOR SAID'}</small>{item.original_text}</blockquote>)}
    {apiMode === 'mock'
      ? <FormField label="Speaking as" as="select" value={role} onChange={(event) => setRole(event.target.value)} options={participants} />
      : <p className="clarification-user">Your signed-in account will be identified for this response.</p>}
    <FormField label="Your clarification" as="textarea" required value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Write what you mean or what you need clarified…" />
    <Button disabled={!draft.trim() || busy}>{busy ? 'Sending…' : 'Send clarification'}</Button>
  </Card>
}
