from fastapi import APIRouter

from app.api.v1.conversations import router as conversations_router
from app.api.v1.messages import router as messages_router
from app.api.v1.voice import router as voice_router
from app.api.v1.agreements import router as agreements_router
from app.api.v1.details import router as details_router

router = APIRouter()
router.include_router(conversations_router)
router.include_router(messages_router)
router.include_router(voice_router)
router.include_router(agreements_router)
router.include_router(details_router)
