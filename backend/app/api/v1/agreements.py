from fastapi import APIRouter, Depends

from app.api.deps import ParticipantIdentity, get_current_participant
from app.schemas.agreements import ConfirmationRequest, ExtractAgreementRequest
from app.services.agreements import confirm, extract, get

router = APIRouter(prefix="/agreements", tags=["agreements"])


@router.post("/extract", status_code=201)
def extract_agreement(body: ExtractAgreementRequest):
    return extract(body.conversation_id)


@router.post("/{agreement_id}/confirm")
def confirm_agreement(
    agreement_id: str,
    body: ConfirmationRequest,
    participant: ParticipantIdentity = Depends(get_current_participant),
):
    return confirm(agreement_id, participant, body)


@router.get("/{agreement_id}")
def get_agreement(agreement_id: str):
    return get(agreement_id).agreement
