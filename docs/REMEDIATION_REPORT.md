# Remediation Report — CropDoctor

1. Closed privilege-escalation in `auth.py` / `schemas/domain.py`, added `is_active` login check, added production `secret_key` guard in `config.py`, added exception logging in `main.py`.
2. Added grower IDOR isolation, `asyncio.to_thread` offloading, MIME-based raw extensions, and `DISEASE_CLASSES` review validation in `diagnostics.py`.
3. Calibrated `CropHealthNet` weights in `classifier.py` and fixed `alembic.ini` + `0001_initial_schema.py` indexes.
4. Updated React UI (`App.tsx`, `AuthPanel.tsx`, `DiagnosePanel.tsx`, `ReviewAndLibraryPanel.tsx`, `api.ts`) with authenticated overlay rendering, `"inconclusive"` review, `crop_summary`, and proper error/loading handling.
5. Isolated `conftest.py` storage/MLflow, expanded `test_diagnostics.py`, added `e2e-verify.mjs`, and updated docs.
