# Pakki Baat — P0 API Contract

**Status:** Frozen working-prototype contract
**Base URL:** `/api/v1`
**Languages:** Hindi (`hi`) and Marathi (`mr`)

This contract describes the P0 prototype currently being built. It preserves the existing FastAPI request and response models and does not claim production authentication, legal enforceability or durable storage.

## 1. P0 scope

P0 covers Hindi/Marathi messaging, translation, in-memory conversation history, voice-message transcription and translation, employment-term extraction, original-statement and evidence preservation, missing/ambiguous/conflicting field detection, Promise Difference Detector output, and employment-summary retrieval/refresh. Wispr Flow is an optional desktop-dictation workflow; no public API is assumed.

TTS remains available through the existing endpoint but is optional for the P0 demonstration. It is not a required acceptance criterion unless explicitly promoted.

## 2. Explicitly deferred P1 scope

The following are not P0 requirements:

- Agreement versioning.
- Independent confirmation.
- Confirmation invalidation.
- Clarification workflows.
- Proposal and decision workflows.
- PDF agreement generation.
- Production authentication and authorization.
- PostgreSQL, Supabase, Redis, Celery or object storage.

The repository contains basic agreement extraction and confirmation code, but those routes are not part of the P0 contract and must not be extended during this milestone.

## 3. Participants and identity

Each conversation has one `worker` and one `contractor`. Supported languages are `hi` and `mr`.

For development, the backend identifies the caller using `X-Dev-Participant-Id` and derives the speaker from that identity. Clients must not choose or impersonate the speaker. This is not production authentication.

## 4. P0 endpoints

The application mounts these routes under `/api/v1`.

### Health and welcome

- `GET /` — API welcome response.
- `GET /health` — `{ "status": "healthy" }`.

### Create conversation

`POST /api/v1/conversations`

Request:

```json
{
  "worker": { "name": "Worker", "language": "hi" },
  "contractor": { "name": "Contractor", "language": "mr" }
}
```

Response `201`:

```json
{
  "conversation_id": "conv_<id>",
  "status": "active",
  "worker": { "name": "Worker", "language": "hi" },
  "contractor": { "name": "Contractor", "language": "mr" }
}
```

### Add text message

`POST /api/v1/conversations/{conversation_id}/messages`

Requires `X-Dev-Participant-Id`.

Request:

```json
{
  "original_text": "मुझे रोज़ 700 रुपये चाहिए",
  "language": "hi",
  "input_type": "text"
}
```

Response `201`:

```json
{
  "message_id": "msg_<id>",
  "conversation_id": "conv_<id>",
  "speaker": "worker",
  "original_text": "मुझे रोज़ 700 रुपये चाहिए",
  "language": "hi",
  "translated_text": "<translation>",
  "timestamp": "2026-11-15T10:30:00Z",
  "status": "processed"
}
```

The original text is preserved exactly. Translation is separate and is not agreement.

### Add voice message

`POST /api/v1/conversations/{conversation_id}/voice-messages`

Requires `X-Dev-Participant-Id` and multipart fields `audio` and `language`. The current service accepts `audio/wav`, `audio/x-wav` and `audio/webm`, limits uploads to 10 MB, and does not permanently store audio. A 60-second maximum is defined by the service; duration enforcement remains subject to audio-parser verification.

Response `201` uses the existing `VoiceMessageResponse` model and preserves transcript, translation, speaker, timestamp, transcription metadata, translation metadata and TTS status.

Translation or transcription failure returns an error and must not save a successfully processed message.

### Synthesize speech (optional P0)

`POST /api/v1/voice/synthesize`

Request:

```json
{ "text": "नमस्कार", "language": "hi", "voice": null }
```

Returns raw audio bytes with the provider-selected content type. TTS is optional for P0.

### Retrieve employment summary

`GET /api/v1/conversations/{conversation_id}/summary`

Requires `X-Dev-Participant-Id` and returns `EmploymentDetailsResponse`:

```json
{
  "conversation_id": "conv_<id>",
  "status": "needs_clarification",
  "details": {
    "daily_wage": {
      "value": 700,
      "applicability": "applicable",
      "status": "agreed",
      "explanation": "Both participants stated the same term.",
      "evidence": []
    }
  },
  "unresolved_fields": ["food"],
  "message_count": 2
}
```

Actual responses include all fields defined in `backend/app/schemas/agreements.py`: `daily_wage`, `wage_unit`, `working_hours`, `working_days`, `food`, `accommodation`, `overtime_rate`, `payment_frequency`, `advance_payment` and `job_duration`.

### Refresh employment summary

`POST /api/v1/conversations/{conversation_id}/summary/refresh`

Requires `X-Dev-Participant-Id` and returns the same response shape. New messages must be considered when refreshed.

## 5. Frozen P0 schemas

The existing `Language`, `Participant`, `CreateConversationRequest`, `ConversationResponse`, `CreateMessageRequest`, `MessageResponse`, `SynthesizeSpeechRequest`, `VoiceMessageResponse`, `EmploymentDetailsResponse`, `Evidence` and `Term` models are frozen for this milestone. Unknown request fields are rejected where the current models configure `extra="forbid"`.

## 6. Employment-term and evidence rules

Statuses are `agreed`, `missing`, `ambiguous` and `conflicting`. Evidence must retain message ID, speaker, original statement/transcript, original language, separate translation and confidence when available.

The detector must compare normalized values and units, preserve all conflicting evidence, and never silently choose one promise over another. Translation, transcription and confidence are not agreement. Any unresolved field is surfaced by the summary; P0 does not create an independently confirmed agreement.

## 7. Storage and operational limitations

- Conversations and messages are stored in process memory and are lost on restart.
- Audio is processed in memory and is not permanently stored.
- Development participant IDs are not production authentication.
- Provider model files and local inference dependencies are environment-specific.
- The prototype does not claim legal enforceability.

## 8. Error response

Application errors use:

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable message",
    "details": {}
  }
}
```

Current examples include `AUTHENTICATION_REQUIRED`, `PERMISSION_DENIED`, `CONVERSATION_NOT_FOUND`, `VALIDATION_ERROR`, `VOICE_PROVIDER_FAILED` and `TRANSLATION_PROVIDER_FAILED`.

## 9. P1 deferred contract areas

The following are future work only: complete agreement extraction as a lifecycle, versioned agreement records, independent confirmation, confirmation invalidation, clarification statements/responses, proposal creation/revision/decisions, and PDF generation. These areas require a later contract review before implementation.
