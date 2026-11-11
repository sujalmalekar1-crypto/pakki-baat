import { EMPLOYMENT_FIELDS } from './contract.js'

const demoAgreement = {
  agreement_id: 'agr_demo_001', conversation_id: 'conv_demo_001', version: 1,
  status: 'needs_clarification', unresolved_fields: ['food', 'working_hours', 'overtime_rate', 'payment_frequency'],
  terms: {
    daily_wage: { value: 700, currency: 'INR', status: 'agreed', evidence: [
      { speaker: 'worker', original_text: 'माझी रोजची मजुरी सातशे रुपये असेल.', language: 'mr', translated_text: 'मेरी रोज़ की मज़दूरी सात सौ रुपये होगी।' },
      { speaker: 'contractor', original_text: 'हाँ, रोज़ सात सौ रुपये दूँगा।', language: 'hi', translated_text: 'हो, मी रोज सातशे रुपये देईन.' },
    ] },
    currency: { value: 'INR', status: 'agreed', evidence: [] },
    food: { value: null, status: 'conflicting', evidence: [
      { speaker: 'worker', original_text: 'जेवण वेगळं मिळेल का?', language: 'mr', translated_text: 'क्या खाना अलग से मिलेगा?' },
      { speaker: 'contractor', original_text: 'खाना इसी रकम में शामिल रहेगा।', language: 'hi', translated_text: 'जेवण याच रकमेत समाविष्ट असेल.' },
    ] },
    working_hours: { value: null, status: 'conflicting', evidence: [
      { speaker: 'worker', original_text: 'काम सकाळी आठ ते संध्याकाळी पाचपर्यंत असेल.', language: 'mr', translated_text: 'काम सुबह आठ से शाम पाँच बजे तक होगा।' },
      { speaker: 'contractor', original_text: 'काम सुबह आठ से शाम छह बजे तक होगा।', language: 'hi', translated_text: 'काम सकाळी आठ ते संध्याकाळी सहापर्यंत असेल.' },
    ] },
    overtime_rate: { value: null, status: 'conflicting', evidence: [
      { speaker: 'worker', original_text: 'पाच वाजल्यानंतर प्रत्येक तासासाठी शंभर रुपये ओव्हरटाइम द्या.', language: 'mr', translated_text: 'पाँच बजे के बाद हर घंटे के लिए सौ रुपये ओवरटाइम दीजिए।' },
      { speaker: 'contractor', original_text: 'ओवरटाइम के लिए अस्सी रुपये प्रति घंटा मिलेंगे।', language: 'hi', translated_text: 'ओव्हरटाइमसाठी दर तासाला ऐंशी रुपये मिळतील.' },
    ] },
    payment_frequency: { value: null, status: 'conflicting', evidence: [
      { speaker: 'worker', original_text: 'मजुरी रोज काम संपल्यावर द्या.', language: 'mr', translated_text: 'मज़दूरी हर दिन काम खत्म होने पर दीजिए।' },
      { speaker: 'contractor', original_text: 'मैं पूरे हफ्ते का भुगतान हर शनिवार करूँगा।', language: 'hi', translated_text: 'मी संपूर्ण आठवड्याची मजुरी दर शनिवारी देईन.' },
    ] },
    accommodation: { value: 'Shared room; drinking water provided', status: 'agreed', evidence: [
      { speaker: 'worker', original_text: 'सामायिक खोली चालेल, पण पिण्याचं पाणी उपलब्ध असेल ना?', language: 'mr', translated_text: 'साझा कमरा ठीक है, लेकिन पीने का पानी मिलेगा न?' },
      { speaker: 'contractor', original_text: 'हाँ, साझा कमरा और पीने का पानी मेरी तरफ़ से रहेगा।', language: 'hi', translated_text: 'हो, सामायिक खोली आणि पिण्याचे पाणी माझ्याकडून असेल.' },
    ] },
    job_duration: { value: '30 days, starting Monday', status: 'agreed', evidence: [
      { speaker: 'worker', original_text: 'काम सोमवारपासून सुरू होईल आणि तीस दिवस चालेल का?', language: 'mr', translated_text: 'काम सोमवार से शुरू होगा और तीस दिन चलेगा क्या?' },
      { speaker: 'contractor', original_text: 'हाँ, सोमवार से शुरू होकर लगभग तीस दिन चलेगा।', language: 'hi', translated_text: 'हो, सोमवारपासून सुरू होऊन साधारण तीस दिवस चालेल.' },
    ] },
  },
}
const conversations = new Map()
const confirmations = new Map()
const clarifications = new Map()
let nextId = 1
const clone = (value) => structuredClone(value)
const id = (prefix) => `${prefix}_mock_${nextId++}`

