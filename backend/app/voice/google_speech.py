from app.schemas.conversations import Language
from app.voice.config import GoogleCloudConfig, load_google_cloud_config
from app.voice.interfaces import SpeechRecognitionResult, SpeechToTextProvider
from google.cloud.speech_v2 import SpeechClient, types


LANGUAGE_CODES = {
    Language.HI: "hi-IN",
    Language.MR: "mr-IN",
}


class GoogleSpeechToTextProvider(SpeechToTextProvider):
    def __init__(self, client, config: GoogleCloudConfig | None = None) -> None:
        self._client = client
        self._config = config or load_google_cloud_config()

    @classmethod
    def from_application_default_credentials(
        cls, config: GoogleCloudConfig | None = None
    ) -> "GoogleSpeechToTextProvider":
        from google.api_core.client_options import ClientOptions
        resolved_config = config or load_google_cloud_config()
        client_options = ClientOptions(
            api_endpoint=f"{resolved_config.location}-speech.googleapis.com"
        )
        return cls(SpeechClient(client_options=client_options), config=resolved_config)

    def transcribe(
        self,
        audio: bytes,
        *,
        language: Language,
        content_type: str,
    ) -> SpeechRecognitionResult:
        request = types.RecognizeRequest(
            recognizer=self._client.recognizer_path(
                self._config.project_id,
                self._config.location,
                "_",
            ),
            config=types.RecognitionConfig(
                auto_decoding_config=types.AutoDetectDecodingConfig(),
                language_codes=[LANGUAGE_CODES[language]],
                model=self._config.stt_model,
            ),
            content=audio,
        )
        response = self._client.recognize(request=request)

        transcripts = []
        confidence = None
        for result in response.results:
            if not result.alternatives:
                continue
            alternative = result.alternatives[0]
            transcripts.append(alternative.transcript)
            if alternative.confidence is not None:
                confidence = alternative.confidence

        return {
            "text": " ".join(transcripts).strip(),
            "language": LANGUAGE_CODES[language],
            "confidence": confidence,
            "provider": "google-speech-v2",
            "model": self._config.stt_model,
            "provider_request_id": None,
        }
