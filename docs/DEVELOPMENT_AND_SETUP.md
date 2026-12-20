# Development and Setup — CropDoctor: Crop Health Intelligence (A02)

**Verification Status:** `IMPLEMENTED AND VERIFIED`

## 1. Environment Variables (`.env.example`)
- `APP_ENV`
- `LOG_LEVEL`
- `SECRET_KEY`
- `ACCESS_TOKEN_EXPIRE_MINUTES`
- `DATABASE_URL`
- `SYNC_DATABASE_URL`
- `MINIO_ENDPOINT`
- `MINIO_ACCESS_KEY`
- `MINIO_SECRET_KEY`
- `MINIO_BUCKET`
- `MINIO_SECURE`
- `LOCAL_OBJECT_STORE`
- `MLFLOW_TRACKING_URI`
- `CORS_ORIGINS`
- `VITE_API_BASE_URL`
- `API_PORT`
- `WEB_PORT`

## 2. Setup Instructions (from `README.md`)
# CropDoctor — Crop Health Intelligence

CropDoctor assists growers and agronomists in documenting, screening, and reviewing visible crop-health issues using OpenCV leaf lesion segmentation, PyTorch classification, MinIO object storage, and MLflow inference tracking.

## Features
- **Leaf Image Screening**: Upload or capture photos (`PNG/JPEG/WebP`); OpenCV computes spectral HSV masks (chlorosis, brown/dark necrosis, powdery white mycelium), Laplacian sharpness quality score, and lesion contours.
- **PyTorch Inference & Calibration**: `CropHealthNet` classifies 6 crop-health categories with softmax probability breakdown and severity percentage.
- **MLflow Experiment Tracking**: Logs per-inference latency, confidence, severity, and crop metadata.
- **Expert Review Workflow**: Agronomists confirm or override ML predictions with diagnostic notes (`pending_review` -> `confirmed` / `overridden`).
- **Treatment Reference Library & Trends**: Searchable treatment library (active ingredients, organic options, PHI days) and field/crop disease trend aggregation.

## Quick Start
```bash
python3 -m venv .venv
.venv/bin/pip install -r backend/requirements-dev.txt
cd backend
DATABASE_URL="sqlite+aiosqlite:///./cropdoctor.db" ../.venv/bin/python3 -m app.db.seed
DATABASE_URL="sqlite+aiosqlite:///./cropdoctor.db" ../.venv/bin/uvicorn app.main:app --port 8102
```
In another terminal:
```bash
cd frontend && npm install && npm run dev
```
Open `http://localhost:5102` and use **Demo Agronomist** (`agronomist@cropdoctor.org` / `AgronomistDemo2026!`) or **Demo Grower** (`grower@cropdoctor.org` / `GrowerDemo2026!`).

