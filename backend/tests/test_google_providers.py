from types import SimpleNamespace
import sys
import types

import pytest
from google.cloud import speech_v2, texttospeech, translate_v3
import app.voice.google_speech as google_speech_module

from app.schemas.conversations import Language
from app.voice.config import GoogleCloudConfig, load_google_cloud_config
from app.voice.google_speech import GoogleSpeechToTextProvider
from app.voice.google_translation import GoogleTranslationProvider
from app.voice.google_tts import GoogleTextToSpeechProvider


CONFIG = GoogleCloudConfig(
    project_id="test-project",
    location="global",
    stt_model="test-stt-model",
    translation_model="test-translation-model",
    tts_hi_voice="hi-IN-test",
    tts_mr_voice="mr-IN-test",
    tts_audio_encoding="MP3",
)

DEFAULT_CONFIG = GoogleCloudConfig(project_id="test-project")


class FakeSpeechClient:
    def __init__(self):
        self.requests = []

    def recognizer_path(self, project, location, recognizer):
        return f"projects/{project}/locations/{location}/recognizers/{recognizer}"

    def recognize(self, *, request):
        self.requests.append(request)
        return SimpleNamespace(
            results=[
                SimpleNamespace(
                    alternatives=[
                        SimpleNamespace(transcript="नमस्कार", confidence=0.91)
                    ]
                )
            ]
        )


class FakeTranslationClient:
    def __init__(self):
        self.requests = []

    def common_location_path(self, project, location):
        return f"projects/{project}/locations/{location}"

    def translate_text(self, *, request):
        self.requests.append(request)
        return SimpleNamespace(
            translations=[SimpleNamespace(translated_text="नमस्कार")]
        )


class FakeTTSClient:
    def __init__(self):
        self.requests = []

    def synthesize_speech(self, *, request):
        self.requests.append(request)
        return SimpleNamespace(audio_content=b"audio-bytes")


def test_google_config_loads_from_environment(monkeypatch):
    monkeypatch.setenv("GOOGLE_CLOUD_PROJECT", "env-project")
    monkeypatch.setenv("GOOGLE_CLOUD_LOCATION", "asia-south1")
    monkeypatch.setenv("GOOGLE_TRANSLATION_LOCATION", "us-central1")
    monkeypatch.setenv("GOOGLE_STT_MODEL", "env-stt")
    monkeypatch.setenv("GOOGLE_TRANSLATION_MODEL", "env-translation")
    monkeypatch.setenv("GOOGLE_TTS_HI_VOICE", "env-hi")
    monkeypatch.setenv("GOOGLE_TTS_MR_VOICE", "env-mr")

    config = load_google_cloud_config()

    assert config.project_id == "env-project"
    assert config.location == "asia-south1"
    assert config.translation_location == "us-central1"
    assert config.stt_model == "env-stt"
    assert config.translation_model == "env-translation"
    assert config.tts_hi_voice == "env-hi"
    assert config.tts_mr_voice == "env-mr"


def test_google_config_requires_project(monkeypatch):
    monkeypatch.delenv("GOOGLE_CLOUD_PROJECT", raising=False)

    with pytest.raises(RuntimeError, match="GOOGLE_CLOUD_PROJECT"):
        load_google_cloud_config()


def test_google_config_defaults_to_asia_southeast1_and_no_translation_model(
    monkeypatch,
):
    monkeypatch.setenv("GOOGLE_CLOUD_PROJECT", "env-project")
    monkeypatch.delenv("GOOGLE_CLOUD_LOCATION", raising=False)
    monkeypatch.delenv("GOOGLE_TRANSLATION_LOCATION", raising=False)
    monkeypatch.delenv("GOOGLE_TRANSLATION_MODEL", raising=False)

    config = load_google_cloud_config()

    assert config.location == "asia-southeast1"
    assert config.translation_location == "global"
    assert config.translation_model is None


def test_translation_parent_defaults_to_global():
    client = FakeTranslationClient()
    provider = GoogleTranslationProvider(client, DEFAULT_CONFIG)

    provider.translate(
        "नमस्कार",
        source_language=Language.HI,
        target_language=Language.MR,
    )

    assert client.requests[0].parent == "projects/test-project/locations/global"


def test_translation_parent_uses_custom_location():
    client = FakeTranslationClient()
    config = GoogleCloudConfig(
        project_id="test-project",
        translation_location="us-central1",
    )
    provider = GoogleTranslationProvider(client, config)

    provider.translate(
        "नमस्कार",
        source_language=Language.HI,
        target_language=Language.MR,
    )

    assert client.requests[0].parent == (
        "projects/test-project/locations/us-central1"
    )


