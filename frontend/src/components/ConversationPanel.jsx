import Button from './ui/Button.jsx'
import FormField from './ui/FormField.jsx'
import VoiceRecorder from './VoiceRecorder.jsx'

export default function ConversationPanel({ messages, worker, contractor, speaker, setSpeaker, draft, setDraft, onSubmit, onAddVoice, busy }) {
  const participant = speaker === 'worker' ? worker : contractor
  return <>
    <section className="chat">
      <header>Conversation</header>
      <div className="messages">
        {messages.length === 0 && <div className="empty"><b>Start with the important details.</b><span>Wages, hours, food, accommodation, and anything else you discussed.</span></div>}
        {messages.map((message) => <article className={'message ' + message.speaker} key={message.message_id}>
          <small>{message.speaker === 'worker' ? worker.name || 'Worker' : contractor.name || 'Contractor'} · {message.language}</small>
          <p>{message.original_text}</p>
          {message.translated_text && <div className="translation">{message.translated_text}</div>}{message.local_audio_url && <div className="message-audio"><audio controls src={message.local_audio_url}>Audio playback is unavailable in this browser.</audio><a href={message.local_audio_url} download={message.local_audio_name || (message.message_id + "-recording.webm")}>Download recording</a></div>}
        </article>)}
      </div>
      <form onSubmit={onSubmit}>
        <FormField label="Speaking as" as="select" value={speaker} onChange={(event) => setSpeaker(event.target.value)} options={[{ value: 'worker', label: worker.name || 'Worker' }, { value: 'contractor', label: contractor.name || 'Contractor' }]} />
        <div className="composer"><textarea value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Type what was discussed…" /><Button variant="send" type="submit" disabled={!draft.trim() || busy} aria-label="Add statement">{busy ? '…' : '↑'}</Button></div>
      </form>
    </section>
    <VoiceRecorder key={speaker} language={participant.language} onSubmit={onAddVoice} busy={busy} />
  </>
}