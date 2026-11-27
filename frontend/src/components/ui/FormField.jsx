import { useId } from 'react'

export default function FormField({ label, as = 'input', options = [], hint, className = '', id, ...props }) {
  const generatedId = useId()
  const fieldId = id || generatedId
  const Element = as
  return <label className={['form-field', className].filter(Boolean).join(' ')} htmlFor={fieldId}>
    <span>{label}</span>
    {as === 'select'
      ? <select id={fieldId} {...props}>{options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select>
      : <Element id={fieldId} {...props} />}
    {hint && <small>{hint}</small>}
  </label>
}
