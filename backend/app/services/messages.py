import uuid
from datetime import datetime, timezone
from functools import lru_cache

from app.api.deps import ParticipantIdentity
from app.api.errors import APIError
from app.db.repositories.memory import StoredMessage, get_conversation, save_message
from app.schemas.messages import CreateMessageRequest, MessageResponse
from app.voice.google_translation import GoogleTranslationProvider
from app.voice.interfaces import TranslationProvider


@lru_cache(maxsize=1)
def get_translation_provider() -> TranslationProvider:
    return GoogleTranslationProvider.from_application_default_credentials()


def add_message(
    conversation_id: str,
    participant: ParticipantIdentity,
    request: CreateMessageRequest,
    translator: TranslationProvider,
) -> MessageResponse:
    conversation = get_conversation(conversation_id)
    if conversation is None:
        raise APIError(
            status_code=404,
            code="CONVERSATION_NOT_FOUND",
            message="Conversation not found",
        )

    if participant.participant_id == conversation.worker_participant_id:
        speaker = "worker"
    elif participant.participant_id == conversation.contractor_participant_id:
        speaker = "contractor"
    else:
        raise APIError(
            status_code=403,
            code="PERMISSION_DENIED",
            message="Permission denied",
        )

    original_text = request.original_text
    target_language = (
        conversation.contractor.language
        if speaker == "worker"
        else conversation.worker.language
    )
    try:
        translation = translator.translate(
            original_text,
            source_language=request.language,
            target_language=target_language,
        )
    except Exception as exc:
        raise APIError(502, "TRANSLATION_PROVIDER_FAILED", "Translation provider failed") from exc
    translated_text = translation["translated_text"]
    if not translated_text.strip():
        raise APIError(502, "TRANSLATION_PROVIDER_FAILED", "Translation provider returned empty output")
    message = StoredMessage(
        message_id=f"msg_{uuid.uuid4().hex}",
        conversation_id=conversation.conversation_id,
        speaker=speaker,
        original_text=original_text,
        language=request.language.value,
        translated_text=translated_text,
        timestamp=_utc_timestamp(),
        status="processed",
    )
    save_message(message)
    return MessageResponse(
        message_id=message.message_id,
        conversation_id=message.conversation_id,
        speaker=speaker,
        original_text=message.original_text,
        language=request.language,
        translated_text=message.translated_text,
        timestamp=message.timestamp,
        status="processed",
    )


def _utc_timestamp() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
