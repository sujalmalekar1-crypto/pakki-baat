import Button from './ui/Button.jsx'
import Card from './ui/Card.jsx'
import { useT } from '../services/i18n.jsx'

export default function ConfirmationPanel({ agreement, worker, contractor, confirmed, apiMode, busy, onConfirm }) {
  const t = useT()
  const unavailable = agreement.status !== 'ready_for_confirmation'
  return <Card className="confirm-box">
    <h2>{t('agreementVersion', { version: agreement.version })}</h2>
    <p>{t('eachConfirms')}</p>
    {[[ 'worker', worker ], [ 'contractor', contractor ]].map(([role, participant]) => <div className="confirm-person" key={role}>
      <b>{participant.name || t(role)}</b>
      <span>{confirmed.includes(role) ? t('confirmedVersion') : t('waitingConfirmation')}</span>
      <Button variant="outline" disabled={unavailable || confirmed.includes(role) || apiMode === 'real' || busy} onClick={() => onConfirm(role)}>{confirmed.includes(role) ? `${t('confirm')} ✓` : t('confirm')}</Button>
    </div>)}
    <aside>{unavailable ? t('unavailableConfirmation') : apiMode === 'real' ? t('signInConfirm') : t('eachMustConfirm')}</aside>
  </Card>
}