# Codebase Guide — CropDoctor: Crop Health Intelligence (A02)

**Verification Status:** `IMPLEMENTED AND VERIFIED`

## 1. Directory & File Inventory
Total tracked source/config files (excluding `node_modules`, `.next`, `.git`, build caches): **77**

```text
.dockerignore
.env.example
.gitignore
API.md
CHANGELOG.md
DATABASE.md
DECISIONS.md
DEPLOYMENT.md
DEVELOPMENT.md
PROJECT_STATUS.md
README.md
ROADMAP.md
SYSTEM_DESIGN.md
TESTING.md
docker-compose.yml
backend/.coverage
backend/Dockerfile
backend/alembic.ini
backend/pyproject.toml
backend/requirements-dev.txt
backend/requirements.txt
backend/.ruff_cache/.gitignore
backend/.ruff_cache/CACHEDIR.TAG
backend/.ruff_cache/0.17.8/10016979491259224289
backend/.ruff_cache/0.17.8/10421142863923364136
backend/.ruff_cache/0.17.8/11603493756983051044
backend/.ruff_cache/0.17.8/11777973676916646878
backend/.ruff_cache/0.17.8/15732954692661174842
backend/.ruff_cache/0.17.8/16645348569569244235
backend/.ruff_cache/0.17.8/2669576634208964385
backend/.ruff_cache/0.17.8/5855729182963510248
backend/.ruff_cache/0.17.8/6829948557879006243
backend/.ruff_cache/0.17.8/7064464463621669639
backend/.ruff_cache/0.17.8/8331523966035617004
backend/.ruff_cache/0.17.8/9513898233788068631
backend/alembic/env.py
backend/alembic/versions/0001_initial_schema.py
backend/app/main.py
backend/app/api/dependencies.py
backend/app/api/v1/endpoints/auth.py
backend/app/api/v1/endpoints/diagnostics.py
backend/app/core/config.py
backend/app/core/database.py
backend/app/core/security.py
backend/app/db/seed.py
backend/app/db/treatment_data.py
backend/app/ml/classifier.py
backend/app/models/__init__.py
backend/app/models/domain.py
backend/app/schemas/domain.py
backend/app/services/storage_service.py
backend/minio_data/overlay/017f7f524b7046d0a5bb45c476f704dd.png
backend/minio_data/overlay/bc37820b5ed944bb97b99561ad27f239.png
backend/minio_data/raw/017f7f524b7046d0a5bb45c476f704dd.png
backend/minio_data/raw/bc37820b5ed944bb97b99561ad27f239.png
backend/tests/conftest.py
backend/tests/test_diagnostics.py
frontend/Dockerfile
frontend/index.html
frontend/nginx.conf
frontend/package-lock.json
frontend/package.json
frontend/tsconfig.json
frontend/tsconfig.tsbuildinfo
frontend/vite.config.ts
frontend/src/App.tsx
frontend/src/main.tsx
frontend/src/styles.css
frontend/src/vite-env.d.ts
frontend/src/components/AuthPanel.tsx
frontend/src/components/DiagnosePanel.tsx
frontend/src/components/ReviewAndLibraryPanel.tsx
frontend/src/lib/api.ts
frontend/src/test/App.test.tsx
frontend/src/test/setup.ts
frontend/src/types/crop.ts
scripts/check_line_limit.sh
```

## 2. Entry Points & Key Files
- **Frontend entry/pages:**
- `frontend/src/App.tsx`
- **Test suites:**
- `backend/tests/conftest.py`
- `backend/tests/test_diagnostics.py`
- `frontend/src/test/App.test.tsx`

## 3. Dependency Management
- **Backend packages:** --extra-index-url https://download.pytorch.org/whl/cpu, PyJWT, alembic, asyncpg, email-validator, fastapi, minio, mlflow-skinny, numpy, opencv-python-headless, psycopg2-binary, pwdlib[argon2], pydantic, pydantic-settings, python-multipart, sqlalchemy[asyncio], torch, uvicorn[standard]
- **Frontend packages:** @testing-library/jest-dom, @testing-library/react, @types/react, @types/react-dom, @vitejs/plugin-react, jsdom, lucide-react, react, react-dom, typescript, vite, vitest
