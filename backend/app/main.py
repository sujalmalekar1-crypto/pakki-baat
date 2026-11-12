from fastapi import FastAPI

from app.api.errors import register_error_handlers
from app.api.v1.router import router as api_v1_router

app = FastAPI(
    title="Pakki Baat API",
    description="Voice-first multilingual employment agreement assistant",
    version="0.1.0",
)

register_error_handlers(app)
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