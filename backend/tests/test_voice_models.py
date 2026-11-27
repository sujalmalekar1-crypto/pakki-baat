from typing import cast

import pytest
from pydantic import ValidationError

from app.schemas.conversations import Language
from app.schemas.voice import (
    SynthesizeSpeechRequest,
    TTSMessageMetadata,
    TTSStatus,
    TranscriptionMetadata,
    TranslationMetadata,
    VoiceAudioMetadata,
)
from app.voice.interfaces import (
    SpeechRecognitionResult,
    SpeechToTextProvider,
    TextToSpeechProvider,
    TextToSpeechResult,
    TranslationProvider,
    TranslationResult,
)


def test_synthesize_request_accepts_supported_language_and_rejects_extra_fields():
    request = SynthesizeSpeechRequest(
        text="नमस्कार",
        language=Language.MR,
        voice="mr-IN-test",
    )

    assert request.language == Language.MR
    assert request.voice == "mr-IN-test"

    with pytest.raises(ValidationError):
        SynthesizeSpeechRequest(text="नमस्कार", language="mr", unexpected=True)


def test_synthesize_request_rejects_blank_text():
    with pytest.raises(ValidationError):
        SynthesizeSpeechRequest(text="   ", language=Language.HI)


def test_metadata_models_validate_ranges_and_languages():
    transcription = TranscriptionMetadata(
        provider="test-stt",
        model="test-model",
        language="hi-IN",
        confidence=0.8,
    )
    translation = TranslationMetadata(
        provider="test-translation",
        source_language=Language.HI,
        target_language=Language.MR,
    )
    audio = VoiceAudioMetadata(
        content_type="audio/wav",
        size_bytes=128,
        duration_seconds=2.5,
    )

    assert transcription.confidence == 0.8
    assert translation.target_language == Language.MR
    assert audio.duration_seconds == 2.5

    with pytest.raises(ValidationError):
        TranscriptionMetadata(provider="test", language="hi-IN", confidence=1.1)


def test_tts_metadata_defaults_are_explicit():
    metadata = TTSMessageMetadata(status=TTSStatus.NOT_REQUESTED)

    assert metadata.status is TTSStatus.NOT_REQUESTED
    assert metadata.error_code is None


class FakeSpeechToText:
    def transcribe(self, audio, *, language, content_type):
        return {
            "text": "नमस्कार",
            "language": "hi-IN",
            "confidence": 0.9,
            "provider": "fake-stt",
            "model": "fake-model",
            "provider_request_id": "stt-1",
        }


class FakeTranslation:
    def translate(self, text, *, source_language, target_language):
        return {
            "translated_text": "नमस्कार",
            "source_language": source_language.value,
            "target_language": target_language.value,
            "provider": "fake-translation",
            "model": "fake-model",
            "provider_request_id": "translation-1",
        }


class FakeTextToSpeech:
    def synthesize(self, text, *, language, voice=None):
        return {
            "audio_bytes": b"audio",
            "content_type": "audio/mpeg",
            "language": language.value,
            "voice": voice or "default",
            "provider": "fake-tts",
            "provider_request_id": "tts-1",
        }


def test_fake_providers_match_protocol_interfaces():
    stt: SpeechToTextProvider = FakeSpeechToText()
    translation: TranslationProvider = FakeTranslation()
    tts: TextToSpeechProvider = FakeTextToSpeech()

    stt_result = stt.transcribe(b"audio", language=Language.HI, content_type="audio/wav")
    translation_result = translation.translate(
        "नमस्कार",
        source_language=Language.HI,
        target_language=Language.MR,
    )
    tts_result = tts.synthesize("नमस्कार", language=Language.MR)

    assert cast(SpeechRecognitionResult, stt_result)["provider"] == "fake-stt"
    assert cast(TranslationResult, translation_result)["target_language"] == "mr"
    assert cast(TextToSpeechResult, tts_result)["content_type"] == "audio/mpeg"

