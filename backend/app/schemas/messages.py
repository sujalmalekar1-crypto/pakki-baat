from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.schemas.conversations import Language


class CreateMessageRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    original_text: str = Field(min_length=1)
    language: Language
    input_type: Literal["text"]

    @field_validator("original_text")
    @classmethod
    def reject_whitespace_only(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("Original text must contain non-whitespace text")
        return value


class MessageResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    message_id: str
    conversation_id: str
    speaker: Literal["worker", "contractor"]
    original_text: str
    language: Language
    translated_text: str
    timestamp: str
    status: Literal["processed"]
