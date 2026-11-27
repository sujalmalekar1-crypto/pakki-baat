from app.db.repositories.memory import StoredMessage, clear, save_conversation, save_message
from app.schemas.conversations import Language, Participant
from app.db.repositories.memory import StoredConversation
from app.services.details import get_employment_details


def setup_conversation():
    clear()
    save_conversation(StoredConversation(
        conversation_id="conv_1",
        status="active",
        worker=Participant(name="Worker", language=Language.HI),
        contractor=Participant(name="Contractor", language=Language.MR),
        worker_participant_id="dev_worker",
        contractor_participant_id="dev_contractor",
    ))


def add(message_id, speaker, text):
    save_message(StoredMessage(message_id, "conv_1", speaker, text, "hi", text, "now", "processed"))


def test_summary_extracts_matching_details_and_preserves_evidence():
    setup_conversation()
    add("m1", "worker", "I need 700 rupees per day and 8 hours.")
    add("m2", "contractor", "I will pay 700 rupees per day for 8 hours.")

    result = get_employment_details("conv_1")

    assert result.status == "needs_clarification"
    assert result.details["daily_wage"].status == "agreed"
    assert result.details["working_hours"].status == "agreed"
    assert {item.message_id for item in result.details["daily_wage"].evidence} == {"m1", "m2"}
    assert result.message_count == 2


def test_summary_refresh_reflects_new_conflicting_message():
    setup_conversation()
    add("m1", "worker", "I need 700 rupees per day.")
    first = get_employment_details("conv_1")
    add("m2", "contractor", "I will pay 600 rupees per day.")
    second = get_employment_details("conv_1")

    assert first.details["daily_wage"].status == "ambiguous"
    assert second.details["daily_wage"].status == "conflicting"
    assert second.message_count == 2
