import asyncio
import uuid

from fastapi import (
    APIRouter,
    Depends,
    File,
    Form,
    HTTPException,
    Query,
    Response,
    UploadFile,
    status,
)
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.dependencies import get_current_user, require_roles
from app.core.database import get_db
from app.ml.classifier import DISEASE_CLASSES, analyze_crop_image
from app.models.domain import CropObservation, TreatmentGuide, User
from app.schemas.domain import ExpertReviewUpdate, ObservationRead, TreatmentRead
from app.services.storage_service import ObjectStorageService

router = APIRouter(tags=["diagnostics", "treatments", "trends"])
storage = ObjectStorageService()
ALLOWED_TYPES = {"image/png": "png", "image/jpeg": "jpg", "image/webp": "webp"}


@router.post("/diagnose", response_model=ObservationRead, status_code=status.HTTP_201_CREATED)
async def diagnose_image(
    crop_name: str = Form(..., min_length=1, max_length=80),
    field_label: str = Form(..., min_length=1, max_length=100),
    symptom_notes: str = Form(default="", max_length=1000),
    image: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> CropObservation:
    ext = ALLOWED_TYPES.get(image.content_type or "")
    if not ext:
        raise HTTPException(
            status_code=415, detail="Unsupported image format; use PNG, JPEG, or WebP"
        )

    raw = await image.read()
    if not raw or len(raw) > 10 * 1024 * 1024:
        raise HTTPException(status_code=422, detail="Image must be non-empty and <= 10 MB")

    try:
        result = await asyncio.to_thread(analyze_crop_image, raw, crop_name)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    uid = uuid.uuid4().hex
    raw_key = await asyncio.to_thread(
        storage.put_bytes, f"raw/{uid}.{ext}", raw, image.content_type or "image/png"
    )
    overlay_key = await asyncio.to_thread(
        storage.put_bytes, f"overlay/{uid}.png", result.overlay_png, "image/png"
    )

    obs = CropObservation(
        grower_id=current_user.id,
        crop_name=crop_name.strip(),
        field_label=field_label.strip(),
        symptom_notes=symptom_notes.strip(),
        image_object_key=raw_key,
        overlay_object_key=overlay_key,
        predicted_label=result.predicted_label,
        confidence=result.confidence,
        severity_pct=result.severity_pct,
        quality_score=result.quality_score,
        class_probabilities=result.probabilities,
        mlflow_run_id=result.mlflow_run_id,
    )
    db.add(obs)
    await db.commit()
    await db.refresh(obs)
    return obs


@router.get("/observations", response_model=list[ObservationRead])
async def list_observations(
    crop_name: str | None = Query(default=None),
    review_status: str | None = Query(default=None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[CropObservation]:
    stmt = select(CropObservation).order_by(
        CropObservation.created_at.desc(), CropObservation.id.desc()
    )
    if current_user.role == "grower":
        stmt = stmt.where(CropObservation.grower_id == current_user.id)
    if crop_name:
        stmt = stmt.where(CropObservation.crop_name == crop_name)
    if review_status:
        stmt = stmt.where(CropObservation.review_status == review_status)
    return list((await db.scalars(stmt)).all())


@router.get("/observations/{obs_id}/overlay")
async def get_overlay_image(
    obs_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Response:
    obs = await db.get(CropObservation, obs_id)
    if not obs:
        raise HTTPException(status_code=404, detail="Observation not found")
    if current_user.role == "grower" and obs.grower_id != current_user.id:
        raise HTTPException(
            status_code=403, detail="Insufficient permissions to view this observation"
        )
    data = await asyncio.to_thread(storage.get_bytes, obs.overlay_object_key)
    if not data:
        raise HTTPException(status_code=404, detail="Overlay image not found")
    return Response(content=data, media_type="image/png")


@router.patch("/observations/{obs_id}/review", response_model=ObservationRead)
async def expert_review(
    obs_id: int,
    payload: ExpertReviewUpdate,
    db: AsyncSession = Depends(get_db),
    agronomist: User = Depends(require_roles("agronomist", "admin")),
) -> CropObservation:
    obs = await db.get(CropObservation, obs_id)
    if not obs:
        raise HTTPException(status_code=404, detail="Observation not found")
    if payload.review_status == "overridden" and not payload.expert_label:
        raise HTTPException(status_code=422, detail="expert_label is required when overriding")
    if payload.expert_label and payload.expert_label not in DISEASE_CLASSES:
        raise HTTPException(
            status_code=422, detail="expert_label must be a recognized disease class"
        )

    obs.review_status = payload.review_status
    obs.expert_label = payload.expert_label or obs.predicted_label
    obs.expert_notes = payload.expert_notes
    obs.reviewed_by_id = agronomist.id
    await db.commit()
    await db.refresh(obs)
    return obs


@router.get("/treatments", response_model=list[TreatmentRead])
async def list_treatments(
    disease: str | None = Query(default=None),
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
) -> list[TreatmentGuide]:
    stmt = select(TreatmentGuide).order_by(TreatmentGuide.disease_label)
    if disease:
        stmt = stmt.where(TreatmentGuide.disease_label.ilike(f"%{disease}%"))
    return list((await db.scalars(stmt)).all())


@router.get("/trends")
async def disease_trends(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    stmt = select(CropObservation).order_by(CropObservation.created_at)
    if current_user.role == "grower":
        stmt = stmt.where(CropObservation.grower_id == current_user.id)
    rows = (await db.scalars(stmt)).all()
    by_label: dict[str, int] = {}
    by_crop: dict[str, dict[str, float | int]] = {}
    for row in rows:
        label = (
            row.expert_label
            if row.review_status == "overridden" and row.expert_label
            else row.predicted_label
        )
        by_label[label] = by_label.get(label, 0) + 1
        bucket = by_crop.setdefault(row.crop_name, {"count": 0, "avg_severity_pct": 0.0})
        prev_cnt = int(bucket["count"])
        bucket["avg_severity_pct"] = round(
            ((float(bucket["avg_severity_pct"]) * prev_cnt) + row.severity_pct) / (prev_cnt + 1), 2
        )
        bucket["count"] = prev_cnt + 1

    return {
        "total_observations": len(rows),
        "pending_expert_review": sum(1 for r in rows if r.review_status == "pending_review"),
        "disease_distribution": by_label,
        "crop_summary": by_crop,
    }
