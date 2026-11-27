# Sujal — Core Backend Tasks

## Current baseline

The backend is a FastAPI application under `backend/app`. It uses in-memory dictionaries in `backend/app/db/repositories/memory.py`. Conversation creation is implemented, with fixed development participant IDs from `backend/app/domain/dev_participants.py`. Text messages, voice messages, employment-detail summaries, agreement extraction and confirmation routes are registered in `backend/app/api/v1/router.py`.

## Owned files

- `backend/app/main.py`
- `backend/app/api/deps.py`
- `backend/app/api/errors.py`
- `backend/app/api/v1/router.py`
- `backend/app/api/v1/conversations.py`
- `backend/app/api/v1/messages.py`
- `backend/app/api/v1/agreements.py`
- `backend/app/api/v1/details.py`
- `backend/app/api/v1/voice.py` — primary API owner; Varun contributes provider changes through PRs
- `backend/app/services/conversations.py`
- `backend/app/services/messages.py`
- `backend/app/services/agreements.py`
- `backend/app/db/repositories/memory.py`
- `backend/tests/conftest.py` — shared fixture owner
- `backend/tests/test_conversations.py`
- `backend/tests/test_messages.py`
- `backend/tests/test_cors.py`
- `backend/tests/test_voice_models.py` for shared API compatibility
- `docs/API_CONTRACT.md` — primary contract owner; changes require all-developer review

`backend/app/schemas/conversations.py`, `backend/app/schemas/messages.py` and `backend/app/schemas/voice.py` are frozen shared contracts; Sujal is their primary owner.

Shared schemas and `docs/API_CONTRACT.md` require review from all developers before edits. Sujal owns the merge of shared contract changes.

## Responsibilities for the next implementation

1. Preserve the existing conversation and message response shapes.
2. Keep participant identity server-controlled.
3. Keep P1 agreement lifecycle work out of the P0 implementation.
4. Keep storage in memory; do not add PostgreSQL, Redis, Celery or object storage.
5. Inject provider interfaces rather than importing concrete providers in business logic where practical.
6. Map provider failures to the existing structured API error format.

## Current backend issues to coordinate

- `backend/app/services/messages.py` currently uses a cached concrete Google translation dependency; this must remain replaceable for local providers.
- Agreement, confirmation, clarification, proposal and PDF work is explicitly P1/deferred.

## Acceptance criteria

- Existing text and voice endpoints remain backward compatible.
- A conversation can be created, messages can be stored, and a summary can be retrieved without a database.
- A changed message is reflected in the refreshed employment summary.
- Conflicting, missing or ambiguous terms are visibly reported in the summary.
- Unauthorized participants receive the existing structured 401/403 errors.

## P1 deferred

Agreement versioning, independent confirmation, confirmation invalidation, clarification workflows, proposals, decisions and PDF agreement generation are not acceptance criteria for this prototype.
