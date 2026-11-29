import { useEffect, useRef, useState } from 'react'
import Button from './ui/Button.jsx'
import FormField from './ui/FormField.jsx'
import { useT } from '../services/i18n.jsx'

function encodePcmWav(chunks, sampleRate) {
  const length = chunks.reduce((sum, chunk) => sum + chunk.length, 0) * 2
  const buffer = new ArrayBuffer(44 + length)
  const view = new DataView(buffer)
  const write = (offset, text) => [...text].forEach((char, i) => view.setUint8(offset + i, char.charCodeAt(0)))
  write(0, 'RIFF'); view.setUint32(4, 36 + length, true); write(8, 'WAVE'); write(12, 'fmt ')
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true)
  view.setUint32(24, sampleRate, true); view.setUint32(28, sampleRate * 2, true)
  view.setUint16(32, 2, true); view.setUint16(34, 16, true); write(36, 'data'); view.setUint32(40, length, true)
  let offset = 44
  for (const chunk of chunks) for (const value of chunk) {
    const sample = Math.max(-1, Math.min(1, value))
    view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true); offset += 2
  }
  return new Blob([buffer], { type: 'audio/wav' })
}

export default function VoiceRecorder({ language, onSubmit, busy = false, autoTranscribe = false }) {
  const t = useT()
  const [consent, setConsent] = useState(false)
  const [recording, setRecording] = useState(false)
  const [clipUrl, setClipUrl] = useState('')
  const [clipBlob, setClipBlob] = useState(null)
  const [fileName, setFileName] = useState('')
  const [transcript, setTranscript] = useState('')
  const [seconds, setSeconds] = useState(0)
  const [error, setError] = useState('')
  const streamRef = useRef(null); const contextRef = useRef(null); const sourceRef = useRef(null)
  const processorRef = useRef(null); const gainRef = useRef(null); const samplesRef = useRef([])
  const timerRef = useRef(null); const ownedUrlRef = useRef('')

  async function startRecording() {
    setError('')
    if (!consent) { setError(t('recordingErrorConsent')); return }
    const AudioContextClass = window.AudioContext || window.webkitAudioContext
    if (!navigator.mediaDevices?.getUserMedia || !AudioContextClass) { setError(t('recordingUnsupported')); return }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1 } })
      const context = new AudioContextClass(); await context.resume()
      const source = context.createMediaStreamSource(stream)
      const processor = context.createScriptProcessor(4096, 1, 1)
      const gain = context.createGain(); gain.gain.value = 0
      samplesRef.current = []
      processor.onaudioprocess = (event) => samplesRef.current.push(new Float32Array(event.inputBuffer.getChannelData(0)))
      source.connect(processor); processor.connect(gain); gain.connect(context.destination)
      streamRef.current = stream; contextRef.current = context; sourceRef.current = source
      processorRef.current = processor; gainRef.current = gain
      setClipBlob(null); setRecording(true); setSeconds(0)
      let elapsed = 0
      timerRef.current = setInterval(() => {
        elapsed += 1
        setSeconds(elapsed)
        if (elapsed >= 60) stopRecording()
      }, 1000)
    } catch {
      streamRef.current?.getTracks().forEach((track) => track.stop())
      streamRef.current = null; setError(t('recordingStartError'))
    }
  }

  async function stopRecording() {
    const context = contextRef.current
    if (!context) return
    const chunks = samplesRef.current; const rate = context.sampleRate
    if (processorRef.current) processorRef.current.onaudioprocess = null
    sourceRef.current?.disconnect(); processorRef.current?.disconnect(); gainRef.current?.disconnect()
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null; sourceRef.current = null; processorRef.current = null; gainRef.current = null; contextRef.current = null
    clearInterval(timerRef.current); setRecording(false); await context.close()
    const blob = encodePcmWav(chunks, rate)
    if (blob.size <= 44) { setError(t('noAudioCaptured')); return }
    const url = URL.createObjectURL(blob)
    if (ownedUrlRef.current) URL.revokeObjectURL(ownedUrlRef.current)
    ownedUrlRef.current = url; setClipBlob(blob); setClipUrl(url)
    setFileName('pakki-baat-' + language + '-' + Date.now() + '.wav')
  }

  function clearClip() {
    if (ownedUrlRef.current) URL.revokeObjectURL(ownedUrlRef.current)
    ownedUrlRef.current = ''; setClipBlob(null); setClipUrl(''); setFileName(''); setTranscript(''); setSeconds(0)
  }

  async function submitRecording() {
    if (!clipBlob || !clipUrl || busy) return
    const saved = await onSubmit(clipBlob, language, clipUrl, fileName)
    if (saved) { ownedUrlRef.current = ''; setClipBlob(null); setClipUrl(''); setFileName(''); setSeconds(0) }
    else setError(t('voiceSubmitFailed'))
  }

  async function submitTranscript(event) {
    event.preventDefault()
    if (!transcript.trim() || busy || !clipUrl) return
    const saved = await onSubmit(transcript.trim(), language, clipUrl, fileName)
    if (saved) { ownedUrlRef.current = ''; setClipBlob(null); setClipUrl(''); setFileName(''); setTranscript(''); setSeconds(0) }
    else setError(t('voiceSubmitFailed'))
  }

  useEffect(() => () => {
    clearInterval(timerRef.current)
    if (processorRef.current) processorRef.current.onaudioprocess = null
    sourceRef.current?.disconnect(); processorRef.current?.disconnect(); gainRef.current?.disconnect()
    streamRef.current?.getTracks().forEach((track) => track.stop()); contextRef.current?.close()
    if (ownedUrlRef.current) URL.revokeObjectURL(ownedUrlRef.current)
  }, [])

  const time = String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0')
  return <section className="voice-panel" aria-label={t('voiceTitle')}>
    <div className="voice-heading"><div><strong>{t('voiceTitle')}</strong><small>{t(autoTranscribe ? 'voiceAutoInstructions' : 'voiceInstructions')}</small></div><span className="voice-language">{language.toUpperCase()}</span></div>
    <label className="record-consent"><input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} /><span>{t('recordConsent')}</span></label>
    <div className="record-controls">
      {!recording ? <Button type="button" variant="outline" disabled={!consent || busy} onClick={startRecording}>{clipUrl ? t('recordAgain') : t('startRecording')}</Button> : <Button type="button" variant="outline" onClick={stopRecording}>{t('stopRecording')}</Button>}
      <span className={recording ? 'recording-time is-recording' : 'recording-time'}>{recording && <i />}{time}</span>
      {clipUrl && <Button type="button" variant="quiet" disabled={busy} onClick={clearClip}>{t('discard')}</Button>}
    </div>
    {clipUrl && <audio className="recording-playback" preload="metadata" controls src={clipUrl}>{t('audioPlaybackUnavailable')}</audio>}
    {clipUrl && <a className="voice-download" href={clipUrl} download={fileName}>{t('downloadRecording')}</a>}
    {clipUrl && autoTranscribe && <div className="transcript-review"><Button type="button" disabled={!clipBlob || busy} onClick={submitRecording}>{busy ? t('transcribingVoice') : t('transcribeAndAdd')}</Button><small>{t('voiceTranscriptionNote')}</small></div>}
    {clipUrl && !autoTranscribe && <form className="transcript-review" onSubmit={submitTranscript}>
      <FormField label={t('whatWasSaid')} as="textarea" value={transcript} onChange={(event) => setTranscript(event.target.value)} placeholder={t('transcriptPlaceholder')} required />
      <Button type="submit" disabled={!transcript.trim() || busy}>{busy ? t('adding') : t('addVoiceStatement')}</Button>
    </form>}
    {error && <p className="voice-error" role="alert">{error}</p>}
    <small className="voice-note">{t(autoTranscribe ? 'voiceTranscriptionNote' : 'recordingLocalNote')}</small>
  </section>
}
