# CropDoctor — Testing & QA

## Scope
- `backend/tests/test_diagnostics.py`: Unit test for `analyze_crop_image` (healthy vs powdery mildew spectral classification + probability normalization) and full integration workflow (`register`, `login`, `POST /diagnose`, `415` unsupported media rejection, `GET /overlay`, `403` grower review guard, agronomist `overridden` review, `GET /treatments`, `GET /trends`).
- `frontend/src/test/App.test.tsx`: Demo credential autofill, diagnostic confidence distribution rendering, expert review controls, and treatment guide display.
- Live API smoke check against seeded SQLite database.

(Verified test outputs are recorded in `PROJECT_STATUS.md` after final test execution.)
