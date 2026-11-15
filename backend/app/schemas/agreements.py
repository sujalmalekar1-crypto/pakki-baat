from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.conversations import Language


FIELDS = ("daily_wage", "wage_unit", "working_hours", "working_days", "food", "accommodation", "overtime_rate", "payment_frequency", "advance_payment", "job_duration")
FieldStatus = Literal["agreed", "missing", "ambiguous", "conflicting"]
Applicability = Literal["applicable", "not_applicable", "undetermined"]


class Evidence(BaseModel):
    model_config = ConfigDict(extra="forbid")
    message_id: str
    speaker: Literal["worker", "contractor"]
    original_text: str
    language: Language
    translated_text: str
    confidence: float | None = Field(default=None, ge=0, le=1)


class Term(BaseModel):
    model_config = ConfigDict(extra="forbid")
    value: Any = None
    other_details: str | None = None
    applicability: Applicability = "undetermined"
    status: FieldStatus = "missing"
    explanation: str | None = None
    evidence: list[Evidence] = Field(default_factory=list)


class Agreement(BaseModel):
    model_config = ConfigDict(extra="forbid")
    agreement_id: str
    conversation_id: str
    version: int
    status: str
    terms: dict[str, Term]
    unresolved_fields: list[str]
    confirmations: dict[str, str] = Field(default_factory=lambda: {"worker": "pending", "contractor": "pending"})


class ExtractAgreementRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    conversation_id: str


class ClarificationRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    field: str
    original_text: str = Field(min_length=1)
    language: Language


class ClarificationResponseRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    original_text: str = Field(min_length=1)
    language: Language


class ProposalRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    proposed_value: Any
    explanation: str
    other_details: str | None = None
    supersedes_proposal_id: str | None = None


class DecisionRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    proposal_id: str
    decision: Literal["accept", "reject"]


class ConfirmationRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    version: int
    decision: Literal["confirm", "reject"] = "confirm"
