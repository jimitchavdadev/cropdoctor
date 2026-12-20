import asyncio

import cv2
import numpy as np
from sqlalchemy import select

from app.core.database import AsyncSessionLocal, Base, engine
from app.core.security import hash_password
from app.db.treatment_data import TREATMENT_SEED
from app.ml.classifier import analyze_crop_image
from app.models.domain import CropObservation, TreatmentGuide, User
from app.services.storage_service import ObjectStorageService


def _make_synthetic_leaf_png(
    bg_bgr: tuple[int, int, int], spot_bgr: tuple[int, int, int] | None
) -> bytes:
    img = np.full((256, 256, 3), bg_bgr, dtype=np.uint8)
    if spot_bgr is not None:
        for cx, cy in [(70, 80), (140, 120), (185, 170), (95, 190)]:
            cv2.circle(img, (cx, cy), 18, spot_bgr, -1)
    ok, buf = cv2.imencode(".png", img)
    return buf.tobytes() if ok else b""


async def seed_database() -> None:
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    storage = ObjectStorageService()
    async with AsyncSessionLocal() as db:
        for row in TREATMENT_SEED:
            if not await db.scalar(
                select(TreatmentGuide).where(TreatmentGuide.disease_label == row[0])
            ):
                db.add(
                    TreatmentGuide(
                        disease_label=row[0],
                        pathogen_type=row[1],
                        symptoms_summary=row[2],
                        recommended_action=row[3],
                        active_ingredient=row[4],
                        organic_option=row[5],
                        pre_harvest_interval_days=row[6],
                    )
                )

        if await db.scalar(select(User).where(User.email == "grower@cropdoctor.org")):
            await db.commit()
            return

        grower = User(
            email="grower@cropdoctor.org",
            full_name="Maya Lin",
            password_hash=hash_password("GrowerDemo2026!"),
            role="grower",
        )
        agronomist = User(
            email="agronomist@cropdoctor.org",
            full_name="Dr. Samir Patel",
            password_hash=hash_password("AgronomistDemo2026!"),
            role="agronomist",
        )
        db.add_all([grower, agronomist])
        await db.flush()

        samples = [
            (
                "Tomato",
                "Greenhouse Row 4",
                "Lower leaves showing concentric brown spots",
                (35, 120, 40),
                (20, 55, 110),
            ),
            (
                "Wheat",
                "North Block A",
                "White powdery patches on flag leaves",
                (40, 125, 45),
                (235, 240, 240),
            ),
            ("Potato", "West Terrace", "Uniform healthy dark-green canopy", (30, 145, 35), None),
        ]
        for idx, (crop, field, notes, bg, spot) in enumerate(samples, start=1):
            raw = _make_synthetic_leaf_png(bg, spot)
            res = analyze_crop_image(raw, crop_name=crop)
            raw_key = storage.put_bytes(f"seed/raw_{idx}.png", raw)
            ov_key = storage.put_bytes(f"seed/overlay_{idx}.png", res.overlay_png)
            db.add(
                CropObservation(
                    grower_id=grower.id,
                    crop_name=crop,
                    field_label=field,
                    symptom_notes=notes,
                    image_object_key=raw_key,
                    overlay_object_key=ov_key,
                    predicted_label=res.predicted_label,
                    confidence=res.confidence,
                    severity_pct=res.severity_pct,
                    quality_score=res.quality_score,
                    class_probabilities=res.probabilities,
                    mlflow_run_id=res.mlflow_run_id,
                    review_status="confirmed" if idx == 3 else "pending_review",
                    expert_label=res.predicted_label if idx == 3 else None,
                )
            )
        await db.commit()


if __name__ == "__main__":
    asyncio.run(seed_database())
