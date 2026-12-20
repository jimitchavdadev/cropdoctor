# CropDoctor — Deployment

Run the full multi-container stack (`postgres`, `minio`, `api`, `web`):
```bash
cp .env.example .env
docker compose up -d --build
docker compose exec api alembic upgrade head
docker compose exec api python -m app.db.seed
```
- `api` runs as non-root user `app` with `/api/v1/health` healthcheck.
- `web` serves built Vite static assets via Nginx and proxies `/api/` to `api:8000`.
