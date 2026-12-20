# System Architecture — CropDoctor: Crop Health Intelligence (A02)

**Verification Status:** `IMPLEMENTED AND VERIFIED`

## 1. Architectural Style
CropDoctor: Crop Health Intelligence follows a decoupled client-server architecture with a dedicated API backend, persistent datastore(s), and an interactive frontend client.

## 2. High-Level Architecture Diagram
```mermaid
flowchart LR
    User["User / Operator"] --> UI["Frontend Client (@testing-library/jest-dom, @testing-library/react, @types/react)"]
    UI -->|HTTP / JSON| API["Backend Service (--extra-index-url https://download.pytorch.org/whl/cpu, PyJWT, alembic)"]
    API --> DB["Data Store (minio/minio:latest, postgres:16-alpine)"]
```

## 3. Component Responsibilities
- **Frontend:** Located in `frontend/src/App.tsx`, handles user workflows, forms, and live API state rendering.
- **Backend API:** Exposes REST/HTTP endpoints (10 detected) and executes domain logic.
- **Database & Infrastructure:** Provisioned via `docker-compose.yml` (minio/minio:latest, postgres:16-alpine).

## 4. Error Handling & Recovery
- Input validation errors return HTTP `400` / `422` JSON responses.
- Database schema initialization is idempotent on startup or migration execution.
