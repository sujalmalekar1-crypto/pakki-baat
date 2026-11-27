from fastapi import APIRouter, Depends

from app.api.deps import ParticipantIdentity, get_current_participant
from app.schemas.messages import CreateMessageRequest, MessageResponse
from app.services.messages import add_message, get_translation_provider
from app.voice.interfaces import TranslationProvider

router = APIRouter(prefix="/conversations", tags=["messages"])


@router.post(
    "/{conversation_id}/messages",
    status_code=201,
    response_model=MessageResponse,
)
def create_message_endpoint(
    conversation_id: str,
    body: CreateMessageRequest,
    participant: ParticipantIdentity = Depends(get_current_participant),
    translator: TranslationProvider = Depends(get_translation_provider),
) -> MessageResponse:
    return add_message(conversation_id, participant, body, translator)
