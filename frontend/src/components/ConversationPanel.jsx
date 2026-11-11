import { useState } from 'react'
import Button from './ui/Button.jsx'
import VoiceRecorder from './VoiceRecorder.jsx'

const languageNames = { hi: 'Hindi', mr: 'Marathi' }

export default function ConversationPanel({ messages, worker, contractor, speaker, setSpeaker, draft, setDraft, onSubmit, onAddVoice, busy, readOnly = false }) {
  const [englishVisible, setEnglishVisible] = useState({})
  const participant = speaker === 'worker' ? worker : contractor
  const nextParticipant = speaker === 'worker' ? contractor : worker
  const language = languageNames[participant.language] || participant.language
  return <>
    <section className="chat">
      <header className="conversation-header"><h2 className="conversation-title">Conversation</h2>{readOnly ? <span className="sample-turn-label">Sample · alternating speakers</span> : <div className="turn-controls"><span className="active-turn" aria-live="polite">Turn: <strong>{participant.name || (speaker === 'worker' ? 'Worker' : 'Contractor')}</strong> · {language}</span><button type="button" onClick={() => setSpeaker(speaker === 'worker' ? 'contractor' : 'worker')}>Hand to {nextParticipant.name || (speaker === 'worker' ? 'Contractor' : 'Worker')} →</button></div>}</header>
      <div className="messages">
        {messages.length === 0 && <div className="empty"><b>Start with the important details.</b><span>Wages, hours, food, accommodation, and anything else you discussed.</span></div>}
        {messages.map((message) => {
          const recipient = message.speaker === 'worker' ? contractor : worker
          const showEnglish = Boolean(englishVisible[message.message_id])
          return <article className={'message ' + message.speaker} key={message.message_id}>
            <small>{message.speaker === 'worker' ? worker.name || 'Worker' : contractor.name || 'Contractor'} · {languageNames[message.language] || message.language}</small>
            <p>{message.original_text}</p>
            {message.translated_text && <div className="translation">
              <small>{message.translated_language ? `${languageNames[message.translated_language] || message.translated_language} for ${recipient.name || (message.speaker === 'worker' ? 'contractor' : 'worker')}` : 'Translation'}</small>
              <p>{message.translated_text}</p>
              {message.english_text && <><button type="button" className="translation-toggle" onClick={() => setEnglishVisible((current) => ({ ...current, [message.message_id]: !current[message.message_id] }))}>{showEnglish ? 'Hide English' : 'Show English'}</button>{showEnglish && <p className="english-translation">{message.english_text}</p>}</>}
            </div>}
            {message.local_audio_url && <div className="message-audio"><audio controls src={message.local_audio_url}>Audio playback is unavailable in this browser.</audio><a href={message.local_audio_url} download={message.local_audio_name || (message.message_id + '-recording.webm')}>Download recording</a></div>}
          </article>
        })}
      </div>
      {!readOnly && <form onSubmit={onSubmit}>
        <div className="composer"><textarea value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Type what was discussed…" /><Button variant="send" type="submit" disabled={!draft.trim() || busy} aria-label="Add statement">{busy ? '…' : '↑'}</Button></div>
      </form>}
    </section>
    {!readOnly && <VoiceRecorder key={speaker} language={participant.language} onSubmit={onAddVoice} busy={busy} />}
  </>
}