# Varun — Voice and Language Tasks

## Current baseline

Voice contracts are defined in `backend/app/voice/interfaces.py`. Google adapters are in `backend/app/voice/google_speech.py`, `google_translation.py` and `google_tts.py`. The voice route is `backend/app/api/v1/voice.py`; voice processing is in `backend/app/services/voice.py`. The frontend records WebM, accepts WAV/WebM uploads, and calls the existing voice endpoint.

## Owned files

- `backend/app/voice/interfaces.py` only when a contract change is approved
- `backend/app/voice/config.py`
- `backend/app/voice/google_*.py` during the transition period
- New local adapters under `backend/app/voice/`
- `backend/app/services/voice.py` for provider-specific integration only
- `backend/requirements.txt` — primary owner of voice/local-model dependencies
- `backend/tests/test_google_providers.py` and new local-provider tests
- `frontend/app.js` — voice/language UI changes only; API shape remains Sujal-owned
- `frontend/index.html` and `frontend/styles.css` — primary frontend owner

`backend/app/api/v1/voice.py` is primarily owned by Sujal. Varun submits provider wiring changes through a PR and does not edit it directly in parallel.

Do not change message schemas, agreement logic or repository ownership.

## Current gaps

- Runtime voice routes instantiate Google providers directly.
- Google credentials and `GOOGLE_CLOUD_PROJECT` are still required by concrete providers.
- No local STT, translation or TTS implementation exists.
- Wispr Flow has no verified public backend API integration in this repository; treat it as optional desktop dictation that can feed text into the normal message endpoint.
- The frontend does not request or render TTS audio after messages; TTS is deferred unless essential to the demo.

## Local-first direction

- STT: Faster-Whisper CPU INT8, beginning with `small` or `base`.
- Translation: IndicTrans2 distilled Indic–Indic CT2 model for Hindi↔Marathi.
- TTS: deferred for P0; evaluate AI4Bharat Indic-TTS only if spoken output becomes essential to the demo.

The exact local translation checkpoint and runtime remain pending verification on Windows 11/Python 3.11/16 GB RAM. The preferred starting point is a distilled IndicTrans2 Indic–Indic CT2 model, pending download, license, quality and CPU-latency verification.

All implementations must return the existing Protocol result dictionaries and preserve provider/model metadata. Audio is processed in memory and is not permanently stored.

## Acceptance criteria

- Real Hindi and Marathi audio can be transcribed locally.
- Hindi↔Marathi translation works without network credentials after model download.
- TTS is not a P0 acceptance criterion unless the team promotes it into the demo scope.
- Provider failures do not save partially processed messages.
- Provider unit tests use fakes; integration tests use downloaded local models and never paid APIs.
- Wispr Flow remains optional and is not represented as a guaranteed API dependency.
