from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class UserCreate(BaseModel):
    email: EmailStr
    full_name: str = Field(min_length=2, max_length=120)
    password: str = Field(min_length=8, max_length=128)
    role: str = Field(default="grower", pattern="^(grower|agronomist|admin)$")


class UserRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    email: EmailStr
    full_name: str
    role: str
    is_active: bool
    created_at: datetime


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserRead


class TreatmentRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    disease_label: str
    pathogen_type: str
    symptoms_summary: str
    recommended_action: str
    active_ingredient: str
    organic_option: str
    pre_harvest_interval_days: int


class ObservationRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    grower_id: int
    crop_name: str
    field_label: str
    symptom_notes: str
    image_object_key: str
    overlay_object_key: str
    predicted_label: str
    confidence: float
    severity_pct: float
    quality_score: float
    class_probabilities: dict[str, float]
    mlflow_run_id: str
    review_status: str
    expert_label: str | None
    expert_notes: str
    created_at: datetime


class ExpertReviewUpdate(BaseModel):
    review_status: str = Field(pattern="^(confirmed|overridden|inconclusive)$")
    expert_label: str | None = Field(default=None, max_length=80)
    expert_notes: str = Field(default="", max_length=1000)
