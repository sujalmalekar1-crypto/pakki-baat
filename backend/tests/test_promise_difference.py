from app.db.repositories.memory import StoredMessage
from app.services.promise_difference import detect_terms


def message(message_id, speaker, text):
    return StoredMessage(message_id, "conv_1", speaker, text, "hi", text, "now", "processed")


def test_matching_statements_are_agreed():
    terms = detect_terms([message("m1", "worker", "I need 700 rupees per day and 8 hours."), message("m2", "contractor", "I will pay 700 rupees per day for 8 hours.")])
    assert terms["daily_wage"].status == "agreed"
    assert terms["working_hours"].status == "agreed"


def test_different_wages_are_conflicting_with_both_evidence():
    term = detect_terms([message("m1", "worker", "I need 700 rupees per day."), message("m2", "contractor", "I will pay 600 rupees per day.")])["daily_wage"]
    assert term.status == "conflicting"
    assert {item.message_id for item in term.evidence} == {"m1", "m2"}
    assert "different values" in term.explanation


def test_food_included_vs_separate_is_conflicting():
    terms = detect_terms([message("m1", "worker", "Food will be separate."), message("m2", "contractor", "Food is included in the wage.")])
    assert terms["food"].status == "conflicting"


def test_missing_and_one_sided_terms_are_unresolved():
    terms = detect_terms([message("m1", "worker", "I need 700 rupees.")])
    assert terms["daily_wage"].status == "ambiguous"
    assert terms["food"].status == "missing"


def test_multiple_conflicts_are_reported_independently():
    terms = detect_terms([message("m1", "worker", "I need 700 rupees per day and 8 hours."), message("m2", "contractor", "I will pay 600 rupees per day for 10 hours.")])
    assert terms["daily_wage"].status == "conflicting"
    assert terms["working_hours"].status == "conflicting"


def test_same_amount_with_different_wage_periods_is_conflicting_not_payment_frequency():
    terms = detect_terms([
        message("m1", "worker", "I need 700 rupees per day."),
        message("m2", "contractor", "I will pay 700 rupees per week."),
    ])

    assert terms["daily_wage"].status == "conflicting"
    assert terms["wage_unit"].status == "conflicting"
    assert terms["payment_frequency"].status == "missing"


def test_devanagari_wage_digits_are_normalized():
    terms = detect_terms([
        message("m1", "worker", "मुझे ७०० रुपये प्रतिदिन मिलेंगे."),
        message("m2", "contractor", "मैं ७०० रुपये प्रतिदिन दूँगा."),
    ])

    assert terms["daily_wage"].status == "agreed"
    assert terms["daily_wage"].value == 700
    assert terms["wage_unit"].status == "agreed"

def test_same_speaker_contradiction_is_explained_and_keeps_evidence():
    term = detect_terms([
        message("m1", "worker", "I need 700 rupees per day."),
        message("m2", "worker", "I need 800 rupees per day."),
    ])["daily_wage"]

    assert term.status == "ambiguous"
    assert "different values" in term.explanation
    assert {item.message_id for item in term.evidence} == {"m1", "m2"}


def test_job_duration_is_extracted_when_explicit():
    term = detect_terms([
        message("m1", "worker", "Job duration is 6 months."),
        message("m2", "contractor", "Employment period is 6 months."),
    ])["job_duration"]

    assert term.status == "agreed"
    assert term.value == "6 months"


def test_hindi_job_duration_is_extracted_from_devanagari_digits():
    term = detect_terms([
        message("m1", "worker", "काम की अवधि ६ महीने है."),
        message("m2", "contractor", "काम की अवधि ६ महीने है."),
    ])["job_duration"]

    assert term.status == "agreed"
    assert term.value == "6 months"