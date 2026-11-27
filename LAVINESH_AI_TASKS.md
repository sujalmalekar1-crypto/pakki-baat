# Lavinesh — AI Intelligence Tasks

## Current baseline

Employment extraction is currently deterministic and regex-based in `backend/app/services/promise_difference.py`. It examines `StoredMessage.original_text`, creates `Evidence`, and classifies fields as `agreed`, `missing`, `ambiguous` or `conflicting`. `backend/app/services/details.py` exposes this through the summary endpoint.

## Owned files

- `backend/app/services/promise_difference.py`
- `backend/app/services/details.py` when changes are extraction-specific
- `backend/app/schemas/agreements.py` — primary owner of P0 `Evidence`, `Term` and field-status definitions
- `backend/app/schemas/details.py` — primary owner of the P0 employment-summary schema
- `backend/tests/test_promise_difference.py`
- `backend/tests/test_employment_details.py`

Do not edit conversation, message, repository, API-route, provider, requirements or frontend files. Other developers coordinate changes through PRs.

## Current implementation and gaps

Supported fields are `daily_wage`, `wage_unit`, `working_hours`, `working_days`, `food`, `accommodation`, `overtime_rate`, `payment_frequency`, `advance_payment` and `job_duration`. Current extraction is English/Hindi/Marathi keyword matching, but it does not fully normalize units or support all required Hindi/Marathi forms.

Important current risks:

- Wage extraction defaults the unit to `daily` only when a daily phrase is found; otherwise it records `unspecified` rather than reliably distinguishing weekly/monthly units.
- Numeric equality is not sufficient for agreement: the field and unit must be compared together.
- Same-speaker contradictions are collected but the current classifier can treat the final same-speaker value as part of a broader conflict without a dedicated explanation.
- Unsupported phrases generally become missing, which must be distinguished from a confidently absent term.
- `job_duration` is declared in `FIELDS` but is not currently extracted.
- Agreement evidence preserves original text and translation, but voice metadata is not used beyond transcription confidence.

## Required intelligence behavior

1. Never infer a value that is not supported by evidence.
2. Preserve every source message ID, speaker, original text, language, translation and confidence.
3. Normalize equivalent values before comparison, including wage units and numeric forms.
4. Classify worker/contractor disagreement as `conflicting`, not `agreed`.
5. Treat unresolved ambiguity, missing required terms and same-speaker contradictions as blocking conditions.
6. Return a clear explanation and all relevant evidence for each unresolved term.

## Acceptance tests

- ₹700/day versus ₹700/week is conflicting.
- Food provided separately versus food included in wages is conflicting.
- 8 hours daily versus 8 hours weekly is conflicting.
- Equivalent Hindi and Marathi statements normalize to the same value.
- One participant missing a term is ambiguous or missing, never agreed.
- Multiple simultaneous conflicts are all returned.
- New messages refresh the extracted result without losing previous evidence.

## P1 boundary

Agreement versioning, independent confirmation, confirmation invalidation, clarification, proposal/decision workflows and PDF generation are deferred.
