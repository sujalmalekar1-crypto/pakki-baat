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
        evidence = Evidence(
            message_id=message.message_id,
            speaker=message.speaker,
            original_text=message.original_text,
            language=message.language,
            translated_text=message.translated_text,
            confidence=(message.transcription_metadata or {}).get("confidence"),
        )
        for field, value in _extract(message.original_text):
            candidates[field].append(Candidate(value, evidence))

    terms = {field: _classify(candidates[field], field) for field in FIELDS}
    _apply_wage_period_consistency(terms, candidates["daily_wage"], candidates["wage_unit"])
    return terms


def _classify(items: list[Candidate], field: str) -> Term:
    if not items:
        return Term(status="missing")
    by_speaker: dict[str, list[Candidate]] = defaultdict(list)
    for item in items:
        by_speaker[item.evidence.speaker].append(item)
    evidence = [item.evidence for item in items]
    values = {item.value for item in items}
    speaker_values = {speaker: sorted({item.value for item in speaker_items}) for speaker, speaker_items in by_speaker.items()}
    inconsistent_speakers = {speaker: values for speaker, values in speaker_values.items() if len(values) > 1}

    if len(by_speaker) < 2:
        if inconsistent_speakers:
            speaker, stated_values = next(iter(inconsistent_speakers.items()))
            explanation = f"{speaker.capitalize()} stated different values for {field}: {stated_values}. Clarify this term before treating it as agreed."
        else:
            explanation = "Only one participant has stated this term."
        return Term(value=items[-1].value, applicability="applicable", status="ambiguous", evidence=evidence, explanation=explanation)

    if len(values) == 1:
        return Term(value=items[0].value, applicability="applicable", status="agreed", evidence=evidence, explanation="Both participants stated the same term.")

    explanation = f"Participants stated different values for {field}: {speaker_values}."
    if inconsistent_speakers:
        explanation += f" {inconsistent_speakers} also contain different statements from the same participant."
    return Term(value=speaker_values, applicability="applicable", status="conflicting", evidence=evidence, explanation=explanation)

def _apply_wage_period_consistency(
    terms: dict[str, Term],
    wages: list[Candidate],
    periods: list[Candidate],
) -> None:
    """Do not mark equal numeric wages agreed when their stated periods differ."""
    if not wages:
        return

    wage_by_speaker: dict[str, set[int]] = defaultdict(set)
    period_by_message: dict[str, str] = {}
    for item in wages:
        wage_by_speaker[item.evidence.speaker].add(int(item.value))
    for item in periods:
        period_by_message[item.evidence.message_id] = str(item.value)

    # A known period belongs to the wage extracted from that same message.
    paired_by_speaker: dict[str, set[tuple[int, str]]] = defaultdict(set)
    for item in wages:
        period = period_by_message.get(item.evidence.message_id)
        if period and period != "unspecified":
            paired_by_speaker[item.evidence.speaker].add((int(item.value), period))

    if len(wage_by_speaker) < 2:
        return

    wage_term = terms["daily_wage"]
    period_term = terms["wage_unit"]
    if wage_term.status == "conflicting":
        return

    speakers = list(wage_by_speaker)
    if any(not paired_by_speaker.get(speaker) for speaker in speakers):
        # Equal amounts with an unstated period are only partially understood.
        if len({frozenset(values) for values in wage_by_speaker.values()}) == 1 and wage_term.status == "agreed":
            terms["daily_wage"] = wage_term.model_copy(
                update={
                    "status": "ambiguous",
                    "explanation": "The amount matches, but at least one participant did not state whether it is per day, week, or month.",
                }
            )
        return

    left = paired_by_speaker[speakers[0]]
    right = paired_by_speaker[speakers[1]]
    if left == right and all(len(paired_by_speaker[speaker]) == 1 for speaker in speakers):
        return

    details = {speaker: sorted(paired_by_speaker[speaker]) for speaker in speakers}
    evidence = list({item.evidence.message_id: item.evidence for item in wages}.values())
    explanation = f"The wage amount or pay period differs between participants: {details}."
    terms["daily_wage"] = wage_term.model_copy(
        update={"status": "conflicting", "value": {speaker: sorted(values) for speaker, values in wage_by_speaker.items()}, "evidence": evidence, "explanation": explanation}
    )
    if period_term.status != "conflicting":
        period_evidence = list({item.evidence.message_id: item.evidence for item in periods}.values())
        terms["wage_unit"] = period_term.model_copy(
            update={"status": "conflicting", "value": details, "evidence": period_evidence or evidence, "explanation": explanation}
        )


