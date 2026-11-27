from fastapi import APIRouter, Depends, File, Form, UploadFile
from fastapi.responses import Response

from app.api.deps import ParticipantIdentity, get_current_participant
from app.schemas.conversations import Language
from app.schemas.voice import SynthesizeSpeechRequest, VoiceMessageResponse
from app.services.voice import add_voice_message
from app.voice.google_speech import GoogleSpeechToTextProvider
from app.voice.google_translation import GoogleTranslationProvider
from app.voice.google_tts import GoogleTextToSpeechProvider

router = APIRouter(tags=["voice"])


@router.post("/voice/synthesize")
def synthesize_speech(body: SynthesizeSpeechRequest):
    result = GoogleTextToSpeechProvider.from_application_default_credentials().synthesize(
        body.text, language=body.language, voice=body.voice
    )
    return Response(content=result["audio_bytes"], media_type=result["content_type"])


@router.post(
    "/conversations/{conversation_id}/voice-messages",
    status_code=201,
    response_model=VoiceMessageResponse,
)
def create_voice_message(
    conversation_id: str,
    audio: UploadFile = File(...),
    language: Language = Form(...),
    participant: ParticipantIdentity = Depends(get_current_participant),
):
    content = audio.file.read()
    return add_voice_message(
        conversation_id, participant, audio=content,
        content_type=audio.content_type or "",
        language=language,
        stt=GoogleSpeechToTextProvider.from_application_default_credentials(),
        translator=GoogleTranslationProvider.from_application_default_credentials(),
    )
