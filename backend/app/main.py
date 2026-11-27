import os
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

from app.api.errors import register_error_handlers
from app.api.v1.router import router as api_v1_router

FRONTEND_DIST_DIR = Path(
    os.getenv(
        "FRONTEND_DIST_DIR",
        str(Path(__file__).resolve().parents[2] / "frontend_dist"),
    )
)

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


@app.get("/", include_in_schema=False)
def root():
    index_file = FRONTEND_DIST_DIR / "index.html"
    if index_file.is_file():
        return FileResponse(index_file)

    return {
        "message": "Welcome to Pakki Baat API",
        "status": "running",
    }


@app.get("/health")
def health_check():
    return {"status": "healthy"}


if FRONTEND_DIST_DIR.is_dir():
    @app.get("/{full_path:path}", include_in_schema=False)
    def serve_frontend(full_path: str):
        frontend_root = FRONTEND_DIST_DIR.resolve()
        requested_file = (frontend_root / full_path).resolve()
        if requested_file.is_relative_to(frontend_root) and requested_file.is_file():
            return FileResponse(requested_file)

        return FileResponse(frontend_root / "index.html")
