# Pakki Baat Shared API and Data Contract

This document freezes the P0 prototype contract. `docs/API_CONTRACT.md` remains the historical specification; endpoints marked P1 below are deferred and are not claims about the current implementation.

## Languages and identity

- Supported languages: `hi` and `mr`.
- Speaker values: `worker` and `contractor`.
- Participant identity is supplied by the development header `X-Dev-Participant-Id`; clients must not choose the speaker.

## Existing endpoints

- `GET /` — welcome response.
- `GET /health` — health status.
- `POST /api/v1/conversations` — create a conversation with worker and contractor participants.
- `POST /api/v1/conversations/{conversation_id}/messages` — create a text message.
- `POST /api/v1/conversations/{conversation_id}/voice-messages` — upload WAV/WebM voice and store the transcript/translation as a message.
- `POST /api/v1/voice/synthesize` — return raw TTS audio bytes.
- `GET /api/v1/conversations/{conversation_id}/summary` — retrieve extracted employment details.
- `POST /api/v1/conversations/{conversation_id}/summary/refresh` — refresh the summary.
- `POST /api/v1/agreements/extract` — extract an agreement from conversation messages.
- `GET /api/v1/agreements/{agreement_id}` — retrieve an agreement.
- `POST /api/v1/agreements/{agreement_id}/confirm` — confirm or reject a version.

## P0 and P1 scope

P0 is Hindi/Marathi messaging, Wispr Flow desktop-dictation workflow, translation, conversation history, employment-term extraction, evidence preservation, missing/ambiguous/conflicting indicators and the employment summary. TTS is deferred unless essential to the demonstration.

Clarification, proposal, decision, agreement-versioning, confirmation-invalidation and PDF endpoints described in `docs/API_CONTRACT.md` are P1/deferred. Existing agreement routes remain in the repository but are not P0 acceptance criteria.

## Message invariants

Every message preserves:

- message ID and conversation ID;
- server-derived speaker;
- original text/transcript;
- original language;
- separate translated text;
- timestamp and processing status.

Voice messages additionally preserve transcription and translation metadata. Translation or transcription is never agreement.

## Provider interfaces

`SpeechToTextProvider.transcribe(audio, language, content_type)` returns text, language, confidence, provider, model and request metadata.

`TranslationProvider.translate(text, source_language, target_language)` returns translated text, both language codes, provider, model and request metadata.

`TextToSpeechProvider.synthesize(text, language, voice)` returns audio bytes, content type, language, voice, provider and request metadata.

Local and cloud providers must satisfy these interfaces without changing route payloads.

## Employment term contract

The current term statuses are `agreed`, `missing`, `ambiguous` and `conflicting`. Evidence must include message ID, speaker, original text, language, translated text and confidence. Any unresolved field blocks summary readiness. This does not authorize independent confirmation in P0.

## Integration rules

- Shared schema changes require all three developers’ review.
- Core backend owns endpoint shape and lifecycle semantics.
- AI owns classification and explanations.
- Voice owns provider internals and metadata.
- No developer may rename an existing response field unilaterally.

## Frozen P0 schemas

The existing `CreateConversationRequest`, `ConversationResponse`, `CreateMessageRequest`, `MessageResponse`, `VoiceMessageResponse`, `SynthesizeSpeechRequest`, `EmploymentDetailsResponse`, `Evidence` and `Term` models are frozen for this milestone. Changes require a PR to the primary owner and review from affected developers.
