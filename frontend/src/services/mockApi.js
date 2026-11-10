import { EMPLOYMENT_FIELDS } from './contract.js'

const demoAgreement = {
  agreement_id: 'agr_demo_001', conversation_id: 'conv_demo_001', version: 1,
  status: 'needs_clarification', unresolved_fields: ['food', 'working_hours', 'overtime_rate', 'accommodation', 'job_duration'],
  terms: {
    daily_wage: { value: 700, currency: 'INR', status: 'agreed', evidence: [
      { speaker: 'worker', original_text: 'Mujhe 700 rupaye roz milenge', language: 'hi', translated_text: 'I will receive ₹700 per day' },
      { speaker: 'contractor', original_text: 'Roz 700 rupaye dunga', language: 'hi', translated_text: 'I will pay ₹700 per day' },
    ] },
    currency: { value: 'INR', status: 'agreed', evidence: [] },
    food: { value: null, status: 'conflicting', evidence: [
      { speaker: 'worker', original_text: 'Khana alag se milega', language: 'hi', interpreted_value: 'provided_separately' },
      { speaker: 'contractor', original_text: 'Khana isi paisa mein hai', language: 'hi', interpreted_value: 'included_in_wage' },
    ] },
    working_hours: { value: null, status: 'missing', evidence: [] },
    overtime_rate: { value: null, status: 'missing', evidence: [] },
    payment_frequency: { value: 'Daily', status: 'agreed', evidence: [] },
    accommodation: { value: 'Needs clarification', status: 'ambiguous', evidence: [{ speaker: 'worker', original_text: 'Rehne ka dekh lenge', language: 'hi' }] },
    job_duration: { value: null, status: 'missing', evidence: [] },
  },
}

const conversations = new Map()
const confirmations = new Map()
const clarifications = new Map()
let nextId = 1
const clone = (value) => structuredClone(value)
const id = (prefix) => `${prefix}_mock_${nextId++}`

export const mockApi = {
  async createConversation(input) {
    const conversation_id = id('conv')
    const conversation = { conversation_id, status: 'active', ...clone(input), messages: [] }
    conversations.set(conversation_id, conversation)
    return clone(conversation)
  },

  async addMessage(conversationId, input, { mockSpeaker } = {}) {
    const conversation = conversations.get(conversationId)
    if (!conversation) throw new Error('Conversation not found in mock data.')
    const message = {
      message_id: id('msg'), conversation_id: conversationId,
      speaker: mockSpeaker || 'worker', original_text: input.original_text,
      language: input.language, timestamp: new Date().toISOString(), status: 'processed',
    }
    conversation.messages.push(message)
    return clone(message)
  },

  async extractAgreement({ conversation_id }) {
    if (!conversations.has(conversation_id)) throw new Error('Conversation not found in mock data.')
    const terms = Object.fromEntries(EMPLOYMENT_FIELDS.map((field) => [field, {
      value: null, status: 'missing', evidence: [],
    }]))
    return {
      agreement_id: id('agr'), conversation_id, version: 1,
      status: 'needs_clarification', terms, unresolved_fields: [...EMPLOYMENT_FIELDS],
    }
  },

  async submitClarification(agreementId, input, { version = 1, mockRole = 'worker' } = {}) {
    const records = clarifications.get(agreementId) || []
    const peerResponded = records.some((record) => record.field === input.field && record.speaker !== mockRole)
    records.push({
      field: input.field, speaker: mockRole,
      original_text: input.original_text, language: input.language,
    })
    clarifications.set(agreementId, records)
    return {
      agreement_id: agreementId, version: version + 1,
      field: input.field, status: 'needs_clarification',
      message: peerResponded
        ? 'Both statements are recorded. This term still needs mutual agreement.'
        : 'Waiting for the other participant to respond',
    }
  },

  async confirmAgreement(agreementId, input, { mockRole } = {}) {
    if (!mockRole) throw new Error('Choose a participant for this mock confirmation.')
    const key = `${agreementId}:${input.version}`
    const accepted = confirmations.get(key) || new Set()
    accepted.add(mockRole); confirmations.set(key, accepted)
    return {
      agreement_id: agreementId, version: input.version, decision: input.decision,
      confirmation_status: accepted.size > 1 ? 'confirmed' : 'partially_confirmed',
    }
  },

  getDemo() {
    return {
      agreement: clone(demoAgreement),
      messages: [
        { message_id: 'demo_msg_001', speaker: 'worker', original_text: 'Mujhe 700 rupaye roz milenge. Khana alag se milega.', language: 'hi', translated_text: 'I will receive ₹700 per day. Food will be provided separately.' },
        { message_id: 'demo_msg_002', speaker: 'contractor', original_text: 'Roz 700 rupaye dunga, khana isi paisa mein hai.', language: 'hi', translated_text: 'I will pay ₹700 per day, including food.' },
      ],
    }
  },
}
