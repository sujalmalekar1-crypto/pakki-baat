import Card from './ui/Card.jsx'
import FormField from './ui/FormField.jsx'

const languages = [
  { value: 'hi', label: 'Hindi · हिन्दी' },
  { value: 'mr', label: 'Marathi · मराठी' },
]

export default function ParticipantCard({ role, value, onChange }) {
  const title = role === 'worker' ? 'Worker' : 'Contractor'
  return <Card as="article" className="person-card">
    <FormField label={`${title} name`} value={value.name} onChange={(event) => onChange({ ...value, name: event.target.value })} placeholder={role === 'worker' ? 'e.g. Ramesh' : 'e.g. Amit'} />
    <FormField label="Preferred language" as="select" value={value.language} onChange={(event) => onChange({ ...value, language: event.target.value })} options={languages} />
    <small>They’ll review terms in this language.</small>
  </Card>
}
