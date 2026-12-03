import uuid
from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone
from typing import Any


@dataclass
class QueuedJob:
    id: str
    org_id: str
    topic: str
    payload: dict[str, Any]
    idempotency_key: str
    attempts: int = 0
    max_retries: int = 3
    status: str = "queued"  # queued | running | completed | dead_letter
    available_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))
    last_error: str | None = None


class DurableJobQueue:
    """Idempotent in-memory/Redis-compatible job queue with retry backoff & dead-letter handling."""

    def __init__(self) -> None:
        self._jobs: dict[str, QueuedJob] = {}
        self._idempotency: dict[str, str] = {}
        self.dead_letter_queue: list[QueuedJob] = []

    def enqueue(self, org_id: str, topic: str, payload: dict[str, Any], idempotency_key: str) -> QueuedJob:
        comp = f"{org_id}:{topic}:{idempotency_key}"
        if comp in self._idempotency:
            return self._jobs[self._idempotency[comp]]
        job = QueuedJob(
            id=f"qjob-{uuid.uuid4().hex[:10]}",
            org_id=org_id,
            topic=topic,
            payload=payload,
            idempotency_key=idempotency_key,
        )
        self._jobs[job.id] = job
        self._idempotency[comp] = job.id
        return job

    def claim_next(self, topic: str) -> QueuedJob | None:
        now = datetime.now(timezone.utc)
        for job in self._jobs.values():
            if job.topic == topic and job.status == "queued" and job.available_at <= now:
                job.status = "running"
                job.attempts += 1
                return job
        return None

    def ack(self, job_id: str) -> None:
        job = self._jobs.get(job_id)
        if job:
            job.status = "completed"

    def nack_with_retry(self, job_id: str, error: str) -> QueuedJob | None:
        job = self._jobs.get(job_id)
        if not job:
            return None
        job.last_error = error[:300]
        if job.attempts >= job.max_retries:
            job.status = "dead_letter"
            self.dead_letter_queue.append(job)
        else:
            job.status = "queued"
            job.available_at = datetime.now(timezone.utc) + timedelta(seconds=2**job.attempts)
        return job

    def health(self) -> dict[str, int]:
        queued = sum(1 for j in self._jobs.values() if j.status == "queued")
        running = sum(1 for j in self._jobs.values() if j.status == "running")
        return {"queued": queued, "running": running, "dead_letter": len(self.dead_letter_queue)}


workflow_dispatch_queue = DurableJobQueue()
