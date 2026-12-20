from datetime import UTC, datetime

from sqlalchemy import JSON, Boolean, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    full_name: Mapped[str] = mapped_column(String(120), nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(32), default="grower", nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(UTC), nullable=False
    )

    observations: Mapped[list["CropObservation"]] = relationship(
        "CropObservation", back_populates="grower", foreign_keys="CropObservation.grower_id"
    )


class TreatmentGuide(Base):
    __tablename__ = "treatments"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    disease_label: Mapped[str] = mapped_column(String(80), unique=True, index=True, nullable=False)
    pathogen_type: Mapped[str] = mapped_column(String(40), nullable=False)
    symptoms_summary: Mapped[str] = mapped_column(Text, nullable=False)
    recommended_action: Mapped[str] = mapped_column(Text, nullable=False)
    active_ingredient: Mapped[str] = mapped_column(String(120), nullable=False)
    organic_option: Mapped[str] = mapped_column(String(160), nullable=False)
    pre_harvest_interval_days: Mapped[int] = mapped_column(Integer, default=7, nullable=False)


class CropObservation(Base):
    __tablename__ = "crop_observations"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    grower_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False, index=True)
    crop_name: Mapped[str] = mapped_column(String(80), nullable=False)
    field_label: Mapped[str] = mapped_column(String(100), nullable=False)
    symptom_notes: Mapped[str] = mapped_column(Text, default="", nullable=False)
    image_object_key: Mapped[str] = mapped_column(String(255), nullable=False)
    overlay_object_key: Mapped[str] = mapped_column(String(255), nullable=False)
    predicted_label: Mapped[str] = mapped_column(String(80), nullable=False, index=True)
    confidence: Mapped[float] = mapped_column(Float, nullable=False)
    severity_pct: Mapped[float] = mapped_column(Float, nullable=False)
    quality_score: Mapped[float] = mapped_column(Float, nullable=False)
    class_probabilities: Mapped[dict[str, float]] = mapped_column(JSON, nullable=False)
    mlflow_run_id: Mapped[str] = mapped_column(String(64), default="", nullable=False)
    review_status: Mapped[str] = mapped_column(String(32), default="pending_review", nullable=False)
    expert_label: Mapped[str | None] = mapped_column(String(80), nullable=True)
    expert_notes: Mapped[str] = mapped_column(Text, default="", nullable=False)
    reviewed_by_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(UTC), nullable=False
    )

    grower: Mapped["User"] = relationship(
        "User", back_populates="observations", foreign_keys=[grower_id]
    )
