import { mockApi } from './mockApi.js'

const API_MODE = import.meta.env.VITE_API_MODE === 'real' ? 'real' : 'mock'
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/$/, '')

function participantId(role = 'worker') {
  return role === 'contractor' ? 'dev_contractor' : 'dev_worker'
}

async function request(path, { method = 'GET', body, participantRole = 'worker', isForm = false } = {}) {
  const headers = {
    Accept: 'application/json',
    'X-Dev-Participant-Id': participantId(participantRole),
  }
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json'

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    credentials: 'same-origin',
    headers,
    ...(body !== undefined ? { body: isForm ? body : JSON.stringify(body) } : {}),
  })
  const payload = await response.json().catch(() => ({}))
  if (!response.ok) {
    const error = new Error(payload?.error?.message || `Request failed (${response.status})`)
    error.status = response.status
    error.code = payload?.error?.code
    error.details = payload?.error?.details
    throw error
  }
  return payload
}

const realApi = {
  createConversation: (input) => request('/conversations', {
    method: 'POST', body: input, participantRole: 'worker',
  }),
  addMessage: (conversationId, input, { mockSpeaker = 'worker' } = {}) => request(
    `/conversations/${encodeURIComponent(conversationId)}/messages`,
    { method: 'POST', body: input, participantRole: mockSpeaker },
  ),
  addVoiceMessage: (conversationId, audio, language, { mockSpeaker = 'worker', fileName = 'pakki-baat-recording.wav' } = {}) => {
    const form = new FormData()
    form.append('audio', audio, fileName)
    form.append('language', language)
    return request(`/conversations/${encodeURIComponent(conversationId)}/voice-messages`, {
      method: 'POST', body: form, isForm: true, participantRole: mockSpeaker,
    })
  },
  getSummary: (conversationId) => request(
    `/conversations/${encodeURIComponent(conversationId)}/summary`,
  ),
}

export const api = API_MODE === 'real' ? realApi : mockApi
export const apiMode = API_MODE
export const getDemoScenario = () => mockApi.getDemo()