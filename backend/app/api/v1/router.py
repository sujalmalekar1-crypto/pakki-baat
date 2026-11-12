from fastapi import APIRouter

from app.api.v1.conversations import router as conversations_router
from app.api.v1.messages import router as messages_router

router = APIRouter()
router.include_router(conversations_router)
router.include_router(messages_router)
