# Defect Register — CropDoctor

| ID | Severity | Affected Feature | Description & Root Cause | Fix Applied | Verification | Status |
|---|---|---|---|---|---|---|
| CD-001 | P0 | Auth / RBAC | `POST /auth/register` accepted `role="agronomist"\|"admin"` from unauthenticated callers. | Removed `role` from `UserCreate` and hardcoded `role="grower"` on registration. | `test_diagnostics.py` | Fixed |
| CD-002 | P1 | IDOR / Authorization | Growers could read other growers' observations, overlays, and trends. | Scoped `/observations`, `/overlay`, and `/trends` to `grower_id == current_user.id` for `grower` role. | `test_diagnostics.py` (`403` check) | Fixed |
| CD-003 | P1 | ML Classifier | `CropHealthNet` misclassified white powdery mildew spots as `Healthy`; test didn't assert label. | Calibrated `prototypes` weights and asserted `predicted_label == "Powdery Mildew"`. | `test_diagnostics.py` | Fixed |
| CD-004 | P1 | Alembic & Schema | `alembic.ini` lacked `qualname`; `0001_initial_schema.py` omitted 2 indexes. | Added `qualname` entries and indexes in `0001_initial_schema.py`. | `alembic upgrade head` on PostgreSQL | Fixed |
| CD-005 | P1 | Frontend Overlay & Review | Overlay image never rendered; `Override` defaulted to `"Early Blight"` instead of `obs.predicted_label`. | Added `fetchOverlayBlobUrl` `<img>`, `"inconclusive"` button, `crop_summary`, `422` parser, loading/error states. | `e2e-verify.mjs` + `vitest` | Fixed |
| CD-006 | P2 | Reliability & Security | `login()` ignored `is_active`; prod `secret_key` allowed dev default; sync calls blocked event loop; `.png` hardcoded. | Checked `is_active`, added prod `secret_key` validator, `asyncio.to_thread`, extension map, `logger.exception`. | `ruff` + `pytest` | Fixed |
