import Card from './ui/Card.jsx'
import FormField from './ui/FormField.jsx'
import { useT } from '../services/i18n.jsx'

export default function ParticipantCard({ role, value, onChange }) {
  const t = useT()
  const title = t(role)
  const languages = [
    { value: 'hi', label: `${t('hindi')} · हिन्दी` },
    { value: 'mr', label: `${t('marathi')} · मराठी` },
  ]
  return <Card as="article" className="person-card">
    <FormField label={t('name', { role: title })} value={value.name} onChange={(event) => onChange({ ...value, name: event.target.value })} placeholder={role === 'worker' ? 'e.g. Ramesh' : 'e.g. Amit'} />
    <FormField label={t('preferredLanguage')} as="select" value={value.language} onChange={(event) => onChange({ ...value, language: event.target.value })} options={languages} />
    <small>{t('reviewTermsLanguage')}</small>
  </Card>
}