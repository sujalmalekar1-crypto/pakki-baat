import uuid
from datetime import datetime, timezone

from app.api.deps import ParticipantIdentity
from app.api.errors import APIError
from app.db.repositories.memory import (
    StoredMessage,
    get_conversation,
    save_message,
)
from app.schemas.conversations import Language
from app.schemas.voice import (
    TTSMessageMetadata,
    TTSStatus,
    TranslationMetadata,
    TranscriptionMetadata,
    VoiceMessageResponse,
)
from app.voice.interfaces import SpeechToTextProvider, TranslationProvider


ALLOWED_AUDIO_TYPES = {"audio/wav", "audio/x-wav", "audio/webm"}
MAX_AUDIO_BYTES = 10 * 1024 * 1024
MAX_AUDIO_SECONDS = 60


def add_voice_message(
    conversation_id: str,
    participant: ParticipantIdentity,
    *,
    audio: bytes,
    content_type: str,
    language: Language,
    stt: SpeechToTextProvider,
    translator: TranslationProvider,
) -> VoiceMessageResponse:
    conversation = get_conversation(conversation_id)
    if conversation is None:
        raise APIError(404, "CONVERSATION_NOT_FOUND", "Conversation not found")
    speaker = _speaker_for(conversation, participant)
    if not audio:
        raise APIError(422, "AUDIO_EMPTY", "Audio file is empty")
    if len(audio) > MAX_AUDIO_BYTES:
        raise APIError(413, "AUDIO_TOO_LARGE", "Audio file exceeds the maximum allowed size")
    if content_type not in ALLOWED_AUDIO_TYPES:
        raise APIError(415, "UNSUPPORTED_AUDIO_TYPE", "Unsupported audio type")
    try:
        transcript = stt.transcribe(audio, language=language, content_type=content_type)
        target = conversation.contractor.language if speaker == "worker" else conversation.worker.language
        translation = translator.translate(
            transcript["text"], source_language=language, target_language=target
        )
    except Exception as exc:
        raise APIError(502, "VOICE_PROVIDER_FAILED", "Voice provider failed") from exc
    if not transcript["text"].strip() or not translation["translated_text"].strip():
        raise APIError(502, "VOICE_PROVIDER_FAILED", "Voice provider returned empty output")
    message_id = f"msg_{uuid.uuid4().hex}"
    timestamp = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    save_message(StoredMessage(
        message_id=message_id, conversation_id=conversation_id, speaker=speaker,
        original_text=transcript["text"], language=language.value,
        translated_text=translation["translated_text"], timestamp=timestamp,
        status="processed", input_type="audio",
        transcription_metadata=dict(transcript), translation_metadata=dict(translation),
    ))
    return VoiceMessageResponse(
        message_id=message_id, conversation_id=conversation_id, speaker=speaker,
        original_text=transcript["text"], language=language,
        translated_text=translation["translated_text"], timestamp=timestamp,
        status="processed", input_type="audio",
        transcription=TranscriptionMetadata(**transcript),
        translation=TranslationMetadata(**translation),
        tts=TTSMessageMetadata(status=TTSStatus.NOT_REQUESTED),
    )


def _speaker_for(conversation, participant: ParticipantIdentity) -> str:
    if participant.participant_id == conversation.worker_participant_id:
        return "worker"
    if participant.participant_id == conversation.contractor_participant_id:
        return "contractor"
    raise APIError(403, "PERMISSION_DENIED", "Permission denied")
