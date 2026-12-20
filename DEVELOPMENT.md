# CropDoctor — Local Development

## Backend
```bash
python3 -m venv .venv
.venv/bin/pip install -r backend/requirements-dev.txt
cd backend
DATABASE_URL="sqlite+aiosqlite:///./cropdoctor.db" ../.venv/bin/python3 -m app.db.seed
DATABASE_URL="sqlite+aiosqlite:///./cropdoctor.db" ../.venv/bin/uvicorn app.main:app --reload --port 8102
```

## Frontend
```bash
cd frontend
npm install
npm run dev
```

## Checks
```bash
cd backend && ../.venv/bin/ruff check . && ../.venv/bin/python3 -m pytest --cov=app --cov-report=term-missing
cd frontend && npm test && npm run build
./scripts/check_line_limit.sh
```
