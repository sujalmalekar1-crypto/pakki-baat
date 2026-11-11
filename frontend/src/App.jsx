import { useEffect, useRef, useState } from 'react'
import { api, apiMode, getDemoScenario } from './services/api.js'
import { mockApi } from './services/mockApi.js'
import { FIELD_LABELS, AGREEMENT_STATUSES } from './services/contract.js'
import ParticipantCard from './components/ParticipantCard.jsx'
import ConversationPanel from './components/ConversationPanel.jsx'
import TermCard from './components/TermCard.jsx'
import ClarificationForm from './components/ClarificationForm.jsx'
import ConfirmationPanel from './components/ConfirmationPanel.jsx'
import './App.css'

const agreementLabels = {
  draft: 'Draft', needs_clarification: 'Needs clarification',
  ready_for_confirmation: 'Ready to confirm', partially_confirmed: 'Partially confirmed',
  confirmed: 'Confirmed', rejected: 'Rejected',
}

export default function App() {
  const [screen, setScreen] = useState('home')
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
      setError(cause.message || 'Could not start the conversation. Please try again.')
    } finally { setBusy(false) }
  }

  async function sendMessage(text, language, inputType, audioUrl = null, audioFileName = null) {
    if (!text.trim() || !conversationId) return false
    setBusy(true); setError('')
    try {
      const result = await api.addMessage(conversationId, {
        original_text: text.trim(), language, input_type: inputType,
      }, { mockSpeaker: speaker })
      const savedMessage = audioUrl ? { ...result, local_audio_url: audioUrl, local_audio_name: audioFileName } : result
      setMessages((all) => [...all, savedMessage])
      return true
    } catch (cause) {
      setError(cause.message || 'Could not save that statement. Please try again.')
      return false
    } finally { setBusy(false) }
  }

  async function addMessage(event) {
    event.preventDefault()
    const participant = speaker === 'worker' ? worker : contractor
    if (await sendMessage(draft, participant.language, 'text')) setDraft('')
  }

  function addVoiceMessage(text, language, audioUrl, audioFileName) {
    return sendMessage(text, language, 'audio', audioUrl, audioFileName)
  }

  async function extractAgreement() {
    if (!conversationId) return
    if (demo) { setScreen('agreement'); return }
    setBusy(true); setError('')
    try {
      const result = await api.extractAgreement({ conversation_id: conversationId })
      setAgreement(result); setDemo(false); setConfirmed([]); setScreen('agreement')
    } catch (cause) {
      setError(cause.message || 'Could not prepare the agreement. Please try again.')
    } finally { setBusy(false) }
  }

  function startClarification(field) {
    setClarifyingField(field); setClarificationDraft(''); setClarificationNotice('')
  }

  async function submitClarification(event) {
    event.preventDefault()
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
      setClarificationNotice(result.message)
      setClarifyingField(null); setClarificationDraft('')
    } catch (cause) {
      setError(cause.message || 'Could not send that clarification. Please try again.')
    } finally { setBusy(false) }
  }

  async function confirmAs(role) {
    if (!agreement || agreement.status !== 'ready_for_confirmation') return
    setBusy(true); setError('')
    try {
      await api.confirmAgreement(agreement.agreement_id, {
        version: agreement.version, decision: 'confirm',
      }, { mockRole: role })
      setConfirmed((all) => all.includes(role) ? all : [...all, role])
    } catch (cause) {
      setError(cause.message || 'Could not record the confirmation. Please try again.')
    } finally { setBusy(false) }
  }

  const unresolvedCount = agreement?.unresolved_fields?.length ?? 0

  return <main className="app">
    <header className="nav"><button className="brand" onClick={() => setScreen('home')}><b>प</b> pakki<span>baat</span></button></header>
    {error && <div className="app-error" role="alert">{error}</div>}

    {screen === 'home' && <section className="hero">
      <div className="hero-copy"><div className="eyebrow">CLEAR TERMS. SHARED UNDERSTANDING.</div><h1>Good work starts<br />with a <em>clear agreement.</em></h1><p>A simple way for workers and contractors to talk through job terms, in the languages they know.</p><div className="actions"><button className="primary" onClick={newAgreement}>Start an agreement <span>↗</span></button><button className="link" onClick={openDemo}>Explore a sample →</button></div><small>Both people review and confirm. Nothing is agreed on someone else’s behalf.</small></div>
      <div className="preview"><div className="preview-tag">AGREEMENT PREVIEW <span>01</span></div><h2>Work, understood.</h2><div className="preview-row"><b>₹</b><div><small>DAILY WAGE</small><strong>₹700 <i>/ day</i></strong></div><span className="ok">✓</span></div><div className="preview-row"><b className="gold">◌</b><div><small>FOOD ARRANGEMENT</small><strong>Needs a conversation</strong></div><span className="alert">!</span></div><footer>Made together, confirmed together</footer></div>
    </section>}

    {screen === 'setup' && <section className="page"><Steps step={1} back={() => setScreen('home')} /><h1>Let’s get to know you both.</h1><div className="people"><ParticipantCard role="worker" value={worker} onChange={setWorker} /><ParticipantCard role="contractor" value={contractor} onChange={setContractor} /></div><div className="page-actions"><small>Your details help prepare this agreement.</small><button className="primary" disabled={!worker.name.trim() || !contractor.name.trim() || busy} onClick={createConversation}>{busy ? 'Starting…' : 'Continue to conversation →'}</button></div></section>}

    {screen === 'conversation' && <section className="page"><Steps step={2} back={() => setScreen(demo ? 'home' : 'setup')} /><h1>{demo ? 'A sample conversation.' : 'Let both sides have their say.'}</h1><p className="sub">{demo ? 'This example shows how both people describe the same work differently.' : 'Say what each of you expects. Your original words stay visible.'}</p>{demo && <div className="demo-banner"><b>Sample only</b><span>These statements are examples. No recording is made or sent.</span></div>}<ConversationPanel messages={messages} worker={worker} contractor={contractor} speaker={speaker} setSpeaker={setSpeaker} draft={draft} setDraft={setDraft} onSubmit={addMessage} onAddVoice={addVoiceMessage} busy={busy} readOnly={demo} /><div className="page-actions"><small>{demo ? 'Next, see how the different expectations appear in the agreement.' : ''}</small><button className="primary" disabled={!messages.length || busy} onClick={extractAgreement}>{busy ? 'Preparing…' : demo ? 'See sample agreement →' : 'Continue to agreement →'}</button></div></section>}

    {screen === 'agreement' && agreement && <section className="page wide">
      <Steps step={3} back={() => setScreen('conversation')} /><h1>Here’s what we understood.</h1><p className="sub">Review each term and the original statements behind it. Anything unclear stays open.</p>
      <div className="agreement-meta"><span>AGREEMENT <b>{agreement.agreement_id}</b></span><span>VERSION <b>v{agreement.version}</b></span><span>STATUS <b className="needs">{AGREEMENT_STATUSES.includes(agreement.status) ? agreementLabels[agreement.status] : agreement.status}</b></span></div>
      <div className="notice"><b>{demo ? 'Example agreement' : 'Agreement draft'}</b><span>{demo ? 'The discussion reveals differences about food, work hours, overtime, and when wages are paid.' : 'Review these terms together. Anything missing needs an answer before confirmation.'}</span></div>
      {clarificationNotice && <p className="clarification-notice" role="status">{clarificationNotice}</p>}
      {clarifyingField && <ClarificationForm fieldLabel={FIELD_LABELS[clarifyingField]} evidence={agreement.terms[clarifyingField]?.evidence} role={clarificationRole} setRole={setClarificationRole} worker={worker} contractor={contractor} apiMode={apiMode} draft={clarificationDraft} setDraft={setClarificationDraft} onSubmit={submitClarification} onCancel={() => setClarifyingField(null)} busy={busy} />}
      <div className="terms">{Object.entries(agreement.terms || {}).map(([field, term]) => <TermCard key={field} field={field} label={FIELD_LABELS[field] || field} term={term} clarifications={clarifications[field] || []} onClarify={startClarification} />)}</div>
      <div className="page-actions"><small>{unresolvedCount} terms still need an answer before confirmation.</small><button className="primary" onClick={() => setScreen('confirm')}>Review confirmation →</button></div><div className="center-note">Missing, ambiguous, and conflicting terms block final confirmation.</div>
    </section>}

    {screen === 'confirm' && agreement && <section className="page confirm"><Steps step={4} back={() => setScreen('agreement')} /><h1>Confirm this version together.</h1><p className="sub">Each person confirms independently. Any change creates a new version.</p><ConfirmationPanel agreement={agreement} worker={worker} contractor={contractor} confirmed={confirmed} apiMode={apiMode} busy={busy} onConfirm={confirmAs} /></section>}
    {screen !== 'home' && <footer className="foot"><b>PAKKI BAAT</b><span>Every promise understood. Every term confirmed.</span><button type="button" className="end-session-button" disabled={busy} onClick={endSession}>End session</button></footer>}
  </main>
}

function Steps({ step, back }) { return <div className="steps"><button onClick={back}>← Back</button><span>STEP {step} OF 4</span><div role="progressbar" aria-label="Agreement setup progress" aria-valuemin="1" aria-valuemax="4" aria-valuenow={step} aria-valuetext={`Step ${step} of 4`}><i style={{ width: `${step * 25}%` }} /></div></div> }
