import os
from dataclasses import dataclass


@dataclass(frozen=True)
class GoogleCloudConfig:
    project_id: str
    location: str = "asia-southeast1"
    translation_location: str = "global"
    stt_model: str = "chirp_2"
    translation_model: str | None = None
    tts_hi_voice: str = ""
    tts_mr_voice: str = ""
    tts_audio_encoding: str = "MP3"


def load_google_cloud_config() -> GoogleCloudConfig:
    project_id = os.getenv("GOOGLE_CLOUD_PROJECT", "").strip()
    if not project_id:
        raise RuntimeError("GOOGLE_CLOUD_PROJECT is required")

    return GoogleCloudConfig(
        project_id=project_id,
        location=(
            os.getenv("GOOGLE_CLOUD_LOCATION", "asia-southeast1").strip()
            or "asia-southeast1"
        ),
        translation_location=(
            os.getenv("GOOGLE_TRANSLATION_LOCATION", "global").strip() or "global"
        ),
        stt_model=os.getenv("GOOGLE_STT_MODEL", "chirp_2").strip() or "chirp_2",
        translation_model=(os.getenv("GOOGLE_TRANSLATION_MODEL", "").strip() or None),
        tts_hi_voice=os.getenv("GOOGLE_TTS_HI_VOICE", "").strip(),
        tts_mr_voice=os.getenv("GOOGLE_TTS_MR_VOICE", "").strip(),
        tts_audio_encoding=(
            os.getenv("GOOGLE_TTS_AUDIO_ENCODING", "MP3").strip() or "MP3"
        ),
    )
