from app.api.errors import APIError
from app.db.repositories.memory import get_conversation, list_messages
from app.schemas.details import EmploymentDetailsResponse
from app.services.promise_difference import detect_terms


def get_employment_details(conversation_id: str) -> EmploymentDetailsResponse:
    if get_conversation(conversation_id) is None:
        raise APIError(404, "CONVERSATION_NOT_FOUND", "Conversation not found")
    messages = list_messages(conversation_id)
    details = detect_terms(messages)
    unresolved = [name for name, term in details.items() if term.status != "agreed"]
    return EmploymentDetailsResponse(
        conversation_id=conversation_id,
        status="ready" if not unresolved else "needs_clarification",
        details=details,
        unresolved_fields=unresolved,
        message_count=len(messages),
    )
