import { mockApi } from './mockApi.js'
import { validateAgreement } from './contract.js'

const API_MODE = import.meta.env.VITE_API_MODE === 'real' ? 'real' : 'mock'
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/$/, '')

async function request(path, body) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: 'POST', credentials: 'include',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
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
  createConversation: (input) => request('/conversations', input),
  addMessage: (conversationId, input) => request(`/conversations/${encodeURIComponent(conversationId)}/messages`, input),
  extractAgreement: async (input) => validateAgreement(await request('/agreements/extract', input)),
  submitClarification: (agreementId, input) => request(`/agreements/${encodeURIComponent(agreementId)}/clarifications`, input),
  confirmAgreement: (agreementId, input) => request(`/agreements/${encodeURIComponent(agreementId)}/confirm`, input),
}

export const api = API_MODE === 'real' ? realApi : mockApi
export const apiMode = API_MODE
export const getDemoScenario = () => mockApi.getDemo()
