# CropDoctor — API Reference

Base URL: `/api/v1`

- `GET /health` — database health status
- `POST /auth/register` — create grower or agronomist account
- `POST /auth/login` — issue JWT bearer token
- `GET /auth/me` — authenticated profile
- `POST /diagnose` (`multipart/form-data`: `crop_name`, `field_label`, `symptom_notes`, `image`) — runs OpenCV + PyTorch inference, stores images, logs MLflow run, returns `ObservationRead` (`415` on invalid MIME, `422` on corrupt/oversized file)
- `GET /observations` — list observations filterable by `crop_name` and `review_status`
- `GET /observations/{id}/overlay` — PNG overlay image with lesion contours
- `PATCH /observations/{id}/review` — agronomist/admin only (`403` for growers); confirm or override label
- `GET /treatments?disease=` — searchable treatment library
- `GET /trends` — aggregated disease distribution and crop severity averages
