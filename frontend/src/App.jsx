import { useEffect, useRef, useState } from 'react'
import { api, apiMode, getDemoScenario } from './services/api.js'
import { mockApi } from './services/mockApi.js'
import { AGREEMENT_STATUSES } from './services/contract.js'
import { LocaleProvider, translate, useT } from './services/i18n.jsx'
import ParticipantCard from './components/ParticipantCard.jsx'
import ConversationPanel from './components/ConversationPanel.jsx'
import TermCard from './components/TermCard.jsx'
import ClarificationForm from './components/ClarificationForm.jsx'
import ConfirmationPanel from './components/ConfirmationPanel.jsx'
import './App.css'

function getAutomaticInterfaceLanguage() {
  const preferences = navigator.languages?.length ? navigator.languages : [navigator.language]
  const supportedLanguage = preferences
    .map((preference) => preference?.toLowerCase().split(/[-_]/)[0])
    .find((language) => ['en', 'hi', 'mr'].includes(language))
  return supportedLanguage || 'en'
}

export default function App() {
  const [screen, setScreen] = useState('home')
  const [interfaceLanguage, setInterfaceLanguage] = useState('auto')
  const [worker, setWorker] = useState({ name: '', language: 'hi' })
  const [contractor, setContractor] = useState({ name: '', language: 'mr' })
  const [conversationId, setConversationId] = useState(null)
  const [speaker, setSpeaker] = useState('worker')
  const [messages, setMessages] = useState([])
  const messagesRef = useRef(messages)
  useEffect(() => { messagesRef.current = messages }, [messages])
  useEffect(() => () => { messagesRef.current.forEach((message) => { if (message.local_audio_url) URL.revokeObjectURL(message.local_audio_url) }) }, [])
  const [draft, setDraft] = useState('')
  const [agreement, setAgreement] = useState(null)
  const [demo, setDemo] = useState(false)
  const [confirmed, setConfirmed] = useState([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [clarifyingField, setClarifyingField] = useState(null)
  const [clarificationDraft, setClarificationDraft] = useState('')
  const [clarificationRole, setClarificationRole] = useState('worker')
  const [clarifications, setClarifications] = useState({})
  const [clarificationNotice, setClarificationNotice] = useState('')

  function releaseRecordings() {
    messagesRef.current.forEach((message) => { if (message.local_audio_url) URL.revokeObjectURL(message.local_audio_url) })
    messagesRef.current = []
  }

  function openDemo() {
    releaseRecordings()
    const scenario = getDemoScenario()
    setWorker({ name: 'Ramesh', language: 'mr' })
    setSpeaker('worker')
    setContractor({ name: 'Amit', language: 'hi' })
    setConversationId(scenario.agreement.conversation_id)
    setMessages(scenario.messages); setAgreement(scenario.agreement)
    setConfirmed([]); setDemo(true); setError(''); setScreen('conversation')
    setClarifications({}); setClarificationNotice(''); setClarifyingField(null)
  }

  function endSession() {
    if (apiMode === 'mock') mockApi.clearSession(conversationId, agreement?.agreement_id)
    releaseRecordings()
    setWorker({ name: '', language: 'hi' }); setContractor({ name: '', language: 'mr' })
    setConversationId(null); setMessages([]); setDraft(''); setAgreement(null); setConfirmed([])
    setClarifications({}); setClarificationNotice(''); setClarifyingField(null)
    setClarificationDraft(''); setClarificationRole('worker')
    setError(''); setDemo(false); setSpeaker('worker'); setScreen('home')
  }

  function newAgreement() {
    releaseRecordings()
    setConversationId(null); setMessages([]); setAgreement(null); setConfirmed([])
    setError(''); setDemo(false); setSpeaker('worker'); setScreen('setup')
    setClarifications({}); setClarificationNotice(''); setClarifyingField(null)
  }

  async function createConversation() {
    setBusy(true); setError('')
    try {
      const result = await api.createConversation({ worker, contractor })
      setConversationId(result.conversation_id); setScreen('conversation')
    } catch (cause) {
      setError(cause.message || t('errorStartConversation'))
    } finally { setBusy(false) }
  }

  async function sendMessage(text, language, audioUrl = null, audioFileName = null) {
    if (!text.trim() || !conversationId) return false
    setBusy(true); setError('')
    try {
      const result = await api.addMessage(conversationId, { original_text: text.trim(), language, input_type: 'text' }, { mockSpeaker: speaker })
      setMessages((all) => [...all, audioUrl ? { ...result, local_audio_url: audioUrl, local_audio_name: audioFileName } : result])
      return true
    } catch (cause) {
      setError(cause.code === 'TRANSLATION_PROVIDER_FAILED' || cause.status === 500 ? t('translationUnavailable') : (cause.message || t('errorAddStatement')))
      return false
    } finally { setBusy(false) }
  }

  async function addMessage(event) {
    event.preventDefault()
    const participant = speaker === 'worker' ? worker : contractor
    if (await sendMessage(draft, participant.language)) setDraft('')
  }

  async function addVoiceMessage(payload, language, audioUrl, audioFileName) {
    if (apiMode === 'real' && !demo) {
      if (!conversationId) return false
      setBusy(true); setError('')
      try {
        const result = await api.addVoiceMessage(conversationId, payload, language, { mockSpeaker: speaker, fileName: audioFileName })
        setMessages((all) => [...all, { ...result, local_audio_url: audioUrl, local_audio_name: audioFileName }])
        return true
      } catch (cause) {
        setError(cause.code === 'VOICE_PROVIDER_FAILED' || cause.status === 500 ? t('voiceProviderUnavailable') : (cause.message || t('errorAddStatement')))
        return false
      } finally { setBusy(false) }
    }
    return sendMessage(payload, language, audioUrl, audioFileName)
  }

  async function extractAgreement() {
    if (!conversationId) return
    if (demo) { setScreen('agreement'); return }
    setBusy(true); setError('')
    try {
      const result = apiMode === 'real' ? await api.getSummary(conversationId) : await api.extractAgreement({ conversation_id: conversationId })
      setAgreement(result); setDemo(false); setConfirmed([]); setScreen('agreement')
    } catch (cause) {
      setError(cause.message || t('errorAgreement'))
    } finally { setBusy(false) }
  }

  function startClarification(field) {
    if (apiMode === 'real' && !demo) return
    setClarifyingField(field); setClarificationDraft(''); setClarificationNotice('')
  }

  async function submitClarification(event) {
    event.preventDefault()
    if (apiMode === 'real' && !demo) return
    const text = clarificationDraft.trim()
    if (!text || !clarifyingField || !agreement) return
    const participant = clarificationRole === 'worker' ? worker : contractor
    setBusy(true); setError('')
    try {
      const clarificationApi = demo ? mockApi : api
      const result = await clarificationApi.submitClarification(agreement.agreement_id, {
        field: clarifyingField, original_text: text, language: participant.language,
      }, { version: agreement.version, mockRole: clarificationRole })
      const evidenceSpeaker = demo || apiMode === 'mock' ? clarificationRole : 'you'
      setClarifications((current) => ({
        ...current,
        [clarifyingField]: [...(current[clarifyingField] || []), { speaker: evidenceSpeaker, original_text: text }],
      }))
      setAgreement((current) => ({ ...current, version: result.version, status: result.status }))
      setClarificationNotice(demo || apiMode === 'mock' ? t(result.message.startsWith('Waiting') ? 'waitingOtherParticipant' : 'bothStatementsRecorded') : result.message)
      setClarifyingField(null); setClarificationDraft('')
    } catch (cause) {
      setError(cause.message || t('errorClarification'))
    } finally { setBusy(false) }
  }

  async function confirmAs(role) {
    if (!agreement || agreement.status !== 'ready_for_confirmation') return
    setBusy(true); setError('')
    try {
      const confirmationApi = demo || apiMode === 'mock' ? mockApi : api
      await confirmationApi.confirmAgreement(agreement.agreement_id, {
        version: agreement.version, decision: 'confirm',
      }, { mockRole: role })
      setConfirmed((all) => all.includes(role) ? all : [...all, role])
    } catch (cause) {
      setError(cause.message || t('errorConfirmation'))
    } finally { setBusy(false) }
  }

  const unresolvedCount = agreement?.unresolved_fields?.length ?? 0
  const realBackend = apiMode === 'real' && !demo
  const displayTerms = agreement?.details || agreement?.terms || {}
  const uiLanguage = interfaceLanguage === 'auto' ? getAutomaticInterfaceLanguage() : interfaceLanguage
  const t = (key, values) => translate(uiLanguage, key, values)

  return <LocaleProvider language={uiLanguage}><main className="app" lang={uiLanguage}>
    <header className="nav"><button className="brand" onClick={() => setScreen('home')}><b>प</b> pakki<span>baat</span></button><label className="app-language"><span>{t('appLanguage')}</span><select value={interfaceLanguage} onChange={(event) => setInterfaceLanguage(event.target.value)} aria-label={t('appLanguage')}><option value="auto">{t('automatic')}</option><option value="en">{t('english')}</option><option value="hi">{t('hindi')}</option><option value="mr">{t('marathi')}</option></select></label></header>
    {error && <div className="app-error" role="alert">{error}</div>}

    {screen === 'home' && <section className="hero">
      <div className="hero-copy"><div className="eyebrow">{t('eyebrow')}</div><h1>{t('heroTitle')}<br /><em>{t('heroEmphasis')}</em></h1><p>{t('heroDescription')}</p><div className="actions"><button className="primary" onClick={newAgreement}>{t('startAgreement')} <span>↗</span></button><button className="link" onClick={openDemo}>{t('exploreSample')}</button></div><small>{t('sharedReview')}</small></div>
      <div className="preview"><div className="preview-tag">{t('previewLabel')} <span>01</span></div><h2>{t('previewTitle')}</h2><div className="preview-row"><b>₹</b><div><small>{t('dailyWage')}</small><strong>₹700 <i>{t('perDay')}</i></strong></div><span className="ok">✓</span></div><div className="preview-row"><b className="gold">◌</b><div><small>{t('foodArrangement')}</small><strong>{t('needsConversation')}</strong></div><span className="alert">!</span></div><footer>{t('previewFooter')}</footer></div>
    </section>}

    {screen === 'setup' && <section className="page"><Steps step={1} back={() => setScreen('home')} /><h1>{t('setupTitle')}</h1><div className="people"><ParticipantCard role="worker" value={worker} onChange={setWorker} /><ParticipantCard role="contractor" value={contractor} onChange={setContractor} /></div><div className="page-actions"><small>{t('setupDetails')}</small><button className="primary" disabled={!worker.name.trim() || !contractor.name.trim() || busy} onClick={createConversation}>{busy ? t('sending') : t('continueConversation')}</button></div></section>}

    {screen === 'conversation' && <section className="page"><Steps step={2} back={() => setScreen(demo ? 'home' : 'setup')} /><h1>{demo ? t('sampleConversation') : t('conversationHeading')}</h1><p className="sub">{demo ? t('sampleConversationSub') : t('conversationSub')}</p>{demo && <div className="demo-banner"><b>{t('sampleOnly')}</b><span>{t('sampleNoRecording')}</span></div>}<ConversationPanel apiMode={apiMode} messages={messages} worker={worker} contractor={contractor} speaker={speaker} setSpeaker={setSpeaker} draft={draft} setDraft={setDraft} onSubmit={addMessage} onAddVoice={addVoiceMessage} busy={busy} readOnly={demo} /><div className="page-actions"><small>{demo ? t('sampleNext') : ''}</small><button className="primary" disabled={!messages.length || busy} onClick={extractAgreement}>{busy ? t('sending') : demo ? t('seeSampleAgreement') : t('continueAgreement')}</button></div></section>}

    {screen === 'agreement' && agreement && <section className="page wide">
      <Steps step={3} back={() => setScreen('conversation')} /><h1>{t('agreementTitle')}</h1><p className="sub">{t('agreementSub')}</p>
      <div className="agreement-meta">
        {agreement.agreement_id && <span>{t('agreement')} <b>{agreement.agreement_id}</b></span>}
        {agreement.version && <span>{t('version')} <b>v{agreement.version}</b></span>}
        {agreement.status && <span>{t('status')} <b className="needs">{AGREEMENT_STATUSES.includes(agreement.status) ? t('agreement_' + agreement.status) : agreement.status}</b></span>}
        {agreement.message_count !== undefined && <span>{t('messagesRecorded', { count: agreement.message_count })}</span>}
      </div>
      <div className="notice"><b>{demo ? t('exampleAgreement') : realBackend ? t('employmentSummary') : t('agreementDraft')}</b><span>{demo ? t('sampleDifferences') : realBackend ? t('summaryOnlyNote') : t('reviewAgreement')}</span></div>
      {!realBackend && clarificationNotice && <p className="clarification-notice" role="status">{clarificationNotice}</p>}
      {!realBackend && clarifyingField && <ClarificationForm fieldLabel={t('field_' + clarifyingField)} evidence={displayTerms[clarifyingField]?.evidence} role={clarificationRole} setRole={setClarificationRole} worker={worker} contractor={contractor} apiMode={apiMode} draft={clarificationDraft} setDraft={setClarificationDraft} onSubmit={submitClarification} onCancel={() => setClarifyingField(null)} busy={busy} />}
      <div className="terms">{Object.entries(displayTerms).map(([field, term]) => <TermCard key={field} field={field} label={t('field_' + field)} term={term} clarifications={clarifications[field] || []} onClarify={startClarification} allowClarification={!realBackend} />)}</div>
      {realBackend
        ? <div className="page-actions"><small>{t('summaryOnlyNote')}</small><button className="link" onClick={() => setScreen('conversation')}>{t('returnConversation')}</button></div>
        : <><div className="page-actions"><small>{t('termsNeedAnswer', { count: unresolvedCount })}</small><button className="primary" onClick={() => setScreen('confirm')}>{t('reviewConfirmation')}</button></div><div className="center-note">{t('blockedConfirmation')}</div></>}
    </section>}

    {screen === 'confirm' && agreement && <section className="page confirm"><Steps step={4} back={() => setScreen('agreement')} /><h1>{t('confirmTitle')}</h1><p className="sub">{t('confirmSub')}</p><ConfirmationPanel agreement={agreement} worker={worker} contractor={contractor} confirmed={confirmed} apiMode={apiMode} busy={busy} onConfirm={confirmAs} /></section>}
    {screen !== 'home' && <footer className="foot"><b>PAKKI BAAT</b><span>{t('footerTagline')}</span><button type="button" className="end-session-button" disabled={busy} onClick={endSession}>{t('endSession')}</button></footer>}
  </main></LocaleProvider>
}

function Steps({ step, back }) {
  const t = useT()
  return <div className="steps"><button onClick={back}>{t('back')}</button><span>{t('step', { step })}</span><div role="progressbar" aria-label={t('step', { step })} aria-valuemin="1" aria-valuemax="4" aria-valuenow={step} aria-valuetext={t('step', { step })}><i style={{ width: `${step * 25}%` }} /></div></div>
}
