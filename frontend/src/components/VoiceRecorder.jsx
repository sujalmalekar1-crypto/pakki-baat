import { useEffect, useRef, useState } from 'react'
import Button from './ui/Button.jsx'
import FormField from './ui/FormField.jsx'

function encodePcmWav(chunks, sampleRate) {
  const frames = chunks.reduce((total, chunk) => total + chunk.length, 0)
  const bytesPerSample = 2
  const dataLength = frames * bytesPerSample
  const buffer = new ArrayBuffer(44 + dataLength)
  const view = new DataView(buffer)
  const writeText = (offset, value) => [...value].forEach((char, index) => view.setUint8(offset + index, char.charCodeAt(0)))

  writeText(0, 'RIFF'); view.setUint32(4, 36 + dataLength, true)
  writeText(8, 'WAVE'); writeText(12, 'fmt ')
  view.setUint32(16, 16, true); view.setUint16(20, 1, true)
  view.setUint16(22, 1, true); view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * bytesPerSample, true)
  view.setUint16(32, bytesPerSample, true); view.setUint16(34, 16, true)
  writeText(36, 'data'); view.setUint32(40, dataLength, true)

  let offset = 44
  for (const chunk of chunks) {
    for (const value of chunk) {
      const sample = Math.max(-1, Math.min(1, value))
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true)
      offset += bytesPerSample
    }
  }
  return new Blob([buffer], { type: 'audio/wav' })
}

export default function VoiceRecorder({ language, onSubmit, busy = false }) {
  const [consent, setConsent] = useState(false)
  const [recording, setRecording] = useState(false)
  const [clipUrl, setClipUrl] = useState('')
  const [fileName, setFileName] = useState('')
  const [transcript, setTranscript] = useState('')
  const [seconds, setSeconds] = useState(0)
  const [error, setError] = useState('')
  const streamRef = useRef(null)
  const contextRef = useRef(null)
  const sourceRef = useRef(null)
  const processorRef = useRef(null)
  const silentGainRef = useRef(null)
  const samplesRef = useRef([])
  const timerRef = useRef(null)
  const ownedClipUrlRef = useRef('')

  async function startRecording() {
    setError('')
    if (!consent) { setError('Please get consent before recording.'); return }
    const AudioContextClass = window.AudioContext || window.webkitAudioContext
    if (!navigator.mediaDevices?.getUserMedia || !AudioContextClass) {
      setError('Audio recording is not supported in this browser. You can use text input instead.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1 } })
      const context = new AudioContextClass()
      await context.resume()
      const source = context.createMediaStreamSource(stream)
      const processor = context.createScriptProcessor(4096, 1, 1)
      const silentGain = context.createGain()
      silentGain.gain.value = 0
      samplesRef.current = []
      processor.onaudioprocess = (event) => {
        const channel = event.inputBuffer.getChannelData(0)
        samplesRef.current.push(new Float32Array(channel))
      }
      source.connect(processor)
      processor.connect(silentGain)
      silentGain.connect(context.destination)
      streamRef.current = stream
      contextRef.current = context
      sourceRef.current = source
      processorRef.current = processor
      silentGainRef.current = silentGain
      setRecording(true); setSeconds(0)
      timerRef.current = setInterval(() => setSeconds((count) => count + 1), 1000)
    } catch {
      streamRef.current?.getTracks().forEach((track) => track.stop())
      streamRef.current = null
      setError('Could not start microphone recording. Check microphone access and try again.')
    }
  }

  async function stopRecording() {
    const context = contextRef.current
    if (!context) return
    const samples = samplesRef.current
    const sampleRate = context.sampleRate
    if (processorRef.current) processorRef.current.onaudioprocess = null
    sourceRef.current?.disconnect()
    processorRef.current?.disconnect()
    silentGainRef.current?.disconnect()
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null; sourceRef.current = null
    processorRef.current = null; silentGainRef.current = null; contextRef.current = null
    clearInterval(timerRef.current)
    setRecording(false)
    await context.close()

    const blob = encodePcmWav(samples, sampleRate)
    if (blob.size <= 44) {
      setError('No audio data was captured. Check microphone access and try again.')
      return
    }
    const url = URL.createObjectURL(blob)
    if (ownedClipUrlRef.current) URL.revokeObjectURL(ownedClipUrlRef.current)
    ownedClipUrlRef.current = url
    setClipUrl(url)
    setFileName(`pakki-baat-${language}-${Date.now()}.wav`)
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
    if (processorRef.current) processorRef.current.onaudioprocess = null
    sourceRef.current?.disconnect()
    processorRef.current?.disconnect()
    silentGainRef.current?.disconnect()
    streamRef.current?.getTracks().forEach((track) => track.stop())
    contextRef.current?.close()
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