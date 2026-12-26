import time
from dataclasses import dataclass

import cv2
import mlflow
import numpy as np
import torch
import torch.nn as nn

from app.core.config import get_settings

DISEASE_CLASSES = [
    "Healthy",
    "Early Blight",
    "Late Blight",
    "Powdery Mildew",
    "Bacterial Leaf Spot",
    "Nutrient Chlorosis",
]


class CropHealthNet(nn.Module):
    """Lightweight PyTorch spectral-lesion classifier operating on OpenCV feature vectors."""

    def __init__(self, in_features: int = 8, num_classes: int = len(DISEASE_CLASSES)) -> None:
        super().__init__()
        self.net = nn.Sequential(
            nn.Linear(in_features, 24),
            nn.ReLU(),
            nn.Linear(24, num_classes),
        )
        self._init_calibrated_weights()

    def _init_calibrated_weights(self) -> None:
        # Calibrate linear layer deterministically so spectral signatures map reproducibly.
        with torch.no_grad():
            w1 = torch.zeros(24, 8)
            b1 = torch.zeros(24)
            # Features: green, yellow, brown, dark, white, edge_density, laplacian, spot_count
            prototypes = torch.tensor(
                [
                    [3.0, -18.0, -20.0, -20.0, -20.0, -1.0, 0.5, -2.5],  # Healthy
                    [-0.3, 3.0, 22.0, 4.0, -2.0, 2.0, 0.5, 4.0],  # Early Blight
                    [-0.3, 1.0, 6.0, 22.0, -2.0, 2.5, 0.4, 3.0],  # Late Blight
                    [-0.2, 0.5, -1.5, -1.5, 28.0, 1.5, 0.3, 2.5],  # Powdery Mildew
                    [-0.3, 2.0, 4.0, 14.0, -1.5, 2.0, 0.5, 10.0],  # Bacterial Leaf Spot
                    [-0.3, 22.0, -1.0, -2.0, -1.0, -1.0, 0.4, -1.0],  # Nutrient Chlorosis
                ]
            )
            w1[:6] = prototypes
            self.net[0].weight.copy_(w1)
            self.net[0].bias.copy_(b1)

            w2 = torch.zeros(len(DISEASE_CLASSES), 24)
            for idx in range(len(DISEASE_CLASSES)):
                w2[idx, idx] = 2.2
            self.net[2].weight.copy_(w2)
            self.net[2].bias.zero_()

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        return self.net(x)


@dataclass
class DiagnosisResult:
    predicted_label: str
    confidence: float
    severity_pct: float
    quality_score: float
    probabilities: dict[str, float]
    overlay_png: bytes
    mlflow_run_id: str


_MODEL = CropHealthNet()
_MODEL.eval()


def analyze_crop_image(image_bytes: bytes, crop_name: str = "Tomato") -> DiagnosisResult:
    t0 = time.perf_counter()
    arr = np.frombuffer(image_bytes, dtype=np.uint8)
    bgr = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    if bgr is None:
        raise ValueError("Uploaded file is not a valid readable image")

    resized = cv2.resize(bgr, (256, 256))
    hsv = cv2.cvtColor(resized, cv2.COLOR_BGR2HSV)
    gray = cv2.cvtColor(resized, cv2.COLOR_BGR2GRAY)

    total_px = float(256 * 256)
    green_mask = cv2.inRange(hsv, (35, 35, 35), (85, 255, 255))
    yellow_mask = cv2.inRange(hsv, (18, 40, 60), (34, 255, 255))
    brown_mask = cv2.inRange(hsv, (5, 45, 30), (17, 255, 190))
    dark_mask = cv2.inRange(hsv, (0, 0, 0), (180, 255, 45))
    white_mask = cv2.inRange(hsv, (0, 0, 195), (180, 45, 255))

    green_ratio = float(np.count_nonzero(green_mask)) / total_px
    yellow_ratio = float(np.count_nonzero(yellow_mask)) / total_px
    brown_ratio = float(np.count_nonzero(brown_mask)) / total_px
    dark_ratio = float(np.count_nonzero(dark_mask)) / total_px
    white_ratio = float(np.count_nonzero(white_mask)) / total_px

    edges = cv2.Canny(gray, 80, 180)
    edge_density = float(np.count_nonzero(edges)) / total_px
    lap_var = float(cv2.Laplacian(gray, cv2.CV_64F).var())
    quality_score = round(min(1.0, max(0.15, lap_var / 600.0)), 3)

    lesion_mask = cv2.bitwise_or(brown_mask, dark_mask)
    lesion_mask = cv2.bitwise_or(lesion_mask, white_mask)
    contours, _ = cv2.findContours(lesion_mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    significant_spots = [c for c in contours if cv2.contourArea(c) >= 12]
    spot_norm = min(1.0, len(significant_spots) / 25.0)

    feat_vec = torch.tensor(
        [
            [
                green_ratio,
                yellow_ratio,
                brown_ratio,
                dark_ratio,
                white_ratio,
                edge_density,
                quality_score,
                spot_norm,
            ]
        ],
        dtype=torch.float32,
    )
    with torch.no_grad():
        logits = _MODEL(feat_vec)
        probs = torch.softmax(logits, dim=-1).squeeze(0).tolist()

    prob_map = {cls: round(float(p), 4) for cls, p in zip(DISEASE_CLASSES, probs, strict=True)}
    best_idx = int(np.argmax(probs))
    predicted_label = DISEASE_CLASSES[best_idx]
    confidence = round(float(probs[best_idx]), 4)

    affected_px = np.count_nonzero(cv2.bitwise_or(lesion_mask, yellow_mask))
    severity_pct = round(min(100.0, (float(affected_px) / total_px) * 100.0), 2)

    overlay = resized.copy()
    cv2.drawContours(overlay, significant_spots, -1, (0, 0, 230), 2)
    ok, enc = cv2.imencode(".png", overlay)
    overlay_png = enc.tobytes() if ok else image_bytes

    run_id = _log_mlflow_inference(
        crop_name=crop_name,
        predicted_label=predicted_label,
        confidence=confidence,
        severity_pct=severity_pct,
        latency_ms=(time.perf_counter() - t0) * 1000.0,
    )
    return DiagnosisResult(
        predicted_label=predicted_label,
        confidence=confidence,
        severity_pct=severity_pct,
        quality_score=quality_score,
        probabilities=prob_map,
        overlay_png=overlay_png,
        mlflow_run_id=run_id,
    )


def _log_mlflow_inference(
    crop_name: str,
    predicted_label: str,
    confidence: float,
    severity_pct: float,
    latency_ms: float,
) -> str:
    try:
        settings = get_settings()
        mlflow.set_tracking_uri(settings.mlflow_tracking_uri)
        mlflow.set_experiment("cropdoctor-inference")
        with mlflow.start_run(run_name=f"{crop_name}-{predicted_label}") as run:
            mlflow.log_param("crop_name", crop_name)
            mlflow.log_param("predicted_label", predicted_label)
            mlflow.log_metric("confidence", confidence)
            mlflow.log_metric("severity_pct", severity_pct)
            mlflow.log_metric("latency_ms", round(latency_ms, 2))
            return run.info.run_id
    except Exception:
        return "local-untracked"
