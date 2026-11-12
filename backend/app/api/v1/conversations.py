from fastapi import APIRouter, Depends

from app.api.deps import ParticipantIdentity, get_current_participant
from app.schemas.conversations import ConversationResponse, CreateConversationRequest
from app.services.conversations import create_conversation

router = APIRouter(prefix="/conversations", tags=["conversations"])


@router.post("", status_code=201, response_model=ConversationResponse)
def create_conversation_endpoint(
    body: CreateConversationRequest,
    _participant: ParticipantIdentity = Depends(get_current_participant),
) -> ConversationResponse:
    return create_conversation(worker=body.worker, contractor=body.contractor)
