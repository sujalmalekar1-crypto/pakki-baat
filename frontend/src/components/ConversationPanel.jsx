export default function ConversationPanel({ messages, worker, contractor, speaker, setSpeaker, draft, setDraft, onSubmit, busy }) {
  return <section className="chat">
    <header>Conversation</header>
    <div className="messages">
      {messages.length === 0 && <div className="empty"><b>Start with the important details.</b><span>Wages, hours, food, accommodation, and anything else you discussed.</span></div>}
      {messages.map((message) => <article className={'message ' + message.speaker} key={message.message_id}>
        <small>{message.speaker === 'worker' ? worker.name || 'Worker' : contractor.name || 'Contractor'} · {message.language}</small>
        <p>{message.original_text}</p>
        {message.translated_text && <div className="translation">{message.translated_text}</div>}
      </article>)}
    </div>
    <form onSubmit={onSubmit}>
      <label>Speaking as<select value={speaker} onChange={(event) => setSpeaker(event.target.value)}><option value="worker">{worker.name || 'Worker'}</option><option value="contractor">{contractor.name || 'Contractor'}</option></select></label>
      <div className="composer"><textarea value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Type what was discussed…" /><button className="send" disabled={!draft.trim() || busy} aria-label="Add statement">{busy ? '…' : '↑'}</button></div>
    </form>
  </section>
}
