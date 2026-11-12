import pytest

from app.api.deps import DEV_PARTICIPANT_HEADER

VALID_CONVERSATION = {
    "worker": {"name": "Ramesh", "language": "hi"},
    "contractor": {"name": "Amit", "language": "mr"},
}

DEV_HEADERS = {DEV_PARTICIPANT_HEADER: "participant_dev_1"}


def test_create_conversation_returns_contract_response(client):
    response = client.post(
        "/api/v1/conversations",
        json=VALID_CONVERSATION,
        headers=DEV_HEADERS,
    )

    assert response.status_code == 201
    body = response.json()
    assert set(body) == {"conversation_id", "status", "worker", "contractor"}
    assert body["conversation_id"].startswith("conv_")
    assert len(body["conversation_id"]) > len("conv_")
    assert body["status"] == "active"
    assert body["worker"] == VALID_CONVERSATION["worker"]
    assert body["contractor"] == VALID_CONVERSATION["contractor"]
    assert "role" not in body
    assert "participant_id" not in body


def test_create_conversation_ids_are_unique(client):
    first = client.post(
        "/api/v1/conversations",
        json=VALID_CONVERSATION,
        headers=DEV_HEADERS,
    )
    second = client.post(
        "/api/v1/conversations",
        json=VALID_CONVERSATION,
        headers=DEV_HEADERS,
    )

    assert first.status_code == 201
    assert second.status_code == 201
    assert first.json()["conversation_id"] != second.json()["conversation_id"]


@pytest.mark.parametrize("language_field", ["worker", "contractor"])
def test_invalid_language_is_rejected(client, language_field):
    payload = {
        "worker": {"name": "Ramesh", "language": "hi"},
        "contractor": {"name": "Amit", "language": "mr"},
    }
    payload[language_field]["language"] = "en"

    response = client.post(
        "/api/v1/conversations",
        json=payload,
        headers=DEV_HEADERS,
    )

    assert response.status_code == 422
    error = response.json()["error"]
    assert error["code"] == "VALIDATION_ERROR"
    assert error["message"] == "Invalid request data"
    assert isinstance(error["details"], dict)


@pytest.mark.parametrize(
    "payload",
    [
        {},
        {"worker": {"name": "Ramesh", "language": "hi"}},
        {"contractor": {"name": "Amit", "language": "mr"}},
        {
            "worker": {"language": "hi"},
            "contractor": {"name": "Amit", "language": "mr"},
        },
        {
            "worker": {"name": "Ramesh"},
            "contractor": {"name": "Amit", "language": "mr"},
        },
        {
            "worker": {"name": "", "language": "hi"},
            "contractor": {"name": "Amit", "language": "mr"},
        },
    ],
)
def test_missing_fields_are_rejected(client, payload):
    response = client.post(
        "/api/v1/conversations",
        json=payload,
        headers=DEV_HEADERS,
    )

    assert response.status_code == 422
    error = response.json()["error"]
    assert set(error) == {"code", "message", "details"}
    assert error["code"] == "VALIDATION_ERROR"


def test_missing_dev_identity_returns_401(client):
    response = client.post("/api/v1/conversations", json=VALID_CONVERSATION)

    assert response.status_code == 401
    error = response.json()["error"]
    assert error["code"] == "AUTHENTICATION_REQUIRED"
    assert error["message"] == "Authentication required"
    assert error["details"] == {}
    assert "conversation_id" not in response.json()


def test_blank_dev_identity_returns_401(client):
    response = client.post(
        "/api/v1/conversations",
        json=VALID_CONVERSATION,
        headers={DEV_PARTICIPANT_HEADER: "   "},
    )

    assert response.status_code == 401
    assert response.json()["error"]["code"] == "AUTHENTICATION_REQUIRED"


def test_role_in_request_body_is_rejected(client):
    payload = {
        "role": "worker",
        "worker": {"name": "Ramesh", "language": "hi", "role": "contractor"},
        "contractor": {"name": "Amit", "language": "mr"},
    }

    response = client.post(
        "/api/v1/conversations",
        json=payload,
        headers=DEV_HEADERS,
    )

    assert response.status_code == 422
    assert response.json()["error"]["code"] == "VALIDATION_ERROR"


def test_dev_role_header_does_not_change_the_response(client):
    response = client.post(
        "/api/v1/conversations",
        json=VALID_CONVERSATION,
        headers={**DEV_HEADERS, "X-Dev-Role": "contractor"},
    )

    assert response.status_code == 201
    body = response.json()
    assert body["worker"] == VALID_CONVERSATION["worker"]
    assert body["contractor"] == VALID_CONVERSATION["contractor"]
    assert "role" not in body


def test_root_and_health_remain_available(client):
    root = client.get("/")
    health = client.get("/health")

    assert root.status_code == 200
    assert root.json() == {
        "message": "Welcome to Pakki Baat API",
        "status": "running",
    }
    assert health.status_code == 200
    assert health.json() == {"status": "healthy"}
