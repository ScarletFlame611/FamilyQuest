from enum import StrEnum


class JobStatus(StrEnum):
    QUEUED = "queued"
    RUNNING = "running"
    DONE = "done"
    FAILED = "failed"


class JobKind(StrEnum):
    FAMILY_EXPORT = "family_export"
    PASSWORD_RESET = "password_reset"
