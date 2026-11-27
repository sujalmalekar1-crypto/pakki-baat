import re

from app.api.deps import DEV_PARTICIPANT_HEADER
from app.db.repositories.memory import list_messages
from app.main import app
from app.domain.dev_participants import (
    CONTRACTOR_PARTICIPANT_ID,
    WORKER_PARTICIPANT_ID,
)

VALID_CONVERSATION = {
    "worker": {"name": "Ramesh", "language": "hi"},
    "contractor": {"name": "Amit", "language": "mr"},
}

WORKER_HEADERS = {DEV_PARTICIPANT_HEADER: WORKER_PARTICIPANT_ID}
CONTRACTOR_HEADERS = {DEV_PARTICIPANT_HEADER: CONTRACTOR_PARTICIPANT_ID}

MESSAGE = {
    "original_text": "Mujhe 700 rupaye roz chahiye",
    "language": "hi",
    "input_type": "text",
}

TIMESTAMP_PATTERN = re.compile(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$")


def create_conversation(client) -> str:
    response = client.post(
        "/api/v1/conversations",
        json=VALID_CONVERSATION,
        headers={DEV_PARTICIPANT_HEADER: "participant_dev_1"},
    )
    assert response.status_code == 201
    return response.json()["conversation_id"]


def test_worker_can_send_a_message(client):
    conversation_id = create_conversation(client)

    response = client.post(
        f"/api/v1/conversations/{conversation_id}/messages",
        json=MESSAGE,
        headers=WORKER_HEADERS,
    )

    assert response.status_code == 201
    body = response.json()
    assert set(body) == {
        "message_id",
        "conversation_id",
        "speaker",
        "original_text",
        "language",
        "translated_text",
        "timestamp",
        "status",
    }
    assert body["message_id"].startswith("msg_")
    assert len(body["message_id"]) > len("msg_")
    assert body["conversation_id"] == conversation_id
    assert body["speaker"] == "worker"
    assert body["language"] == "hi"
    assert body["status"] == "processed"
    assert TIMESTAMP_PATTERN.match(body["timestamp"])


def test_contractor_can_send_a_message(client):
    conversation_id = create_conversation(client)
    payload = {
        "original_text": "Kaam dus taasaancha aahe",
        "language": "mr",
        "input_type": "text",
    }

    response = client.post(
        f"/api/v1/conversations/{conversation_id}/messages",
        json=payload,
        headers=CONTRACTOR_HEADERS,
    )

    assert response.status_code == 201
    body = response.json()
    assert body["speaker"] == "contractor"
    assert body["language"] == "mr"
    assert body["original_text"] == payload["original_text"]
    assert body["conversation_id"] == conversation_id


def test_speaker_is_derived_from_the_participant_mapping(client):
    conversation_id = create_conversation(client)
    worker_response = client.post(
        f"/api/v1/conversations/{conversation_id}/messages",
        json=MESSAGE,
        headers=WORKER_HEADERS,
    )
    contractor_response = client.post(
        f"/api/v1/conversations/{conversation_id}/messages",
        json=MESSAGE,
        headers=CONTRACTOR_HEADERS,
    )

    assert worker_response.json()["speaker"] == "worker"
    assert contractor_response.json()["speaker"] == "contractor"
    assert worker_response.json()["message_id"] != contractor_response.json()["message_id"]


def test_client_cannot_choose_the_speaker(client):
    conversation_id = create_conversation(client)
    payload = {**MESSAGE, "speaker": "contractor"}

    response = client.post(
        f"/api/v1/conversations/{conversation_id}/messages",
        json=payload,
        headers=WORKER_HEADERS,
    )

    assert response.status_code == 422
    assert response.json()["error"]["code"] == "VALIDATION_ERROR"


def test_original_text_is_preserved_exactly(client):
    conversation_id = create_conversation(client)
    original_text = "  Mujhe 700 rupaye roz chahiye  "
    payload = {**MESSAGE, "original_text": original_text}

    response = client.post(
        f"/api/v1/conversations/{conversation_id}/messages",
        json=payload,
        headers=WORKER_HEADERS,
    )

    assert response.status_code == 201
    assert response.json()["original_text"] == original_text


def test_hindi_message_is_translated_to_contractor_language(client):
    conversation_id = create_conversation(client)

    response = client.post(
        f"/api/v1/conversations/{conversation_id}/messages",
        json=MESSAGE,
        headers=WORKER_HEADERS,
    )

    assert response.status_code == 201
    body = response.json()
    assert body["translated_text"] == "[fake hi->mr] Mujhe 700 rupaye roz chahiye"
    assert body["original_text"] == MESSAGE["original_text"]


def test_marathi_message_is_translated_to_worker_language(client):
    conversation_id = create_conversation(client)
    payload = {**MESSAGE, "original_text": "मला रोज ७०० रुपये पाहिजे", "language": "mr"}

    response = client.post(
        f"/api/v1/conversations/{conversation_id}/messages",
        json=payload,
        headers=CONTRACTOR_HEADERS,
    )

    assert response.status_code == 201
    assert response.json()["translated_text"] == f"[fake mr->hi] {payload['original_text']}"


def test_translation_failure_does_not_store_message(client):
    conversation_id = create_conversation(client)

    class FailingTranslationProvider:
        def translate(self, *args, **kwargs):
            raise RuntimeError("provider unavailable")

    from app.services.messages import get_translation_provider

    app.dependency_overrides[get_translation_provider] = FailingTranslationProvider
    response = client.post(
        f"/api/v1/conversations/{conversation_id}/messages",
        json=MESSAGE,
        headers=WORKER_HEADERS,
    )

    assert response.status_code == 502
    assert response.json()["error"]["code"] == "TRANSLATION_PROVIDER_FAILED"
    assert list_messages(conversation_id) == []


def test_missing_identity_returns_401(client):
    conversation_id = create_conversation(client)

    response = client.post(
        f"/api/v1/conversations/{conversation_id}/messages",
        json=MESSAGE,
    )

    assert response.status_code == 401
    error = response.json()["error"]
    assert error["code"] == "AUTHENTICATION_REQUIRED"
    assert error["message"] == "Authentication required"
    assert error["details"] == {}


def test_non_participant_returns_403(client):
    conversation_id = create_conversation(client)

    response = client.post(
        f"/api/v1/conversations/{conversation_id}/messages",
        json=MESSAGE,
        headers={DEV_PARTICIPANT_HEADER: "participant_dev_1"},
    )

    assert response.status_code == 403
    error = response.json()["error"]
    assert error["code"] == "PERMISSION_DENIED"
    assert error["message"] == "Permission denied"
    assert error["details"] == {}
    assert list_messages(conversation_id) == []


def test_missing_conversation_returns_404(client):
    response = client.post(
        "/api/v1/conversations/conv_missing/messages",
        json=MESSAGE,
        headers=WORKER_HEADERS,
    )

    assert response.status_code == 404
    error = response.json()["error"]
    assert error["code"] == "CONVERSATION_NOT_FOUND"
    assert error["message"] == "Conversation not found"
    assert error["details"] == {}


def test_unsupported_language_returns_422(client):
    conversation_id = create_conversation(client)
    payload = {**MESSAGE, "language": "en"}

    response = client.post(
        f"/api/v1/conversations/{conversation_id}/messages",
        json=payload,
        headers=WORKER_HEADERS,
    )

    assert response.status_code == 422
    assert response.json()["error"]["code"] == "VALIDATION_ERROR"


def test_unsupported_input_type_returns_422(client):
    conversation_id = create_conversation(client)
    payload = {**MESSAGE, "input_type": "audio"}

    response = client.post(
        f"/api/v1/conversations/{conversation_id}/messages",
        json=payload,
        headers=WORKER_HEADERS,
    )

    assert response.status_code == 422
    assert response.json()["error"]["code"] == "VALIDATION_ERROR"


def test_empty_text_is_rejected(client):
    conversation_id = create_conversation(client)
    payload = {**MESSAGE, "original_text": ""}

    response = client.post(
        f"/api/v1/conversations/{conversation_id}/messages",
        json=payload,
        headers=WORKER_HEADERS,
    )

    assert response.status_code == 422
    assert response.json()["error"]["code"] == "VALIDATION_ERROR"
    assert list_messages(conversation_id) == []


def test_whitespace_only_text_is_rejected(client):
    conversation_id = create_conversation(client)
    payload = {**MESSAGE, "original_text": "   "}

    response = client.post(
        f"/api/v1/conversations/{conversation_id}/messages",
        json=payload,
        headers=WORKER_HEADERS,
    )

    assert response.status_code == 422
    assert response.json()["error"]["code"] == "VALIDATION_ERROR"
    assert list_messages(conversation_id) == []


def test_messages_are_stored_against_the_correct_conversation(client):
    first_id = create_conversation(client)
    second_id = create_conversation(client)
    first_text = "Mujhe 700 rupaye roz chahiye"
    second_text = "Khana alag se milega"

    first_response = client.post(
        f"/api/v1/conversations/{first_id}/messages",
        json={**MESSAGE, "original_text": first_text},
        headers=WORKER_HEADERS,
    )
    second_response = client.post(
        f"/api/v1/conversations/{second_id}/messages",
        json={**MESSAGE, "original_text": second_text, "language": "mr"},
        headers=CONTRACTOR_HEADERS,
    )

    assert first_response.status_code == 201
    assert second_response.status_code == 201

    first_messages = list_messages(first_id)
    second_messages = list_messages(second_id)
    assert [message.original_text for message in first_messages] == [first_text]
    assert [message.conversation_id for message in first_messages] == [first_id]
    assert [message.speaker for message in first_messages] == ["worker"]
    assert [message.original_text for message in second_messages] == [second_text]
    assert [message.conversation_id for message in second_messages] == [second_id]
    assert [message.speaker for message in second_messages] == ["contractor"]
