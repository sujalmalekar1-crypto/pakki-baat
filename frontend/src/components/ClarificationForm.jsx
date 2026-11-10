export default function ClarificationForm({ fieldLabel, evidence, role, setRole, worker, contractor, apiMode, draft, setDraft, onSubmit, onCancel, busy }) {
  return <form className="clarification-panel" onSubmit={onSubmit}>
    <header><strong>Clarify: {fieldLabel}</strong><button type="button" className="link" onClick={onCancel}>Cancel</button></header>
    <p>These statements remain part of the agreement:</p>
    {evidence?.map((item, index) => <blockquote key={`${item.speaker}-${index}`}><small>{item.speaker === 'worker' ? 'WORKER SAID' : 'CONTRACTOR SAID'}</small>{item.original_text}</blockquote>)}
    {apiMode === 'mock'
      ? <label>Speaking as<select value={role} onChange={(event) => setRole(event.target.value)}><option value="worker">{worker.name || 'Worker'}</option><option value="contractor">{contractor.name || 'Contractor'}</option></select></label>
      : <p className="clarification-user">Your signed-in account will be identified for this response.</p>}
    <textarea required value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Write what you mean or what you need clarified…" />
    <button className="primary" disabled={!draft.trim() || busy}>{busy ? 'Sending…' : 'Send clarification'}</button>
  </form>
}
