# Technical Decisions — CropDoctor: Crop Health Intelligence (A02)

**Verification Status:** `IMPLEMENTED AND VERIFIED`

## Recorded Architectural & Implementation Decisions
# Architecture Decisions — CropDoctor

## ADR-001: CPU PyTorch + `mlflow-skinny` + `opencv-python-headless`
- **Context**: Each project repository (including `.venv` and `node_modules`) must remain strictly below `1 GB`, and Python 3.14 is running on a CPU host.
- **Decision**: Installed PyTorch CPU wheels (`--extra-index-url https://download.pytorch.org/whl/cpu`), `opencv-python-headless` (avoiding X11/Qt GUI bloat), and `mlflow-skinny` for experiment tracking.
- **Consequences**: Keeps full real PyTorch tensor inference, OpenCV image processing, and MLflow tracking inside a compact footprint well below 1 GB.

## ADR-002: Calibrated Spectral-Lesion `CropHealthNet` with Contour Overlay
- **Context**: Shipping external multi-hundred-megabyte pretrained checkpoint downloads at startup would violate offline reproducibility and size limits.
- **Decision**: Combined deterministic OpenCV HSV/Canny/Laplacian/contour feature extraction with a lightweight `torch.nn.Module` (`CropHealthNet`) whose initial weights map spectral signatures cleanly and transparently, while storing the annotated lesion-contour PNG for agronomist inspection.

- Local Docker networking uses `docker-compose.host.yml` alongside `docker-compose.yml` on hosts where bridge `veth` creation is restricted.
