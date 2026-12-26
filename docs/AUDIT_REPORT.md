# Audit Report — CropDoctor

- **Repository**: `/home/zoro/Roger/Projects/All-Stack/Agriculture/cropdoctor`
- **Branch**: `audit/remediation` (branched from `dev`)
- **Initial Condition**: FastAPI + PostgreSQL/Alembic + React 19 app with a critical public role-escalation flaw (`POST /auth/register` accepted `role="admin"`/`"agronomist"`), missing grower IDOR checks on `/observations`, `/overlay`, and `/trends`, uncalibrated PyTorch `CropHealthNet` weights (failing Powdery Mildew classification), synchronous ML/storage calls blocking the async event loop, missing indexes in `0001_initial_schema.py`, broken `alembic.ini` logger config (`KeyError: 'qualname'`), unrendered overlay images in UI, and an override dropdown bug.
- **Final Condition**: Closed privilege escalation and IDOR vulnerabilities, calibrated `CropHealthNet`, offloaded sync work via `asyncio.to_thread`, fixed `alembic.ini` + `0001_initial_schema.py`, wired authenticated Blob overlay rendering and `"inconclusive"` review in React, and verified end-to-end against PostgreSQL + Alembic + Chromium.