export const mockApi = {
  clearSession(conversationId, agreementId) {
    if (conversationId) conversations.delete(conversationId)
    if (agreementId) {
      clarifications.delete(agreementId)
      for (const key of confirmations.keys()) {
        if (key.startsWith(`${agreementId}:`)) confirmations.delete(key)
      }
    }
  },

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
        { message_id: 'demo_msg_001', speaker: 'worker', original_text: 'मला सोमवारपासून पुण्यातल्या बांधकामाच्या ठिकाणी काम सुरू करायचं आहे. काम तीस दिवसांचं असेल का?', language: 'mr', translated_language: 'hi', translated_text: 'मुझे सोमवार से पुणे की निर्माण साइट पर काम शुरू करना है। क्या काम तीस दिनों का होगा?', english_text: 'I want to start work at the construction site in Pune from Monday. Will the job last thirty days?' },
        { message_id: 'demo_msg_002', speaker: 'contractor', original_text: 'हाँ, काम सोमवार से शुरू होगा और लगभग तीस दिन चलेगा।', language: 'hi', translated_language: 'mr', translated_text: 'हो, काम सोमवारपासून सुरू होईल आणि साधारण तीस दिवस चालेल.', english_text: 'Yes, work will start on Monday and last about thirty days.' },
        { message_id: 'demo_msg_003', speaker: 'worker', original_text: 'माझी रोजची मजुरी सातशे रुपये असेल. जेवण वेगळं मिळेल का?', language: 'mr', translated_language: 'hi', translated_text: 'मेरी रोज़ की मज़दूरी सात सौ रुपये होगी। क्या खाना अलग से मिलेगा?', english_text: 'My daily wage will be ₹700. Will food be provided separately?' },
        { message_id: 'demo_msg_004', speaker: 'contractor', original_text: 'हाँ, रोज़ सात सौ रुपये दूँगा, लेकिन खाना इसी रकम में शामिल रहेगा।', language: 'hi', translated_language: 'mr', translated_text: 'हो, मी रोज सातशे रुपये देईन, पण जेवण याच रकमेत समाविष्ट असेल.', english_text: 'Yes, I will pay ₹700 per day, but food will be included in that amount.' },
        { message_id: 'demo_msg_005', speaker: 'worker', original_text: 'काम सकाळी आठ ते संध्याकाळी पाचपर्यंत असेल आणि मध्ये एक तास विश्रांती असेल, बरोबर?', language: 'mr', translated_language: 'hi', translated_text: 'काम सुबह आठ से शाम पाँच बजे तक होगा और बीच में एक घंटे का आराम रहेगा, सही?', english_text: 'The work will be from 8 a.m. to 5 p.m., with a one-hour break, right?' },
        { message_id: 'demo_msg_006', speaker: 'contractor', original_text: 'काम सुबह आठ से शाम छह बजे तक होगा और बीच में एक घंटे का आराम रहेगा।', language: 'hi', translated_language: 'mr', translated_text: 'काम सकाळी आठ ते संध्याकाळी सहा वाजेपर्यंत असेल आणि मध्ये एक तास विश्रांती असेल.', english_text: 'Work will be from 8 a.m. to 6 p.m., with a one-hour break.' },
        { message_id: 'demo_msg_007', speaker: 'worker', original_text: 'पाच वाजल्यानंतर प्रत्येक तासासाठी शंभर रुपये ओव्हरटाइम द्या.', language: 'mr', translated_language: 'hi', translated_text: 'पाँच बजे के बाद हर घंटे के लिए सौ रुपये ओवरटाइम दीजिए।', english_text: 'Please pay ₹100 in overtime for each hour after 5 p.m.' },
        { message_id: 'demo_msg_008', speaker: 'contractor', original_text: 'ओवरटाइम के लिए अस्सी रुपये प्रति घंटा मिलेंगे।', language: 'hi', translated_language: 'mr', translated_text: 'ओव्हरटाइमसाठी दर तासाला ऐंशी रुपये मिळतील.', english_text: 'Overtime will be paid at ₹80 per hour.' },
        { message_id: 'demo_msg_009', speaker: 'worker', original_text: 'मजुरी रोज काम संपल्यावर द्या. आठवडाभर थांबणं मला शक्य नाही.', language: 'mr', translated_language: 'hi', translated_text: 'मज़दूरी हर दिन काम खत्म होने पर दीजिए। मेरे लिए पूरे हफ़्ते इंतज़ार करना मुश्किल है।', english_text: 'Please pay me at the end of each workday. I cannot wait a full week.' },
        { message_id: 'demo_msg_010', speaker: 'contractor', original_text: 'मैं पूरे हफ्ते का भुगतान हर शनिवार करूँगा।', language: 'hi', translated_language: 'mr', translated_text: 'मी संपूर्ण आठवड्याची मजुरी दर शनिवारी देईन.', english_text: 'I will pay the full week’s wages every Saturday.' },
        { message_id: 'demo_msg_011', speaker: 'worker', original_text: 'सामायिक खोली चालेल, पण पिण्याचं पाणी उपलब्ध असेल ना?', language: 'mr', translated_language: 'hi', translated_text: 'साझा कमरा ठीक है, लेकिन पीने का पानी मिलेगा न?', english_text: 'A shared room is fine, but will drinking water be available?' },
        { message_id: 'demo_msg_012', speaker: 'contractor', original_text: 'हाँ, साझा कमरा और पीने का पानी मेरी तरफ़ से रहेगा।', language: 'hi', translated_language: 'mr', translated_text: 'हो, सामायिक खोली आणि पिण्याचे पाणी माझ्याकडून असेल.', english_text: 'Yes, I will provide a shared room and drinking water.' },
      ],
    }
  },
}
