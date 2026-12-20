# CropDoctor — System Design

1. **Client (`frontend/`)**: React 19 + Vite SPA sending multipart leaf uploads to `POST /api/v1/diagnose` and rendering probability bars, expert review controls, and treatment lookup.
2. **API & ML Engine (`backend/app/ml/classifier.py`)**:
   - Decodes image with OpenCV (`cv2.imdecode`), resizes to `256x256`, extracts 8 HSV/texture/contour features.
   - Runs `CropHealthNet` (`torch.nn.Module`) in `torch.no_grad()` mode to output softmax class probabilities.
   - Generates lesion-contour PNG overlay and logs latency/confidence/severity to MLflow (`mlflow-skinny`).
3. **Object & Relational Storage**: Raw and overlay PNGs stored in MinIO (or `LOCAL_OBJECT_STORE` fallback in local dev); metadata, probabilities, and expert overrides persisted in PostgreSQL (`crop_observations`, `treatments`, `users`).
