from app.schemas.conversations import Language
from app.voice.config import GoogleCloudConfig, load_google_cloud_config
from app.voice.interfaces import TranslationProvider, TranslationResult
from google.cloud import translate_v3


LANGUAGE_CODES = {
    Language.HI: "hi",
    Language.MR: "mr",
}


class GoogleTranslationProvider(TranslationProvider):
    def __init__(self, client, config: GoogleCloudConfig | None = None) -> None:
        self._client = client
        self._config = config or load_google_cloud_config()

    @classmethod
    def from_application_default_credentials(
        cls, config: GoogleCloudConfig | None = None
    ) -> "GoogleTranslationProvider":
        return cls(translate_v3.TranslationServiceClient(), config=config)

    def translate(
        self,
        text: str,
        *,
        source_language: Language,
        target_language: Language,
    ) -> TranslationResult:
        parent = self._client.common_location_path(
            self._config.project_id,
            self._config.translation_location,
        )
        request_fields = {
            "parent": parent,
            "source_language_code": LANGUAGE_CODES[source_language],
            "target_language_code": LANGUAGE_CODES[target_language],
            "mime_type": "text/plain",
            "contents": [text],
        }
        if self._config.translation_model:
            request_fields["model"] = self._config.translation_model
        request = translate_v3.TranslateTextRequest(**request_fields)
        response = self._client.translate_text(request=request)

        translated_text = "".join(
            translation.translated_text
            for translation in response.translations
        )
        return {
            "translated_text": translated_text,
            "source_language": LANGUAGE_CODES[source_language],
            "target_language": LANGUAGE_CODES[target_language],
            "provider": "google-translation",
            "model": self._config.translation_model,
            "provider_request_id": None,
        }
