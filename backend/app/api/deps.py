"""Replaceable development identity seam.

The API contract requires the backend to identify the caller and forbids
trusting a role sent by the client. It does not define tokens, headers, or a
participant store, so this is not authentication.

Local routes call get_current_participant. The stub reads an opaque id from
the X-Dev-Participant-Id header, assigns no role, and checks no credential.
A missing or blank value returns 401. Replace this function when real
authentication is specified.
"""

from typing import Annotated

from fastapi import Header

from app.api.errors import APIError

DEV_PARTICIPANT_HEADER = "X-Dev-Participant-Id"


class ParticipantIdentity:
    def __init__(self, participant_id: str) -> None:
        self.participant_id = participant_id


def get_current_participant(
    participant_id: Annotated[
        str | None,
        Header(alias=DEV_PARTICIPANT_HEADER),
    ] = None,
) -> ParticipantIdentity:
    if participant_id is None or not participant_id.strip():
        raise APIError(
            status_code=401,
            code="AUTHENTICATION_REQUIRED",
            message="Authentication required",
        )
    return ParticipantIdentity(participant_id=participant_id.strip())
