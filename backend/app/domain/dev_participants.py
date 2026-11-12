"""Server-owned development fixtures for participant roles.

`dev_worker` and `dev_contractor` are local ids used to derive a speaker.
They are not credentials, and this module is not authentication.
"""

from typing import Literal

Role = Literal["worker", "contractor"]

WORKER_PARTICIPANT_ID = "dev_worker"
CONTRACTOR_PARTICIPANT_ID = "dev_contractor"

DEV_PARTICIPANT_ROLES: dict[str, Role] = {
    WORKER_PARTICIPANT_ID: "worker",
    CONTRACTOR_PARTICIPANT_ID: "contractor",
}


def participant_id_for_role(role: Role) -> str:
    for participant_id, mapped_role in DEV_PARTICIPANT_ROLES.items():
        if mapped_role == role:
            return participant_id
    raise RuntimeError(f"No development participant is assigned to {role}")
