import { useState } from 'react'
import './App.css'

const sample = {
  agreement_id: 'agr_demo_001', conversation_id: 'conv_demo_001', version: 1,
  status: 'needs_clarification', unresolved_fields: ['food', 'working_hours', 'job_duration'],
  terms: {
    daily_wage: { value: 700, currency: 'INR', status: 'agreed', evidence: [
      { speaker: 'worker', original_text: 'Mujhe 700 rupaye roz milenge', translated_text: 'I will receive ₹700 per day' },
      { speaker: 'contractor', original_text: 'Roz 700 rupaye dunga', translated_text: 'I will pay ₹700 per day' },
    ] },
    currency: { value: 'INR', status: 'agreed', evidence: [] },
    food: { value: null, status: 'conflicting', evidence: [
      { speaker: 'worker', original_text: 'Khana alag se milega', interpreted_value: 'provided_separately' },
      { speaker: 'contractor', original_text: 'Khana isi paisa mein hai', interpreted_value: 'included_in_wage' },
    ] },
    working_hours: { value: null, status: 'missing', evidence: [] },
    overtime_rate: { value: null, status: 'missing', evidence: [] },
    payment_frequency: { value: 'Daily', status: 'agreed', evidence: [] },
    accommodation: { value: 'Needs clarification', status: 'ambiguous', evidence: [{ speaker: 'worker', original_text: 'Rehne ka dekh lenge' }] },
    job_duration: { value: null, status: 'missing', evidence: [] },
  },
}
const labels = { daily_wage: 'Daily wage', currency: 'Currency', food: 'Food', working_hours: 'Working hours', overtime_rate: 'Overtime rate', payment_frequency: 'Payment frequency', accommodation: 'Accommodation', job_duration: 'Job duration' }
const statuses = { agreed: 'Agreed', missing: 'Not discussed', ambiguous: 'Needs clarity', conflicting: 'Different understandings' }
const languages = [{ value: 'hi', label: 'Hindi · हिन्दी' }, { value: 'mr', label: 'Marathi · मराठी' }]

