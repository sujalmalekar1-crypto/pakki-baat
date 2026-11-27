from typing import Protocol, TypedDict

from app.schemas.conversations import Language


class SpeechRecognitionResult(TypedDict):
    text: str
    language: str
    confidence: float | None
    provider: str
    model: str
    provider_request_id: str | None


class TranslationResult(TypedDict):
    translated_text: str
    source_language: str
    target_language: str
    provider: str
    model: str | None
    provider_request_id: str | None


class TextToSpeechResult(TypedDict):
    audio_bytes: bytes
    content_type: str
    language: str
    voice: str
    provider: str
    provider_request_id: str | None


class SpeechToTextProvider(Protocol):
    def transcribe(
        self,
        audio: bytes,
        *,
        language: Language,
        content_type: str,
    ) -> SpeechRecognitionResult:
        ...


class TranslationProvider(Protocol):
    def translate(
        self,
        text: str,
        *,
        source_language: Language,
        target_language: Language,
    ) -> TranslationResult:
        ...


class TextToSpeechProvider(Protocol):
    def synthesize(
        self,
        text: str,
        *,
        language: Language,
        voice: str | None = None,
    ) -> TextToSpeechResult:
        ...

