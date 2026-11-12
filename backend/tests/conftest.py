import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.db.repositories.memory import clear as clear_memory  # noqa: E402
from app.main import app  # noqa: E402


@pytest.fixture(autouse=True)
def reset_memory():
    clear_memory()
    yield
    clear_memory()


@pytest.fixture
def client() -> TestClient:
    return TestClient(app)
