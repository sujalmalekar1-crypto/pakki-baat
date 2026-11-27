from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.errors import register_error_handlers
from app.api.v1.router import router as api_v1_router

app = FastAPI(
    title="Pakki Baat API",
    description="Voice-first multilingual employment agreement assistant",
    version="0.1.0",
)

register_error_handlers(app)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:5500",
        "http://localhost:5500",
        "http://localhost:3000",
        "http://localhost:5173",
        "http://127.0.0.1:8000",
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=[
        "Accept",
        "Content-Type",
        "Origin",
        "X-Dev-Participant-Id",
    ],
)
app.include_router(api_v1_router, prefix="/api/v1")


@app.get("/")
def root():
    return {
        "message": "Welcome to Pakki Baat API",
        "status": "running",
    }


@app.get("/health")
def health_check():
    return {"status": "healthy"}
