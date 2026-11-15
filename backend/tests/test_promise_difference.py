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
