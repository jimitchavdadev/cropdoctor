# Code Quality Report — CropDoctor

- `scripts/check_line_limit.sh`: Passed (all `.py`, `.ts`, `.tsx`, `.css`, `.html`, `.sh`, `.yml` files `<= 200` lines).
- `ruff check .`: Passed (0 errors).
- `tsc -b && vite build`: Passed cleanly.
- Removed leftover `backend/minio_data/` test artifacts and isolated `conftest.py` to `tmp_path`.