def _extract(text: str) -> list[tuple[str, object]]:
    value = _normalize_digits(text).lower()
    found: list[tuple[str, object]] = []

    money = re.search(
        r"(?:₹|rs\.?|rupees?|rupaye|रुपये|रुपया)\s*([\d,]+)|\b([\d,]+)\s*(?:₹|rs\.?|rupees?|rupaye|रुपये|रुपया)",
        value,
    )
    if money:
        amount = int(next(part for part in money.groups() if part).replace(",", ""))
        found.append(("daily_wage", amount))
        wage_period = _wage_period(value)
        if wage_period != "unspecified":
            found.append(("wage_unit", wage_period))

    hours = re.search(r"(\d+(?:\.\d+)?)\s*(?:hours?|hrs?|taas|तास)", value)
    if hours:
        found.append(("working_hours", float(hours.group(1))))
    days = re.search(r"(\d+)\s*(?:days?|divas|दिवस)", value)
    if days:
        found.append(("working_days", int(days.group(1))))

    job_duration = _extract_job_duration(value)
    if job_duration:
        found.append(("job_duration", job_duration))

    if re.search(r"food|meal|khana|khaana|जेवण|खाना", value):
        if re.search(r"separate|separately|alag|अलग|वेगळ", value):
            found.append(("food", "provided_separately"))
        elif re.search(r"included|include|samil|शामिल|समाव", value):
            found.append(("food", "included_in_wage"))
        elif re.search(r"free|provided|milega|मिळेल|मिलेगा", value):
            found.append(("food", "provided_free"))
    if re.search(r"accommodation|housing|room|rahne|रहने|निवास", value):
        found.append(("accommodation", "provided"))
    if re.search(r"overtime|\bot\b|अतिरिक्त", value):
        rate = re.search(r"(?:₹|rs\.?|rupees?|rupaye|रुपये|रुपया)\s*(\d+)", value)
        found.append(("overtime_rate", int(rate.group(1)) if rate else "mentioned"))

    payment_frequency = _payment_frequency(value)
    if payment_frequency:
        found.append(("payment_frequency", payment_frequency))
    if re.search(r"advance|अॅडव्हान्स|अग्रिम", value):
        found.append(("advance_payment", "mentioned"))
    return found


def _extract_job_duration(text: str) -> str | None:
    """Extract a duration only when the same sentence identifies a job or work period."""
    unit = r"(?:weeks?|months?|years?|yrs?|हफ्ते?|सप्ताह|आठवडे?|महिने?|महीने?|महीनों?|माह|वर्ष|साल|hafte?|hafta|aathavde?|mahine?|saal|varsh)"
    duration = re.search(rf"(\d+)\s*({unit})", text)
    if not duration:
        return None

    preceding_clause = re.split(r"[.!?;।]", text[:duration.start()])[-1]
    job_context = r"\b(?:job|employment|contract|work|working)\b|काम|नौकरी|नोकरी|रोजगार|kaam|naukri"
    if not re.search(job_context, preceding_clause):
        return None

    amount = int(duration.group(1))
    raw_unit = duration.group(2)
    if re.search(r"week|haft|सप्ताह|आठवड", raw_unit):
        normalized_unit = "weeks"
    elif re.search(r"month|mah|महिन|महीन|माह", raw_unit):
        normalized_unit = "months"
    else:
        normalized_unit = "years"
    return f"{amount} {normalized_unit}"

def _normalize_digits(text: str) -> str:
    return text.translate(str.maketrans("०१२३४५६७८९", "0123456789"))


def _wage_period(text: str) -> str:
    if re.search(r"per\s+hour|hourly|प्रति\s*तास|तासाला|दर\s*तास", text):
        return "hourly"
    if re.search(r"per\s+day|a\s+day|daily| रोज|रोजाना|हर\s*दिन|प्रतिदिन|दररोज|दिवसाला|rozana|roj|roz", text):
        return "daily"
    if re.search(r"per\s+week|a\s+week|weekly|हर\s*हफ्ते?|प्रति\s*सप्ताह|साप्ताहिक|आठवड्याला|दर\s*आठवड्याला|आठवड्यातून|hafte?|hafta|aathavdyala", text):
        return "weekly"
    if re.search(r"per\s+month|a\s+month|monthly|हर\s*महीने?|प्रति\s*माह|मासिक|महिन्याला|दरमहा|mahinyala|mahina|masik", text):
        return "monthly"
    return "unspecified"


def _payment_frequency(text: str) -> str | None:
    """Extract payout timing only when the wording explicitly describes payment."""
    payment_context = r"(?:pay(?:ment)?|paid|salary|wages?|pagar|paise|भुगतान|वेतन|पगार|पैसे)"
    patterns = (
        ("daily", r"(?:paid|pay(?:ment)?\s+(?:is|will\s+be)?|salary|wages?)\s+(?:every\s+day|daily)|(?:हर\s*दिन|रोज|दररोज)\s*(?:पैसे|वेतन|पगार)|(?:पैसे|वेतन|पगार)\s*(?:रोज|दररोज|दैनिक)"),
        ("weekly", r"(?:paid|pay(?:ment)?\s+(?:is|will\s+be)?|salary|wages?)\s+(?:every\s+week|weekly)|(?:हर\s*हफ्ते|साप्ताहिक|दर\s*आठवड्याला)\s*(?:पैसे|वेतन|पगार)|(?:पैसे|वेतन|पगार)\s*(?:हर\s*हफ्ते|साप्ताहिक|दर\s*आठवड्याला)"),
        ("monthly", r"(?:paid|pay(?:ment)?\s+(?:is|will\s+be)?|salary|wages?)\s+(?:every\s+month|monthly)|(?:हर\s*महीने|मासिक|महिन्याला|दरमहा)\s*(?:पैसे|वेतन|पगार)|(?:पैसे|वेतन|पगार)\s*(?:हर\s*महीने|मासिक|महिन्याला|दरमहा)"),
    )
    if not re.search(payment_context, text):
        return None
    for frequency, pattern in patterns:
        if re.search(pattern, text):
            return frequency
    return None
