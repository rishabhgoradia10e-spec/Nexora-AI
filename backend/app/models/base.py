import uuid
from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column
from backend.app.database.base import Base, TimestampMixin


class UUIDPrimaryKeyMixin:
    """Reusable mixin providing UUID primary keys."""

    id: Mapped[str] = mapped_column(
        String(36),
        primary_key=True,
        default=lambda: str(uuid.uuid4()),
        index=True,
    )


__all__ = ["Base", "TimestampMixin", "UUIDPrimaryKeyMixin"]
