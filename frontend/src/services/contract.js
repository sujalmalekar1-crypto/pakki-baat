/** Contract-shaped frontend models and display metadata. */
export const EMPLOYMENT_FIELDS = [
  'daily_wage', 'currency', 'working_hours', 'overtime_rate',
  'payment_frequency', 'food', 'accommodation', 'job_duration',
]

export const FIELD_LABELS = {
  daily_wage: 'Daily wage', currency: 'Currency', food: 'Food',
  working_hours: 'Working hours', overtime_rate: 'Overtime rate',
  payment_frequency: 'Payment frequency', accommodation: 'Accommodation',
  job_duration: 'Job duration',
}

export const FIELD_STATUS_LABELS = {
  agreed: 'Agreed', missing: 'Not discussed',
  ambiguous: 'Needs clarity', conflicting: 'Different understandings',
}

export const AGREEMENT_STATUSES = [
  'draft', 'needs_clarification', 'ready_for_confirmation',
  'partially_confirmed', 'confirmed', 'rejected',
]

/**
 * @typedef {'worker'|'contractor'} ParticipantRole
 * @typedef {'hi'|'mr'} Language
 * @typedef {'agreed'|'missing'|'ambiguous'|'conflicting'} FieldStatus
 * @typedef {{message_id?: string, speaker: ParticipantRole, original_text: string, language?: Language, translated_text?: string, interpreted_value?: string|number|null}} Evidence
 * @typedef {{value: string|number|null, status: FieldStatus, currency?: string|null, evidence: Evidence[], confidence?: number}} AgreementTerm
 * @typedef {{agreement_id:string, conversation_id:string, version:number, status:string, terms:Record<string,AgreementTerm>, unresolved_fields:string[]}} Agreement
 */

export function validateAgreement(agreement) {
  if (!agreement || typeof agreement !== 'object' || !agreement.terms) {
    throw new Error('The agreement response is missing its terms.')
  }
  for (const [field, term] of Object.entries(agreement.terms)) {
    if (!term || !['agreed', 'missing', 'ambiguous', 'conflicting'].includes(term.status)) {
      throw new Error(`The agreement response has an invalid status for ${field}.`)
    }
    if (!Array.isArray(term.evidence)) {
      throw new Error(`The agreement response is missing evidence for ${field}.`)
    }
  }
  return agreement
}