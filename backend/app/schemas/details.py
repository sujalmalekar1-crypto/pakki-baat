from pydantic import BaseModel, ConfigDict

from app.schemas.agreements import Term


class EmploymentDetailsResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    conversation_id: str
    status: str
    details: dict[str, Term]
    unresolved_fields: list[str]
    message_count: int
