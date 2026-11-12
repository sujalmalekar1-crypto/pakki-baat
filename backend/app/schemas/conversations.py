from enum import Enum
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class Language(str, Enum):
    HI = "hi"
    MR = "mr"


class Participant(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=1)
    language: Language


class CreateConversationRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    worker: Participant
    contractor: Participant


class ConversationResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    conversation_id: str
    status: Literal["active"]
    worker: Participant
    contractor: Participant
