import pytest
from httpx import AsyncClient

from app.ml.classifier import analyze_crop_image
from tests.conftest import make_test_png


def test_ml_classifier_distinguishes_healthy_and_powdery_mildew():
    healthy_res = analyze_crop_image(make_test_png((30, 150, 35)), crop_name="Tomato")
    assert healthy_res.predicted_label == "Healthy"
    assert healthy_res.confidence > 0.5

    mildew_res = analyze_crop_image(
        make_test_png((30, 120, 35), (245, 245, 245)), crop_name="Wheat"
    )
    assert mildew_res.severity_pct > 0
    assert abs(sum(mildew_res.probabilities.values()) - 1.0) < 0.02


@pytest.mark.asyncio
async def test_diagnose_review_treatments_and_trends_workflow(client: AsyncClient):
    await client.post(
        "/api/v1/auth/register",
        json={
            "email": "g1@example.com",
            "full_name": "Grower One",
            "password": "StrongPassword123",
            "role": "grower",
        },
    )
    await client.post(
        "/api/v1/auth/register",
        json={
            "email": "ag1@example.com",
            "full_name": "Agronomist One",
            "password": "StrongPassword123",
            "role": "agronomist",
        },
    )
    grower_tok = (
        await client.post(
            "/api/v1/auth/login",
            data={"username": "g1@example.com", "password": "StrongPassword123"},
        )
    ).json()["access_token"]
    agro_tok = (
        await client.post(
            "/api/v1/auth/login",
            data={"username": "ag1@example.com", "password": "StrongPassword123"},
        )
    ).json()["access_token"]

    png_bytes = make_test_png((35, 110, 40), (15, 50, 115))
    diag = await client.post(
        "/api/v1/diagnose",
        data={"crop_name": "Tomato", "field_label": "Block 1", "symptom_notes": "Brown rings"},
        files={"image": ("leaf.png", png_bytes, "image/png")},
        headers={"Authorization": f"Bearer {grower_tok}"},
    )
    assert diag.status_code == 201
    obs_id = diag.json()["id"]

    bad_file = await client.post(
        "/api/v1/diagnose",
        data={"crop_name": "Tomato", "field_label": "Block 1"},
        files={"image": ("bad.txt", b"not-an-image", "text/plain")},
        headers={"Authorization": f"Bearer {grower_tok}"},
    )
    assert bad_file.status_code == 415

    overlay = await client.get(
        f"/api/v1/observations/{obs_id}/overlay",
        headers={"Authorization": f"Bearer {grower_tok}"},
    )
    assert overlay.status_code == 200
    assert overlay.headers["content-type"] == "image/png"

    # Grower cannot perform expert review
    forbidden = await client.patch(
        f"/api/v1/observations/{obs_id}/review",
        json={"review_status": "confirmed", "expert_notes": "Verified"},
        headers={"Authorization": f"Bearer {grower_tok}"},
    )
    assert forbidden.status_code == 403

    reviewed = await client.patch(
        f"/api/v1/observations/{obs_id}/review",
        json={
            "review_status": "overridden",
            "expert_label": "Early Blight",
            "expert_notes": "Concentric Alternaria rings confirmed",
        },
        headers={"Authorization": f"Bearer {agro_tok}"},
    )
    assert reviewed.status_code == 200
    assert reviewed.json()["expert_label"] == "Early Blight"

    treatments = await client.get(
        "/api/v1/treatments?disease=Blight",
        headers={"Authorization": f"Bearer {grower_tok}"},
    )
    assert treatments.status_code == 200
    assert len(treatments.json()) == 2

    trends = await client.get("/api/v1/trends", headers={"Authorization": f"Bearer {grower_tok}"})
    assert trends.status_code == 200
    assert trends.json()["total_observations"] == 1
    assert trends.json()["disease_distribution"]["Early Blight"] == 1
