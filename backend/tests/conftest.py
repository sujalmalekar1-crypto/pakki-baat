import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.db.repositories.memory import clear as clear_memory  # noqa: E402
from app.services.agreements import clear as clear_agreements  # noqa: E402
from app.main import app  # noqa: E402
from app.services.messages import get_translation_provider  # noqa: E402


class FakeTextTranslationProvider:
    def translate(self, text, *, source_language, target_language):
        return {
            "translated_text": f"[fake {source_language.value}->{target_language.value}] {text}",
            "source_language": source_language.value,
            "target_language": target_language.value,
            "provider": "fake-translation",
            "model": None,
            "provider_request_id": None,
        }


@pytest.fixture(autouse=True)
def reset_memory():
    clear_memory()
    clear_agreements()
    yield
    clear_memory()
    clear_agreements()


@pytest.fixture
def client() -> TestClient:
    app.dependency_overrides[get_translation_provider] = FakeTextTranslationProvider
    yield TestClient(app)
    app.dependency_overrides.pop(get_translation_provider, None)
