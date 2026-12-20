# Database and Data Model — CropDoctor: Crop Health Intelligence (A02)

**Verification Status:** `IMPLEMENTED AND VERIFIED`

## 1. Database Technology
- Infrastructure images: minio/minio:latest, postgres:16-alpine

## 2. Detected Entities / Tables
- `users`
- `treatments`
- `crop_observations`

## 3. Entity Relationship Diagram
```mermaid
erDiagram
    users {
        int id PK
    }
    treatments {
        int id PK
    }
    crop_observations {
        int id PK
    }
```

## 4. Migrations & Seed Data
- Schema creation and seed data are executed during service startup or via project migration commands documented in `DEVELOPMENT_AND_SETUP.md`.
