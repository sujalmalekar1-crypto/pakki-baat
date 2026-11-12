import uuid
from datetime import datetime, timezone

from app.api.deps import ParticipantIdentity
from app.api.errors import APIError
from app.db.repositories.memory import StoredMessage, get_conversation, save_message
from app.schemas.messages import CreateMessageRequest, MessageResponse
from app.services.translation import mock_translate


def add_message(
    conversation_id: str,
    participant: ParticipantIdentity,
    request: CreateMessageRequest,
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
    translated_text = mock_translate(original_text, request.language.value)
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
