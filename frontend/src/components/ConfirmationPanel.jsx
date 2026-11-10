import Button from './ui/Button.jsx'
import Card from './ui/Card.jsx'

export default function ConfirmationPanel({ agreement, worker, contractor, confirmed, apiMode, busy, onConfirm }) {
  const unavailable = agreement.status !== 'ready_for_confirmation'
  return <Card className="confirm-box">
    <h2>Agreement v{agreement.version}</h2>
    <p>Each person confirms this version separately. Resolve open terms first.</p>
    {[[ 'worker', worker ], [ 'contractor', contractor ]].map(([role, participant]) => <div className="confirm-person" key={role}>
      <b>{participant.name || role}</b>
      <span>{confirmed.includes(role) ? 'Confirmed this version' : 'Waiting for confirmation'}</span>
      <Button variant="outline" disabled={unavailable || confirmed.includes(role) || apiMode === 'real' || busy} onClick={() => onConfirm(role)}>{confirmed.includes(role) ? 'Confirmed ✓' : 'Confirm'}</Button>
    </div>)}
    <aside>{unavailable ? 'Confirmation is unavailable while terms are missing, unclear, or conflicting.' : apiMode === 'real' ? 'Sign in as each participant to confirm separately.' : 'Each participant must confirm this version.'}</aside>
  </Card>
}
