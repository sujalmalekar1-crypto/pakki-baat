from enum import Enum

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.schemas.conversations import Language


class TTSStatus(str, Enum):
    NOT_REQUESTED = "not_requested"
    SUCCEEDED = "succeeded"
    FAILED = "failed"


class TranscriptionMetadata(BaseModel):
    model_config = ConfigDict(extra="forbid")

    provider: str
    model: str | None = None
    language: str
    confidence: float | None = Field(default=None, ge=0, le=1)
    provider_request_id: str | None = None


class TranslationMetadata(BaseModel):
    model_config = ConfigDict(extra="forbid")

    provider: str
    model: str | None = None
    source_language: Language
    target_language: Language
    provider_request_id: str | None = None


class TTSMessageMetadata(BaseModel):
    model_config = ConfigDict(extra="forbid")

    status: TTSStatus
    error_code: str | None = None


class SynthesizeSpeechRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    text: str = Field(min_length=1)
    language: Language
    voice: str | None = None

    @field_validator("text")
    @classmethod
    def reject_whitespace_only(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("Text must contain non-whitespace text")
        return value


class VoiceAudioMetadata(BaseModel):
    model_config = ConfigDict(extra="forbid")

    content_type: str
    size_bytes: int = Field(ge=1)
    duration_seconds: float | None = Field(default=None, gt=0)


class VoiceMessageResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    message_id: str
    conversation_id: str
    speaker: str
    original_text: str
    language: Language
    translated_text: str
    timestamp: str
    status: str
    input_type: str
    transcription: TranscriptionMetadata
    translation: TranslationMetadata
    tts: TTSMessageMetadata

