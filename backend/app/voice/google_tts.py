from app.schemas.conversations import Language
from app.voice.config import GoogleCloudConfig, load_google_cloud_config
from app.voice.interfaces import TextToSpeechProvider, TextToSpeechResult
from google.cloud import texttospeech


LANGUAGE_CODES = {
    Language.HI: "hi-IN",
    Language.MR: "mr-IN",
}


class GoogleTextToSpeechProvider(TextToSpeechProvider):
    def __init__(self, client, config: GoogleCloudConfig | None = None) -> None:
        self._client = client
        self._config = config or load_google_cloud_config()

    @classmethod
    def from_application_default_credentials(
        cls, config: GoogleCloudConfig | None = None
    ) -> "GoogleTextToSpeechProvider":
        return cls(texttospeech.TextToSpeechClient(), config=config)

    def synthesize(
        self,
        text: str,
        *,
        language: Language,
        voice: str | None = None,
    ) -> TextToSpeechResult:
        language_code = LANGUAGE_CODES[language]
        selected_voice = voice or self._default_voice(language)
        audio_encoding = texttospeech.AudioEncoding[
            self._config.tts_audio_encoding.upper()
        ]
        response = self._client.synthesize_speech(
            request=texttospeech.SynthesizeSpeechRequest(
                input=texttospeech.SynthesisInput(text=text),
                voice=texttospeech.VoiceSelectionParams(
                    language_code=language_code,
                    name=selected_voice,
                ),
                audio_config=texttospeech.AudioConfig(
                    audio_encoding=audio_encoding,
                ),
            )
        )

        content_type = {
            "MP3": "audio/mpeg",
            "OGG_OPUS": "audio/ogg",
            "LINEAR16": "audio/wav",
        }.get(self._config.tts_audio_encoding.upper(), "application/octet-stream")
        return {
            "audio_bytes": response.audio_content,
            "content_type": content_type,
            "language": language_code,
            "voice": selected_voice,
            "provider": "google-text-to-speech",
            "provider_request_id": None,
        }

    def _default_voice(self, language: Language) -> str:
        voice = {
            Language.HI: self._config.tts_hi_voice,
            Language.MR: self._config.tts_mr_voice,
        }[language]
        if not voice:
            raise RuntimeError(f"No default TTS voice configured for {language.value}")
        return voice
