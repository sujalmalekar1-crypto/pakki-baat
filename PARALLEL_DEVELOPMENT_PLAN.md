# Pakki Baat Parallel Development Plan

## Current worktree and preservation

The repository currently has uncommitted backend, frontend and documentation changes, including `docs/API_CONTRACT.md` and a malformed-looking untracked file whose name begins `t `. No reset, clean, overwrite or deletion is allowed. The five planning documents are planning artifacts; application code remains untouched by this plan.

## Workstream boundaries

| Developer | Primary directories | Must not edit without coordination |
|---|---|---|
| Sujal | `backend/app/api/` including `backend/app/api/v1/voice.py`, core conversation/message services, `backend/app/db/`, frozen conversation/message/voice schemas, `backend/tests/conftest.py` | AI implementation and provider internals |
| Lavinesh | `backend/app/services/promise_difference.py`, `backend/app/services/details.py`, `backend/app/schemas/agreements.py`, `backend/app/schemas/details.py`, extraction tests | API routes, repository, shared message/voice schemas and provider files |
| Varun | `backend/app/voice/`, provider-specific `backend/app/services/voice.py` changes, `backend/requirements.txt`, provider/local-model tests, `frontend/app.js`, `frontend/index.html` and `frontend/styles.css` | API route files, agreement logic and shared schemas |

Every listed source file has exactly one primary owner. Non-owners coordinate changes through PRs reviewed by the primary owner.

## Dependency order

1. Freeze the existing P0 request/response schemas and endpoint behavior.
2. Mark clarification, proposal, versioning, confirmation and PDF work P1/deferred.
3. Sujal confirms endpoint and authorization behavior.
4. Varun verifies the local translation checkpoint and implements local providers behind the frozen Protocols.
5. Lavinesh improves normalized extraction against stored message/evidence data.
6. Sujal integrates refreshed summaries without adding P1 agreement lifecycle work.
7. All developers run contract, provider, workflow and frontend smoke tests.

## Parallel sequence

### Phase 0 — Contract checkpoint

- Compare implementation against `docs/API_CONTRACT.md`.
- Record intentional mismatches before coding.
- Agree on required fields and error codes.

### Phase 1 — Independent work

- Sujal: conversation/message APIs, authorization, summary integration and shared fixtures.
- Lavinesh: deterministic normalized term comparison and evidence tests.
- Varun: Wispr Flow workflow, local STT/translation adapters and model-loading configuration; TTS only if promoted into P0.

### Phase 2 — Integration

- Wire local providers through dependency functions.
- Run text and voice messages through the same conversation history.
- Verify summaries include voice transcripts and preserved evidence.

### Phase 3 — Demonstration readiness

- Start FastAPI and serve the existing frontend.
- Create a conversation.
- Send Hindi and Marathi text.
- Upload or record voice.
- Verify translated messages and summary refresh.
- Demonstrate a real conflicting promise and confirm that the summary reports it; confirmation remains deferred.

## Testing responsibilities

- Sujal: API status codes, authorization, response compatibility, summary refresh and shared fixture tests.
- Lavinesh: unit tests for every field, units, equivalent values, missing/ambiguous/conflicting cases and evidence.
- Varun: fake-provider protocol tests, local-model integration tests and audio validation. TTS tests are conditional on promotion.
- Shared: one end-to-end conversation workflow test and one frontend smoke test.

## Main merge risks

- Changing `MessageResponse` or `VoiceMessageResponse` while another branch depends on the old fields.
- Both Sujal and Varun editing the same route to change dependency wiring.
- AI changing `Term.value` shape while frontend rendering assumes JSON-compatible scalar/dict values.
- Cached provider dependencies retaining stale configuration during tests.
- Treating translated text as evidence of agreement rather than preserving the original statement.
- Adding local-model dependencies directly to the base requirements without checking Windows/Python 3.11 wheels and 16 GB RAM.
- Agreement extraction caching old terms after new messages; for P0 this is a summary-refresh risk, not an agreement-versioning task.

## Definition of done

- Existing APIs remain compatible.
- Local providers satisfy the existing Protocols.
- No paid cloud call is required for the local demo.
- Original messages and evidence remain available.
- Conflicts and unresolved terms are clearly surfaced in the employment summary; confirmation remains deferred.
- Tests pass in a Linux/WSL environment or a documented Windows-compatible test setup.
