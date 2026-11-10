import { useEffect, useRef, useState } from 'react'
import Button from './ui/Button.jsx'
import FormField from './ui/FormField.jsx'

export default function VoiceRecorder({ language, onSubmit, busy = false }) {
  const [consent, setConsent] = useState(false)
  const [recording, setRecording] = useState(false)
  const [clipUrl, setClipUrl] = useState('')
  const [fileName, setFileName] = useState('')
  const [transcript, setTranscript] = useState('')
  const [seconds, setSeconds] = useState(0)
  const [error, setError] = useState('')
  const recorderRef = useRef(null)
  const streamRef = useRef(null)
  const chunksRef = useRef([])
  const timerRef = useRef(null)
  const ownedClipUrlRef = useRef('')

  async function startRecording() {
    setError('')
    if (!consent) { setError('Please get consent before recording.'); return }
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setError('Audio recording is not supported in this browser. You can use text input instead.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream
      chunksRef.current = []
      const mimeType = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].find((type) => MediaRecorder.isTypeSupported(type))
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream)
      recorderRef.current = recorder
      recorder.ondataavailable = (event) => { if (event.data?.size) chunksRef.current.push(event.data) }
      recorder.onerror = () => setError('The recording could not be completed. Please try again.')
      recorder.onstop = () => {
        const type = recorder.mimeType || chunksRef.current[0]?.type || 'audio/webm'
        const blob = new Blob(chunksRef.current, { type })
        stream.getTracks().forEach((track) => track.stop())
        streamRef.current = null
        clearInterval(timerRef.current)
        setRecording(false)
        if (!blob.size) {
          setError('No audio data was captured. Check microphone access and try again.')
          return
        }
        const url = URL.createObjectURL(blob)
        if (ownedClipUrlRef.current) URL.revokeObjectURL(ownedClipUrlRef.current)
        ownedClipUrlRef.current = url
        setClipUrl(url)
        const extension = type.includes('mp4') ? 'm4a' : type.includes('ogg') ? 'ogg' : 'webm'
        setFileName(`pakki-baat-${language}-${Date.now()}.${extension}`)
      }
      recorder.start(1000)
      setRecording(true); setSeconds(0)
      timerRef.current = setInterval(() => setSeconds((count) => count + 1), 1000)
    } catch {
      streamRef.current?.getTracks().forEach((track) => track.stop())
      streamRef.current = null
      setError('Microphone access was not allowed. You can still enter the words as text.')
    }
  }

  function stopRecording() {
    if (recorderRef.current?.state === 'recording') recorderRef.current.stop()
  }

  function discardClip() {
    if (ownedClipUrlRef.current) URL.revokeObjectURL(ownedClipUrlRef.current)
    ownedClipUrlRef.current = ''
    setClipUrl(''); setFileName(''); setTranscript(''); setSeconds(0); setError('')
  }

  async function submitTranscript(event) {
    event.preventDefault()
    const text = transcript.trim()
    if (!text || busy || !clipUrl) return
    const saved = await onSubmit(text, language, clipUrl, fileName)
    if (saved) {
      ownedClipUrlRef.current = ''
      setClipUrl(''); setFileName(''); setTranscript(''); setSeconds(0)
    }
  }

  useEffect(() => () => {
    clearInterval(timerRef.current)
    if (recorderRef.current?.state === 'recording') recorderRef.current.stop()
    streamRef.current?.getTracks().forEach((track) => track.stop())
    if (ownedClipUrlRef.current) URL.revokeObjectURL(ownedClipUrlRef.current)
  }, [])

  const time = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`

  return <section className="voice-panel" aria-label="Voice recording">
    <div className="voice-heading"><div><strong>Speak your statement</strong><small>Record, listen back, then type the words you want to add.</small></div><span className="voice-language">{language.toUpperCase()}</span></div>
    <label className="record-consent"><input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} /><span>I agree to record this statement.</span></label>
    <div className="record-controls">
      {!recording
        ? <Button type="button" variant="outline" disabled={!consent || busy} onClick={startRecording}>{clipUrl ? 'Record again' : 'Start recording'}</Button>
        : <Button type="button" variant="outline" onClick={stopRecording}>Stop recording</Button>}
      <span className={recording ? 'recording-time is-recording' : 'recording-time'}>{recording && <i />}{time}</span>
      {clipUrl && <Button type="button" variant="quiet" onClick={discardClip}>Discard</Button>}
    </div>
    {clipUrl && <audio className="recording-playback" preload="metadata" controls src={clipUrl}>Audio playback is unavailable in this browser.</audio>}
    {clipUrl && <a className="voice-download" href={clipUrl} download={fileName}>Download recording</a>}
    {clipUrl && <form className="transcript-review" onSubmit={submitTranscript}>
      <FormField label="What was said?" as="textarea" value={transcript} onChange={(event) => setTranscript(event.target.value)} placeholder="Type the words from your recording…" required />
      <Button type="submit" disabled={!transcript.trim() || busy}>{busy ? 'Adding…' : 'Add voice statement'}</Button>
    </form>}
    {error && <p className="voice-error" role="alert">{error}</p>}
    <small className="voice-note">The words you type appear in the conversation. The recording stays on this device for this session.</small>
  </section>
}