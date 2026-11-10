const languages = [
  { value: 'hi', label: 'Hindi · हिन्दी' },
  { value: 'mr', label: 'Marathi · मराठी' },
]

export default function ParticipantCard({ role, value, onChange }) {
  const title = role === 'worker' ? 'Worker' : 'Contractor'
  return <article className="person-card">
    <label>{title} name<input value={value.name} onChange={(event) => onChange({ ...value, name: event.target.value })} placeholder={role === 'worker' ? 'e.g. Ramesh' : 'e.g. Amit'} /></label>
    <label>Preferred language<select value={value.language} onChange={(event) => onChange({ ...value, language: event.target.value })}>{languages.map((language) => <option value={language.value} key={language.value}>{language.label}</option>)}</select></label>
    <small>They’ll review terms in this language.</small>
  </article>
}