export default function App() {
  const [screen, setScreen] = useState('home')
  const [worker, setWorker] = useState({ name: '', language: 'hi' })
  const [contractor, setContractor] = useState({ name: '', language: 'mr' })
  const [speaker, setSpeaker] = useState('worker')
  const [messages, setMessages] = useState([])
  const [draft, setDraft] = useState('')
  const [agreement, setAgreement] = useState(null)
  const [demo, setDemo] = useState(false)
  const [confirmed, setConfirmed] = useState([])

  function openDemo() {
    setWorker({ name: 'Ramesh', language: 'hi' }); setContractor({ name: 'Amit', language: 'mr' })
    setMessages([
      { id: 'm1', speaker: 'worker', text: 'Mujhe 700 rupaye roz milenge. Khana alag se milega.', translation: 'I will receive ₹700 per day. Food will be provided separately.' },
      { id: 'm2', speaker: 'contractor', text: 'Roz 700 rupaye dunga, khana isi paisa mein hai.', translation: 'I will pay ₹700 per day, including food.' },
    ])
    setAgreement(sample); setConfirmed([]); setDemo(true); setScreen('agreement')
  }
  function newAgreement() { setMessages([]); setAgreement(null); setConfirmed([]); setDemo(false); setScreen('setup') }
  function addMessage(event) {
    event.preventDefault(); const text = draft.trim(); if (!text) return
    setMessages((all) => [...all, { id: `local-${all.length + 1}`, speaker, text }]); setDraft('')
  }
  function previewMissingTerms() {
    setAgreement({ ...sample, agreement_id: 'agr_mock_001', terms: Object.fromEntries(Object.keys(sample.terms).map((key) => [key, { value: null, status: 'missing', evidence: [] }])), unresolved_fields: Object.keys(sample.terms) })
    setDemo(false); setScreen('agreement')
  }

  return <main className="app">
    <header className="nav"><button className="brand" onClick={() => setScreen('home')}><b>प</b> pakki<span>baat</span></button></header>
    {screen === 'home' && <section className="hero"><div className="hero-copy"><div className="eyebrow">CLEAR TERMS. SHARED UNDERSTANDING.</div><h1>Good work starts<br />with a <em>clear agreement.</em></h1><p>A simple way for workers and contractors to talk through job terms, in the languages they know.</p><div className="actions"><button className="primary" onClick={newAgreement}>Start an agreement <span>↗</span></button><button className="link" onClick={openDemo}>Explore a sample →</button></div><small>Both people review and confirm. Nothing is agreed on someone else’s behalf.</small></div><div className="preview"><div className="preview-tag">AGREEMENT PREVIEW <span>01</span></div><h2>Work, understood.</h2><div className="preview-row"><b>₹</b><div><small>DAILY WAGE</small><strong>₹700 <i>/ day</i></strong></div><span className="ok">✓</span></div><div className="preview-row"><b className="gold">◌</b><div><small>FOOD ARRANGEMENT</small><strong>Needs a conversation</strong></div><span className="alert">!</span></div><footer>Made together, confirmed together</footer></div></section>}
    {screen === 'setup' && <section className="page"><Steps step={1} back={() => setScreen('home')} /><h1>Let’s get to know you both.</h1><div className="people">{[['Worker', worker, setWorker], ['Contractor', contractor, setContractor]].map(([role, value, set]) => <article className="person-card" key={role}><label>{role} name<input value={value.name} onChange={(e) => set({ ...value, name: e.target.value })} placeholder={role === 'Worker' ? 'e.g. Ramesh' : 'e.g. Amit'} /></label><label>Preferred language<select value={value.language} onChange={(e) => set({ ...value, language: e.target.value })}>{languages.map((l) => <option value={l.value} key={l.value}>{l.label}</option>)}</select></label><small>They’ll review terms in this language.</small></article>)}</div><div className="page-actions"><small>Your details help prepare this agreement.</small><button className="primary" disabled={!worker.name.trim() || !contractor.name.trim()} onClick={() => setScreen('conversation')}>Continue to conversation →</button></div></section>}
    {screen === 'conversation' && <section className="page"><Steps step={2} back={() => setScreen('setup')} /><h1>Let both sides have their say.</h1><p className="sub">Say what each of you expects. Your original words stay visible.</p><section className="chat"><header>Conversation </header><div className="messages">{messages.length === 0 && <div className="empty"><b>Start with the important details.</b><span>Wages, hours, food, accommodation, and anything else you discussed.</span></div>}{messages.map((m) => <article className={'message '+m.speaker} key={m.id}><small>{m.speaker === 'worker' ? worker.name || 'Worker' : contractor.name || 'Contractor'} · {m.speaker === 'worker' ? worker.language : contractor.language}</small><p>{m.text}</p>{m.translation && <div className="translation">{m.translation}</div>}</article>)}</div><form onSubmit={addMessage}><label>Speaking as<select value={speaker} onChange={(e) => setSpeaker(e.target.value)}><option value="worker">{worker.name || 'Worker'}</option><option value="contractor">{contractor.name || 'Contractor'}</option></select></label><div className="composer"><textarea value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Type what was discussed…" /><button className="send" disabled={!draft.trim()} aria-label="Add statement">↑</button></div></form></section><div className="page-actions"><button className="link" onClick={previewMissingTerms}>Review sample terms →</button><button className="primary" onClick={previewMissingTerms}>Continue to agreement →</button></div></section>}
    {screen === 'agreement' && <section className="page wide"><Steps step={3} back={() => setScreen('conversation')} /><h1>Here’s what we understood.</h1><p className="sub">Review each term and the original statements behind it. Anything unclear stays open.</p><div className="agreement-meta"><span>AGREEMENT <b>{agreement?.agreement_id}</b></span><span>VERSION <b>v{agreement?.version}</b></span><span>STATUS <b className="needs">Needs clarification</b></span></div><div className="notice"><b>{demo ? 'Example agreement' : 'Agreement draft'}</b><span>{demo ? 'The worker and contractor have different expectations about food.' : 'Review these terms together. Anything missing needs an answer before confirmation.'}</span></div><div className="terms">{Object.entries(agreement?.terms || {}).map(([key, term]) => <Term key={key} label={labels[key] || key} term={term} />)}</div><div className="page-actions"><small>{agreement?.unresolved_fields.length} terms still need an answer before confirmation.</small><button className="primary" onClick={() => setScreen('confirm')}>Review confirmation →</button></div><div className="center-note">Missing, ambiguous, and conflicting terms block final confirmation.</div></section>}
    {screen === 'confirm' && <section className="page confirm"><Steps step={4} back={() => setScreen('agreement')} /><h1>Confirm this version together.</h1><p className="sub">Each person confirms independently. Any change creates a new version.</p><div className="confirm-box"><h2>Agreement v{agreement?.version}</h2><p>Each person confirms this version separately. Resolve open terms first.</p>{[['worker', worker], ['contractor', contractor]].map(([role, p]) => <div className="confirm-person" key={role}><b>{p.name || role}</b><span>{confirmed.includes(role) ? 'Confirmed this version' : 'Waiting for confirmation'}</span><button disabled={agreement?.status !== 'ready_for_confirmation' || confirmed.includes(role)} onClick={() => setConfirmed((all) => [...all, role])}>{confirmed.includes(role) ? 'Confirmed ✓' : 'Confirm'}</button></div>)}<aside>Confirmation is unavailable while terms are missing, unclear, or conflicting.</aside></div></section>}
    {screen !== 'home' && <footer className="foot"><b>PAKKI BAAT</b><span>Every promise understood. Every term confirmed.</span><button onClick={() => setScreen('home')}>Exit flow</button></footer>}
  </main>
}

function Steps({ step, back }) { return <div className="steps"><button onClick={back}>← Back</button><span>STEP {step} OF 4</span><div><i style={{ width: `${step * 25}%` }} /></div></div> }
function Term({ label, term }) { return <article className={'term '+term.status}><div><b>{label}</b><span className={'badge '+term.status}>{statuses[term.status]}</span></div><strong>{term.status === 'missing' ? 'Not mentioned yet' : term.status === 'conflicting' ? 'Needs clarification' : term.status === 'ambiguous' ? 'Could mean more than one thing' : `${term.value ?? '—'}${label === 'Daily wage' ? ' '+(term.currency || 'INR') : ''}`}</strong>{term.evidence?.map((e, i) => <blockquote key={i}><small>{e.speaker === 'worker' ? 'WORKER SAID' : 'CONTRACTOR SAID'}</small>{e.original_text}{e.translated_text && <i>{e.translated_text}</i>}</blockquote>)}</article> }
