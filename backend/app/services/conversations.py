import uuid

from app.db.repositories.memory import StoredConversation, save_conversation
from app.domain.dev_participants import participant_id_for_role
from app.schemas.conversations import ConversationResponse, Participant


def create_conversation(
    worker: Participant,
    contractor: Participant,
) -> ConversationResponse:
    # The creator's identity does not select a role. Both participant ids
    # come from the server fixtures.
    conversation_id = f"conv_{uuid.uuid4().hex}"
    save_conversation(
        StoredConversation(
            conversation_id=conversation_id,
            status="active",
            worker=worker,
            contractor=contractor,
            worker_participant_id=participant_id_for_role("worker"),
            contractor_participant_id=participant_id_for_role("contractor"),
        )
    )
    return ConversationResponse(
        conversation_id=conversation_id,
        status="active",
        worker=worker,
        contractor=contractor,
    )
