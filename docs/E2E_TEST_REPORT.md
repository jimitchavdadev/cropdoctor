# End-to-End Test Report — CropDoctor

- **Ruff (`ruff check .`)**: **PASS** (0 errors)
- **Pytest (`pytest -v`)**: **PASS** (2/2 in `tests/test_diagnostics.py`, isolated `tmp_path` storage & MLflow)
- **Vitest (`npm test`)**: **PASS** (2/2 in `src/test/App.test.tsx`)
- **Frontend Build (`tsc -b && vite build`)**: **PASS**
- **Live PostgreSQL + Chromium E2E (`frontend/e2e-verify.mjs`)**: **PASS**
  - Ran `alembic upgrade head` and `python3 -m app.db.seed` against PostgreSQL 16 (`cropdoctor_audit`).
  - Signed in as `agronomist@cropdoctor.org`, uploaded a leaf PNG, verified `img[alt^='Lesion contour overlay']` rendered from `/overlay`, confirmed an observation in Expert Review, reloaded to verify persistence, checked `768x1024` and `375x812` viewports (0 overflow, 0 console/page errors), and captured `test-results/cropdoctor-desktop.png` & `cropdoctor-mobile.png`.
