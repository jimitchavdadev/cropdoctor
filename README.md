# CropDoctor — Leaf Pathology Diagnostics & Agronomist Review

CropDoctor is a full-stack crop health diagnostic platform built with **FastAPI**, **SQLAlchemy 2.0 (async) + PostgreSQL**, **OpenCV + PyTorch**, **MLflow**, **MinIO (with local fallback)**, and **React 19 + TypeScript**. Growers upload leaf photos for lesion contour segmentation and disease screening (`Healthy`, `Early Blight`, `Late Blight`, `Powdery Mildew`, `Bacterial Leaf Spot`, `Nutrient Chlorosis`), while agronomists review, confirm, or override diagnoses and prescribe treatments.

## Table of Contents

- [Problem Statement](#problem-statement)
- [Key Capabilities](#key-capabilities)
- [Application Screenshots](#application-screenshots)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Database & API Overview](#database--api-overview)
- [Authentication & Security](#authentication--security)
- [Project Structure](#project-structure)
- [Local Setup, Running & Testing](#local-setup-running--testing)
- [Verified Test Results](#verified-test-results)
- [Known Limitations & Roadmap](#known-limitations--roadmap)
- [Documentation Index](#documentation-index)
- [Contributing](#contributing)

## Problem Statement

Field growers need fast, structured triage for leaf diseases with visual lesion feedback, expert agronomist sign-off, and pre-harvest interval (PHI) treatment guidance—without exposing one grower's field observations to unauthorized users.

## Key Capabilities

- **OpenCV Lesion Segmentation & Contour Overlay:** Resizes leaf uploads, extracts HSV color masks, Canny edge density, Laplacian image quality, and lesion contours, returning an annotated PNG overlay rendered via authenticated Blob URLs (`fetchOverlayBlobUrl`).
- **PyTorch `CropHealthNet` Screening:** Deterministic 6-class neural classifier (`8 -> 24 -> 6`) offloaded to a worker thread (`asyncio.to_thread`) with MLflow inference logging.
- **Expert Review & Treatment Library:** Agronomists/admins review observations (`confirmed`, `overridden`, `inconclusive`), filter treatment guides with PHI days, and monitor per-crop/disease trends.
- **Role-Based Access & Grower Isolation:** Argon2 + JWT auth restricts public registration to `grower` and isolates observations, overlays, and trends per grower.

## Application Screenshots

Captured from the live PostgreSQL 16 + Alembic + FastAPI + React 19 stack during Chromium E2E execution (`frontend/e2e-verify.mjs`):

| Desktop Diagnosis & Lesion Overlay | Mobile Responsive Layout (`375x812`) |
|---|---|
| ![CropDoctor Desktop Dashboard](./docs/assets/screenshots/dashboard.png) | ![CropDoctor Mobile Dashboard](./docs/assets/screenshots/mobile-dashboard.png) |

| Screenshot | What It Demonstrates | Verification Scenario |
|---|---|---|
| [`dashboard.png`](./docs/assets/screenshots/dashboard.png) | Signed in as `agronomist@cropdoctor.org`, uploaded leaf PNG, rendered OpenCV overlay, confirmed review, persisted in PostgreSQL across reload | `frontend/e2e-verify.mjs` |
| [`mobile-dashboard.png`](./docs/assets/screenshots/mobile-dashboard.png) | Mobile single-column layout with zero horizontal overflow | `frontend/e2e-verify.mjs` |

## Technology Stack

- **Backend:** Python 3.14, FastAPI, Uvicorn, SQLAlchemy 2.0 (asyncpg / psycopg2), Alembic, Pydantic v2, PyJWT, pwdlib (Argon2)
- **Vision & ML:** OpenCV (`opencv-python-headless`), PyTorch CPU, NumPy, MLflow Skinny
- **Storage:** MinIO S3 client (in `production` with local disk fallback `./minio_data` in `development`/`test`)
- **Frontend:** React 19, TypeScript 5.7, Vite 6, Vitest 3.2

## System Architecture

```mermaid
flowchart LR
  UI["React 19 SPA (frontend/src/)"] -->|Bearer JWT + REST/Multipart| API["FastAPI API (backend/app/)"]
  API -->|asyncio.to_thread| ML["OpenCV + PyTorch CropHealthNet (classifier.py)"]
  API --> DB["PostgreSQL 16 (SQLAlchemy + Alembic)"]
  API --> OBJ["MinIO / Local Object Store (storage_service.py)"]
  ML --> MLF["MLflow Tracking"]
```

## Database & API Overview

- **Tables (`0001_initial_schema.py`):** `users`, `treatments`, `crop_observations` (with indexes on `grower_id` and `predicted_label`).
- **Endpoints (`/api/v1`):**
  - `GET /health`
  - `POST /auth/register`, `POST /auth/login`, `GET /auth/me`
  - `POST /diagnose`, `GET /observations`, `GET /observations/{obs_id}/overlay`, `PATCH /observations/{obs_id}/review`
  - `GET /treatments`, `GET /trends`

## Authentication & Security

- Argon2 password hashing (`pwdlib`) and HS256 JWTs; `user.is_active` checked on login and token validation.
- Public `/auth/register` enforces `role="grower"` (preventing self-assignment to `agronomist`/`admin`); `require_roles("agronomist", "admin")` guards `/review`.
- Grower-level IDOR checks scope `/observations`, `/observations/{obs_id}/overlay`, and `/trends` to `grower_id == current_user.id`.
- Production `Settings` validator rejects the default dev `SECRET_KEY` when `APP_ENV=production`.

## Project Structure

```text
cropdoctor/
├── backend/
│   ├── alembic/              # 0001_initial_schema.py + alembic.ini
│   ├── app/
│   │   ├── api/              # dependencies.py & v1/endpoints/{auth,diagnostics}.py
│   │   ├── core/             # config.py, database.py, security.py
│   │   ├── db/               # seed.py & treatment_data.py
│   │   ├── ml/classifier.py  # OpenCV segmentation + CropHealthNet
│   │   ├── models/ & schemas/
│   │   └── services/storage_service.py
│   └── tests/                # conftest.py & test_diagnostics.py
├── frontend/
│   ├── src/                  # App.tsx, components/, lib/api.ts, types/
│   └── e2e-verify.mjs
├── docs/                     # Audit reports & screenshots
└── scripts/check_line_limit.sh
```

## Local Setup, Running & Testing

### Environment Variables (`.env.example`)
- `DATABASE_URL` / `SYNC_DATABASE_URL` — PostgreSQL async/sync URLs
- `SECRET_KEY` — >= 32 chars (must be changed in `production`)
- `CORS_ORIGINS` — Allowed frontend origins (default `http://localhost:5102,http://127.0.0.1:5102`)
- `LOCAL_OBJECT_STORE`, `MLFLOW_TRACKING_URI`, `VITE_API_BASE_URL`

### Run & Test

```bash
# 1. Backend setup, migrations & seed
python3 -m venv .venv && .venv/bin/pip install -r backend/requirements-dev.txt
cd backend && ../.venv/bin/alembic upgrade head && ../.venv/bin/python3 -m app.db.seed
../.venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8102

# 2. Frontend
cd frontend && npm ci && npm test && npm run build && npm run dev
```

## Verified Test Results

- `ruff check .`: **0 errors**
- `pytest -v`: **2/2 passed** (Healthy vs Powdery Mildew classification, grower registration role enforcement, IDOR `403` isolation, `415` upload rejection, overlay PNG, review RBAC, treatments, trends)
- `cd frontend && npm test && npm run build`: **2/2 Vitest passed**, clean Vite build (`238.01 kB` JS)
- `node frontend/e2e-verify.mjs`: **Passed** against PostgreSQL 16 + Alembic (seed login, leaf upload, overlay `<img>` render, expert confirm, reload persistence, mobile/tablet overflow check, 0 console/page errors)
- `bash scripts/check_line_limit.sh`: **Passed** (`<= 200` lines/file)

## Known Limitations & Roadmap

- **Limitations:** `CropHealthNet` uses calibrated prototype weights rather than a dataset-trained model; `GET /trends` aggregates observations in Python; JWT is stored in `localStorage`.
- **Roadmap:** Train `CropHealthNet` on PlantVillage/field datasets, move `/trends` to SQL `GROUP BY` queries, and add pagination on `/observations`.

## Documentation Index

- [Audit Report](./docs/AUDIT_REPORT.md)
- [Feature Verification Matrix](./docs/FEATURE_VERIFICATION_MATRIX.md)
- [Defect Register](./docs/DEFECT_REGISTER.md)
- [E2E Test Report](./docs/E2E_TEST_REPORT.md)
- [Security Audit](./docs/SECURITY_AUDIT.md)
- [Final Quality Report](./docs/FINAL_QUALITY_REPORT.md)

## Contributing

Branch from `dev`, keep all files under 200 lines (`bash scripts/check_line_limit.sh`), and ensure `ruff`, `pytest`, `vitest`, and `vite build` pass.

## License

Copyright 2026 Jimit Chavda. Licensed under the [Apache License, Version 2.0](LICENSE).
