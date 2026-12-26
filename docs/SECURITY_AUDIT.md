# Security Audit — CropDoctor

- **Verified Controls**:
  - Argon2 password hashing (`pwdlib`), HS256 JWTs, `user.is_active` enforcement at both `/auth/login` and `get_current_user`.
  - Public `/auth/register` restricted to `grower` role; `require_roles("agronomist", "admin")` enforced on `/review`.
  - Grower-scoped IDOR protection on `/observations`, `/observations/{id}/overlay`, and `/trends`.
  - Production `SECRET_KEY` validator rejects default dev key when `APP_ENV=production`.
  - Form field `max_length` constraints matching PostgreSQL column widths (`80`, `100`, `1000`), 10 MB upload cap, MIME allowlist.
- **Unresolved Risks**: JWT stored in `localStorage`; `CropHealthNet` uses calibrated heuristic weights rather than a dataset-trained model.
