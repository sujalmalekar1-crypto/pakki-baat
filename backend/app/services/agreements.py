import uuid
from dataclasses import dataclass, field

from app.api.deps import ParticipantIdentity
from app.api.errors import APIError
from app.db.repositories.memory import get_conversation, list_messages
from app.schemas.agreements import Agreement, ConfirmationRequest
from app.services.promise_difference import detect_terms


@dataclass
class StoredAgreement:
    agreement: Agreement
    clarifications: list[dict] = field(default_factory=list)
    proposals: dict[str, dict] = field(default_factory=dict)


_agreements: dict[str, StoredAgreement] = {}


def extract(conversation_id: str) -> Agreement:
    existing = next((x.agreement for x in _agreements.values() if x.agreement.conversation_id == conversation_id), None)
    if existing:
        return existing
    if get_conversation(conversation_id) is None:
        raise APIError(404, "CONVERSATION_NOT_FOUND", "Conversation not found")
    terms = detect_terms(list_messages(conversation_id))
    unresolved = [name for name, term in terms.items() if term.status != "agreed"]
    status = "ready_for_confirmation" if not unresolved else "needs_clarification"
    agreement = Agreement(agreement_id=f"agr_{uuid.uuid4().hex}", conversation_id=conversation_id, version=1, status=status, terms=terms, unresolved_fields=unresolved)
    _agreements[agreement.agreement_id] = StoredAgreement(agreement)
    return agreement


def get(agreement_id: str) -> StoredAgreement:
    stored = _agreements.get(agreement_id)
    if not stored:
        raise APIError(404, "AGREEMENT_NOT_FOUND", "Agreement not found")
    return stored


def participant_role(stored: StoredAgreement, participant: ParticipantIdentity) -> str:
    conversation = get_conversation(stored.agreement.conversation_id)
    if participant.participant_id == conversation.worker_participant_id:
        return "worker"
    if participant.participant_id == conversation.contractor_participant_id:
        return "contractor"
    raise APIError(403, "PERMISSION_DENIED", "Permission denied")


def confirm(agreement_id: str, participant: ParticipantIdentity, request: ConfirmationRequest) -> Agreement:
    stored = get(agreement_id)
    role = participant_role(stored, participant)
    if request.version != stored.agreement.version:
        raise APIError(409, "VERSION_CONFLICT", "Confirmation uses an outdated agreement version")
    if stored.agreement.status == "rejected":
        raise APIError(409, "AGREEMENT_REJECTED", "Agreement is rejected")
    if request.decision == "reject":
        stored.agreement.status = "rejected"
        return stored.agreement
    if stored.agreement.unresolved_fields:
        raise APIError(409, "AGREEMENT_NOT_READY", "Agreement has unresolved fields")
    stored.agreement.confirmations[role] = "confirmed"
    stored.agreement.status = "confirmed" if all(v == "confirmed" for v in stored.agreement.confirmations.values()) else "partially_confirmed"
    return stored.agreement


def clear() -> None:
    _agreements.clear()
