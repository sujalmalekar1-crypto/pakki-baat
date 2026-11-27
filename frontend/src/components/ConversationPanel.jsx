import { useState } from 'react'
import Button from './ui/Button.jsx'
import VoiceRecorder from './VoiceRecorder.jsx'
import { useT } from '../services/i18n.jsx'

export default function ConversationPanel({ messages, worker, contractor, speaker, setSpeaker, draft, setDraft, onSubmit, onAddVoice, busy, apiMode, readOnly = false }) {
  const t = useT()
  const languageNames = { hi: t('hindi'), mr: t('marathi') }
  const [englishVisible, setEnglishVisible] = useState({})
  const participant = speaker === 'worker' ? worker : contractor
  const nextParticipant = speaker === 'worker' ? contractor : worker
  const language = languageNames[participant.language] || participant.language
  return <>
    <section className="chat">
      <header className="conversation-header"><h2 className="conversation-title">{t('conversation')}</h2>{readOnly ? <span className="sample-turn-label">{t('sampleAlternating')}</span> : <div className="turn-controls"><span className="active-turn" aria-live="polite">{t('turn', { name: participant.name || t(speaker), language })}</span><button type="button" onClick={() => setSpeaker(speaker === 'worker' ? 'contractor' : 'worker')}>{t('handTo', { name: nextParticipant.name || t(speaker === 'worker' ? 'contractor' : 'worker') })}</button></div>}</header>
      <div className="messages">
        {messages.length === 0 && <div className="empty"><b>{t('emptyConversationTitle')}</b><span>{t('emptyConversationHint')}</span></div>}
        {messages.map((message) => {
          const recipient = message.speaker === 'worker' ? contractor : worker
          const showEnglish = Boolean(englishVisible[message.message_id])
          const targetLanguage = languageNames[message.translated_language] || message.translated_language
          return <article className={'message ' + message.speaker} key={message.message_id}>
            <small>{message.speaker === 'worker' ? worker.name || t('worker') : contractor.name || t('contractor')} · {languageNames[message.language] || message.language}</small>
            <p lang={message.language}>{message.original_text}</p>
            {message.translated_text && <div className="translation">
              <small>{message.translated_language ? t('translationFor', { language: targetLanguage, name: recipient.name || t(message.speaker === 'worker' ? 'contractor' : 'worker') }) : t('translation')}</small>
              <p lang={message.translated_language}>{message.translated_text}</p>
              {message.english_text && <><button type="button" className="translation-toggle" onClick={() => setEnglishVisible((current) => ({ ...current, [message.message_id]: !current[message.message_id] }))}>{showEnglish ? t('hideEnglish') : t('showEnglish')}</button>{showEnglish && <p className="english-translation" lang="en">{message.english_text}</p>}</>}
            </div>}
            {message.local_audio_url && <div className="message-audio"><audio controls src={message.local_audio_url}>{t('audioPlaybackUnavailable')}</audio><a href={message.local_audio_url} download={message.local_audio_name || (message.message_id + '-recording.wav')}>{t('downloadRecording')}</a></div>}
          </article>
        })}
      </div>
      {!readOnly && <form onSubmit={onSubmit}>
        <div className="composer"><textarea value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={t('inputPlaceholder')} aria-label={t('inputPlaceholder')} /><Button variant="send" type="submit" disabled={!draft.trim() || busy} aria-label={t('addStatement')}>{busy ? '…' : '↑'}</Button></div>
      </form>}
    </section>
    {!readOnly && <VoiceRecorder key={speaker} language={participant.language} onSubmit={onAddVoice} busy={busy} autoTranscribe={apiMode === 'real'} />}
  </>
}