def test_stt_continues_using_asia_southeast1_by_default():
    client = FakeSpeechClient()
    provider = GoogleSpeechToTextProvider(client, DEFAULT_CONFIG)

    provider.transcribe(b"wav", language=Language.HI, content_type="audio/wav")

    assert client.requests[0].recognizer == (
        "projects/test-project/locations/asia-southeast1/recognizers/_"
    )


def test_speech_adc_factory_uses_regional_endpoint(monkeypatch):
    captured = {}

    class FakeClientOptions:
        def __init__(self, **kwargs):
            captured["options"] = kwargs

    class FakeSpeechClient:
        def __init__(self, **kwargs):
            captured["client"] = kwargs

    google_module = types.ModuleType("google")
    google_module.__path__ = []
    api_core_module = types.ModuleType("google.api_core")
    api_core_module.__path__ = []
    client_options_module = types.ModuleType("google.api_core.client_options")
    client_options_module.ClientOptions = FakeClientOptions
    cloud_module = types.ModuleType("google.cloud")
    cloud_module.__path__ = []
    speech_module = types.ModuleType("google.cloud.speech_v2")
    speech_module.SpeechClient = FakeSpeechClient

    monkeypatch.setattr(
        google_speech_module,
        "SpeechClient",
        FakeSpeechClient,
    )
    monkeypatch.setattr(
        "google.api_core.client_options.ClientOptions",
        FakeClientOptions,
    )

    GoogleSpeechToTextProvider.from_application_default_credentials(DEFAULT_CONFIG)

    assert captured["options"] == {
        "api_endpoint": "asia-southeast1-speech.googleapis.com"
    }
    assert captured["client"]["client_options"] is not None


def test_speech_adapter_uses_hindi_and_returns_metadata():
    client = FakeSpeechClient()
    provider = GoogleSpeechToTextProvider(client, CONFIG)

    result = provider.transcribe(b"wav", language=Language.HI, content_type="audio/wav")

    assert result["text"] == "नमस्कार"
    assert result["language"] == "hi-IN"
    assert result["provider"] == "google-speech-v2"
    assert result["model"] == "test-stt-model"
    assert result["confidence"] == 0.91
    request = client.requests[0]
    assert isinstance(request, speech_v2.RecognizeRequest)
    assert isinstance(request.config, speech_v2.RecognitionConfig)
    assert request.config.language_codes == ["hi-IN"]
    assert isinstance(
        request.config.auto_decoding_config,
        speech_v2.AutoDetectDecodingConfig,
    )


def test_translation_adapter_supports_direct_marathi_to_hindi():
    client = FakeTranslationClient()
    provider = GoogleTranslationProvider(client, CONFIG)

    result = provider.translate(
        "नमस्कार",
        source_language=Language.MR,
        target_language=Language.HI,
    )

    assert result["translated_text"] == "नमस्कार"
    assert result["source_language"] == "mr"
    assert result["target_language"] == "hi"
    assert result["model"] == "test-translation-model"
    request = client.requests[0]
    assert isinstance(request, translate_v3.TranslateTextRequest)
    assert request.source_language_code == "mr"
    assert request.target_language_code == "hi"


def test_translation_omits_model_when_not_configured():
    client = FakeTranslationClient()
    provider = GoogleTranslationProvider(client, DEFAULT_CONFIG)

    provider.translate(
        "नमस्कार",
        source_language=Language.HI,
        target_language=Language.MR,
    )

    request = client.requests[0]
    assert isinstance(request, translate_v3.TranslateTextRequest)
    assert request.model == ""


def test_speech_preserves_zero_confidence():
    client = FakeSpeechClient()
    client.recognize = lambda *, request: SimpleNamespace(
        results=[
            SimpleNamespace(
                alternatives=[SimpleNamespace(transcript="x", confidence=0.0)]
            )
        ]
    )
    provider = GoogleSpeechToTextProvider(client, CONFIG)

    result = provider.transcribe(b"wav", language=Language.HI, content_type="audio/wav")

    assert result["confidence"] == 0.0


def test_tts_adapter_returns_raw_audio_and_content_type():
    client = FakeTTSClient()
    provider = GoogleTextToSpeechProvider(client, CONFIG)

    result = provider.synthesize("नमस्कार", language=Language.MR)

    assert result["audio_bytes"] == b"audio-bytes"
    assert result["content_type"] == "audio/mpeg"
    assert result["language"] == "mr-IN"
    assert result["voice"] == "mr-IN-test"
    assert result["provider"] == "google-text-to-speech"
    request = client.requests[0]
    assert isinstance(request, texttospeech.SynthesizeSpeechRequest)
    assert isinstance(request.input, texttospeech.SynthesisInput)
    assert isinstance(request.voice, texttospeech.VoiceSelectionParams)
    assert isinstance(request.audio_config, texttospeech.AudioConfig)
    assert request.audio_config.audio_encoding == texttospeech.AudioEncoding.MP3
