
# Pakki Baat — API Contract

Version: 1.0
Status: Approved MVP specification
Base URL: /api/v1

## 1. Product Overview

Pakki Baat helps workers and contractors communicate employment
terms across language barriers and create a mutually understood
agreement.

Initial languages:
- Hindi: hi
- Marathi: mr

## 2. Technology Stack

- Frontend: React + Vite + Tailwind CSS
- Backend: Python 3.11 + FastAPI
- Validation: Pydantic
- Database: PostgreSQL / Supabase
- AI: LLM with structured JSON output

## 3. Participants

Supported roles:
- worker
- contractor

The backend must identify participants through authentication.
Never trust a role supplied by the frontend for authorization.

## 4. Employment Fields

| Field | Type |
|---|---|
| daily_wage | number or null |
| currency | string |
| working_hours | number or null |
| overtime_rate | number or null |
| payment_frequency | string or null |
| food | string or null |
| accommodation | string or null |
| job_duration | string or null |

Currency defaults to INR only when explicitly established
by the conversation or confirmed as the application default.

## 5. Field Status

Every employment field must have one status:

- agreed
- missing
- ambiguous
- conflicting

Rules:
- agreed: Both parties explicitly accept the same term.
- missing: No sufficient information was provided.
- ambiguous: Information is unclear.
- conflicting: Statements or interpretations disagree.

One person's statement alone cannot establish mutual agreement.

## 6. Evidence Structure

Every extracted field must preserve its supporting evidence.

Example:

{
  "value": 700,
  "status": "agreed",
  "currency": "INR",
  "evidence": [
    {
      "message_id": "msg_001",
      "speaker": "worker",
      "original_text": "Mujhe 700 rupaye roz milenge",
      "language": "hi",
      "translated_text": "I will receive 700 rupees daily"
    }
  ],
  "confidence": 0.96
}

Confidence is an estimate, not proof of agreement.

Never discard original statements or replace them with translations.

## 7. API Endpoints

### A. Create Conversation

POST /conversations

Request:

{
  "worker": {
    "name": "Ramesh",
    "language": "hi"
  },
  "contractor": {
    "name": "Amit",
    "language": "mr"
  }
}

Response:

{
  "conversation_id": "conv_001",
  "status": "active",
  "worker": {
    "name": "Ramesh",
    "language": "hi"
  },
  "contractor": {
    "name": "Amit",
    "language": "mr"
  }
}

The backend generates the ID.

### B. Add Message

POST /conversations/{conversation_id}/messages

Request:

{
  "original_text": "Mujhe 700 rupaye roz chahiye",
  "language": "hi",
  "input_type": "text"
}

Response:

{
  "message_id": "msg_001",
  "conversation_id": "conv_001",
  "speaker": "worker",
  "original_text": "Mujhe 700 rupaye roz chahiye",
  "language": "hi",
  "translated_text": "I want 700 rupees per day",
  "timestamp": "2026-11-10T18:30:00Z",
  "status": "processed"
}

The authenticated participant determines the speaker.
The backend generates the message ID and timestamp.

Supported input types:
- text
- audio (future integration)

### C. Extract Agreement

POST /agreements/extract

Request:

{
  "conversation_id": "conv_001"
}

Response:

{
  "agreement_id": "agr_001",
  "conversation_id": "conv_001",
  "version": 1,
  "status": "needs_clarification",
  "terms": {
    "daily_wage": {
      "value": 700,
      "currency": "INR",
      "status": "agreed",
      "evidence": []
    },
    "food": {
      "value": null,
      "status": "conflicting",
      "evidence": [
        {
          "speaker": "worker",
          "original_text": "Khana alag se milega",
          "interpreted_value": "provided_separately"
        },
        {
          "speaker": "contractor",
          "original_text": "Khana isi paisa mein hai",
          "interpreted_value": "included_in_wage"
        }
      ]
    },
    "working_hours": {
      "value": null,
      "status": "missing",
      "evidence": []
    }
  },
  "unresolved_fields": [
    "food",
    "working_hours"
  ]
}

The AI extracts terms but the backend validates statuses.
An unresolved conflict must never be silently resolved.

### D. Submit Clarification

POST /agreements/{agreement_id}/clarifications

Request:

{
  "field": "food",
  "original_text": "Mujhe khana alag se chahiye",
  "language": "hi"
}

Response:

{
  "agreement_id": "agr_001",
  "version": 2,
  "field": "food",
  "status": "needs_clarification",
  "message": "Waiting for contractor response"
}

Rules:
- Both parties must have an opportunity to clarify.
- Preserve every clarification as evidence.
- One clarification cannot automatically resolve a conflict.
- Both parties must explicitly accept the same interpretation.
- Every accepted modification creates a new version.
- Previous confirmations become invalid.

### E. Confirm Agreement

POST /agreements/{agreement_id}/confirm

Request:

{
  "version": 2,
  "decision": "confirm"
}

Response after first confirmation:

{
  "agreement_id": "agr_001",
  "version": 2,
  "decision": "confirm",
  "confirmation_status": "partially_confirmed"
}

Response after both confirmations:

{
  "agreement_id": "agr_001",
  "version": 2,
  "confirmation_status": "confirmed"
}

Rules:
- Both participants confirm independently.
- Backend identifies the participant.
- Both must confirm the current version.
- Missing, ambiguous and conflicting fields block final confirmation.
- Rejection must be supported.
- Duplicate requests must not create duplicate confirmations.
- Any modification invalidates previous confirmations.

## 8. Agreement Statuses

- draft
- needs_clarification
- ready_for_confirmation
- partially_confirmed
- confirmed
- rejected

## 9. Error Response Format

All API errors should follow this structure:

{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request data",
    "details": {}
  }
}

Expected HTTP status codes:
- 200: Successful retrieval or processing
- 201: Resource created
- 400: Invalid request
- 401: Authentication required
- 403: Permission denied
- 404: Resource not found
- 409: Version conflict
- 422: Validation error
- 500: Internal server error

## 10. Engineering Rules

1. Never invent employment terms.
2. Preserve original statements.
3. Preserve speaker identity and language.
4. Keep translations separate.
5. Use Pydantic for request validation.
6. Use deterministic backend logic for agreement readiness.
7. Never let frontend determine agreement validity.
8. Every modification creates a new immutable version.
9. Confirmations belong to a specific version.
10. Never expose API keys in frontend code.
11. Obtain recording consent before recording.
12. Protect personal information.

## 11. Frontend Responsibilities

- Follow the exact API field names.
- Use mock JSON responses initially.
- Display missing and ambiguous terms.
- Highlight conflicting terms.
- Display original statements.
- Prevent users from assuming unresolved terms are agreed.
- Show confirmation status for each participant.

## 12. Backend Responsibilities

- Implement endpoints using FastAPI.
- Validate requests using Pydantic.
- Implement AI extraction.
- Preserve evidence.
- Detect conflicts deterministically.
- Manage agreement versions.
- Enforce independent confirmations.
- Write automated tests.

## 13. Development Coordination

- Frontend and backend development happen in parallel.
- Both developers follow this contract.
- Any contract change must be discussed and documented.
- Use mock responses until backend integration.
- Test the complete workflow before the hackathon demo.
