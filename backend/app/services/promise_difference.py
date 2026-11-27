import re
from collections import defaultdict
from dataclasses import dataclass

from app.db.repositories.memory import StoredMessage
from app.schemas.agreements import Evidence, FIELDS, Term


@dataclass(frozen=True)
class Candidate:
    value: object
    evidence: Evidence


def detect_terms(messages: list[StoredMessage]) -> dict[str, Term]:
    candidates: dict[str, list[Candidate]] = defaultdict(list)
    for message in messages:
        evidence = Evidence(message_id=message.message_id, speaker=message.speaker, original_text=message.original_text, language=message.language, translated_text=message.translated_text, confidence=(message.transcription_metadata or {}).get("confidence"))
        for field, value in _extract(message.original_text):
            candidates[field].append(Candidate(value, evidence))
    return {field: _classify(candidates[field], field) for field in FIELDS}


def _classify(items: list[Candidate], field: str) -> Term:
    if not items:
        return Term(status="missing")
    by_speaker: dict[str, list[Candidate]] = defaultdict(list)
    for item in items:
        by_speaker[item.evidence.speaker].append(item)
    evidence = [item.evidence for item in items]
    values = {item.value for item in items}
    if len(by_speaker) < 2:
        return Term(value=items[-1].value, applicability="applicable", status="ambiguous", evidence=evidence, explanation="Only one participant has stated this term.")
    if len(values) == 1:
        return Term(value=items[0].value, applicability="applicable", status="agreed", evidence=evidence, explanation="Both participants stated the same term.")
    speaker_values = {speaker: sorted({item.value for item in values}) for speaker, values in by_speaker.items()}
    return Term(value=speaker_values, applicability="applicable", status="conflicting", evidence=evidence, explanation=f"Participants stated different values for {field}: {speaker_values}.")


def _extract(text: str) -> list[tuple[str, object]]:
    value = text.lower()
    found: list[tuple[str, object]] = []
    money = re.search(r"(?:₹|rs\.?|rupees?|rupaye|रुपये)\s*(\d+)|\b(\d{2,6})\s*(?:₹|rs|rupees?|rupaye|रुपये)", value)
    if money:
        found.append(("daily_wage", int(next(part for part in money.groups() if part))))
        found.append(("wage_unit", "daily" if re.search(r"daily|per day|roz|roj|दररोज|रोज", value) else "unspecified"))
    hours = re.search(r"(\d+(?:\.\d+)?)\s*(?:hours?|hrs?|taas|तास)", value)
    if hours:
        found.append(("working_hours", float(hours.group(1))))
    days = re.search(r"(\d+)\s*(?:days?|divas|दिवस)", value)
    if days:
        found.append(("working_days", int(days.group(1))))
    if re.search(r"food|meal|khana|khaana|जेवण|खाना", value):
        if re.search(r"separate|separately|alag|अलग|वेगळ", value):
            found.append(("food", "provided_separately"))
        elif re.search(r"included|include|samil|शामिल|समाव", value):
            found.append(("food", "included_in_wage"))
        elif re.search(r"free|provided|milega|मिळेल|मिलेगा", value):
            found.append(("food", "provided_free"))
    if re.search(r"accommodation|housing|room|rahne|रहने|निवास", value):
        found.append(("accommodation", "provided"))
    if re.search(r"overtime|ot|अतिरिक्त", value):
        rate = re.search(r"(?:₹|rs\.?|rupees?|rupaye)\s*(\d+)", value)
        found.append(("overtime_rate", int(rate.group(1)) if rate else "mentioned"))
    if re.search(r"daily|per day|roz|roj|दररोज|रोज", value):
        found.append(("payment_frequency", "daily"))
    elif re.search(r"weekly|per week|आठवड", value):
        found.append(("payment_frequency", "weekly"))
    elif re.search(r"monthly|per month|महिना|मासिक", value):
        found.append(("payment_frequency", "monthly"))
    if re.search(r"advance|अॅडव्हान्स|अग्रिम", value):
        found.append(("advance_payment", "mentioned"))
    return found
