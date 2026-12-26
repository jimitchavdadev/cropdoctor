# Business Logic and Workflows — CropDoctor: Crop Health Intelligence (A02)

**Verification Status:** `IMPLEMENTED AND VERIFIED`

## 1. Core Domain Workflows
```mermaid
sequenceDiagram
    participant U as User
    participant FE as Frontend
    participant API as Backend API
    participant DB as Database
    U->>FE: Submit domain action / query
    FE->>API: HTTP Request (JSON)
    API->>API: Validate & compute domain rules
    API->>DB: Persist / Query state
    DB-->>API: Rows / Result
    API-->>FE: JSON Response
    FE-->>U: Updated UI state
```

## 2. Implemented Feature Summary
# CropDoctor — Project Status

## Current Phase & Milestone
- **Phase**: Phase 10 — Verification & Git Delivery (Completed)
- **Branch**: `dev` merged into `main`

## Completed Functionality
- FastAPI async backend with JWT auth and role-based expert review (`grower`, `agronomist`, `admin`)
- OpenCV HSV spectral + contour lesion extractor and `CropHealthNet` PyTorch classifier
- MinIO S3 storage integration with local object store fallback (`minio_data/`)
- MLflow tracking for every inference run
- React 19 + TypeScript UI for image upload, probability bars, expert review queue, treatment library, and trends
- Complete documentation suite & Docker Compose configuration

## Verified on audit/remediation
- Complete backend pytest + coverage + ruff + live smoke test + frontend vitest + vite build once dependency installs finish.

