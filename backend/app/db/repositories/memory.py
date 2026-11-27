"""In-memory conversation and message storage for local development.

Data is lost when the server restarts. This is not production persistence.
"""

from dataclasses import dataclass

from app.schemas.conversations import Participant


@dataclass
class StoredConversation:
    conversation_id: str
    status: str
    worker: Participant
    contractor: Participant
    worker_participant_id: str
    contractor_participant_id: str


@dataclass
class StoredMessage:
    message_id: str
    conversation_id: str
    speaker: str
    original_text: str
    language: str
    translated_text: str
    timestamp: str
    status: str
    input_type: str = "text"
    transcription_metadata: dict | None = None
    translation_metadata: dict | None = None


_conversations: dict[str, StoredConversation] = {}
_messages: dict[str, list[StoredMessage]] = {}


def save_conversation(conversation: StoredConversation) -> None:
    _conversations[conversation.conversation_id] = conversation
    _messages.setdefault(conversation.conversation_id, [])


def get_conversation(conversation_id: str) -> StoredConversation | None:
    return _conversations.get(conversation_id)


def save_message(message: StoredMessage) -> None:
    _messages.setdefault(message.conversation_id, []).append(message)


def list_messages(conversation_id: str) -> list[StoredMessage]:
    return list(_messages.get(conversation_id, []))


def list_conversations() -> list[StoredConversation]:
    return list(_conversations.values())


def clear() -> None:
    _conversations.clear()
    _messages.clear()
