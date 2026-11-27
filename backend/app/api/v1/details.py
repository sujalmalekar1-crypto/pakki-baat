from fastapi import APIRouter, Depends

from app.api.deps import ParticipantIdentity, get_current_participant
from app.api.errors import APIError
from app.db.repositories.memory import get_conversation
from app.schemas.details import EmploymentDetailsResponse
from app.services.details import get_employment_details

router = APIRouter(prefix="/conversations", tags=["employment-details"])


def _ensure_participant(conversation_id: str, participant: ParticipantIdentity) -> None:
    conversation = get_conversation(conversation_id)
    if conversation is None:
        raise APIError(404, "CONVERSATION_NOT_FOUND", "Conversation not found")
    if participant.participant_id not in {
        conversation.worker_participant_id,
        conversation.contractor_participant_id,
    }:
        raise APIError(403, "PERMISSION_DENIED", "Permission denied")


@router.get("/{conversation_id}/summary", response_model=EmploymentDetailsResponse)
def get_summary(
    conversation_id: str,
    participant: ParticipantIdentity = Depends(get_current_participant),
) -> EmploymentDetailsResponse:
    _ensure_participant(conversation_id, participant)
    return get_employment_details(conversation_id)


@router.post("/{conversation_id}/summary/refresh", response_model=EmploymentDetailsResponse)
def refresh_summary(
    conversation_id: str,
    participant: ParticipantIdentity = Depends(get_current_participant),
) -> EmploymentDetailsResponse:
    _ensure_participant(conversation_id, participant)
    return get_employment_details(conversation_id)
