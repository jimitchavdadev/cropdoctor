# CropDoctor — Database Schema

- `users`: `id`, `email` (unique), `full_name`, `password_hash`, `role` (`grower` | `agronomist` | `admin`), `is_active`, `created_at`
- `treatments`: `id`, `disease_label` (unique), `pathogen_type`, `symptoms_summary`, `recommended_action`, `active_ingredient`, `organic_option`, `pre_harvest_interval_days`
- `crop_observations`: `id`, `grower_id` (FK `users.id`), `crop_name`, `field_label`, `symptom_notes`, `image_object_key`, `overlay_object_key`, `predicted_label`, `confidence`, `severity_pct`, `quality_score`, `class_probabilities` (JSON), `mlflow_run_id`, `review_status`, `expert_label`, `expert_notes`, `reviewed_by_id` (FK `users.id`), `created_at`

Migrations live in `backend/alembic/versions/0001_initial_schema.py`.
