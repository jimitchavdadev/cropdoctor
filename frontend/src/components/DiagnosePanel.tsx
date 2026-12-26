import { useEffect, useState } from "react";
import { diagnoseLeaf, fetchOverlayBlobUrl } from "../lib/api";
import type { Observation } from "../types/crop";

interface Props {
  observations: Observation[];
  onDiagnosed: (obs: Observation) => void;
}

export function DiagnosePanel({ observations, onDiagnosed }: Props) {
  const [cropName, setCropName] = useState("Tomato");
  const [fieldLabel, setFieldLabel] = useState("North Block A");
  const [notes, setNotes] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [latest, setLatest] = useState<Observation | null>(observations[0] ?? null);
  const [overlayUrl, setOverlayUrl] = useState<string | null>(null);

  const active = latest ?? observations[0] ?? null;

  useEffect(() => {
    let revoked = false;
    let currentUrl: string | null = null;
    if (!active) {
      setOverlayUrl(null);
      return;
    }
    fetchOverlayBlobUrl(active.id)
      .then((url) => {
        if (revoked) {
          URL.revokeObjectURL(url);
          return;
        }
        currentUrl = url;
        setOverlayUrl(url);
      })
      .catch(() => {
        if (!revoked) setOverlayUrl(null);
      });
    return () => {
      revoked = true;
      if (currentUrl) URL.revokeObjectURL(currentUrl);
    };
  }, [active]);

  async function handleAnalyze(e: React.FormEvent) {
    e.preventDefault();
    if (!file) {
      setError("Select or capture a leaf image before submitting.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      const form = new FormData();
      form.append("crop_name", cropName);
      form.append("field_label", fieldLabel);
      form.append("symptom_notes", notes);
      form.append("image", file);
      const obs = await diagnoseLeaf(form);
      setLatest(obs);
      onDiagnosed(obs);
      setNotes("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Diagnosis failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="two-col">
      <section className="card">
        <h2 style={{ marginTop: 0 }}>Capture / Upload Leaf Sample</h2>
        {error ? <div role="alert" className="error-banner">{error}</div> : null}
        <form onSubmit={handleAnalyze} style={{ display: "grid", gap: "0.75rem" }}>
          <div><label htmlFor="crop-name">Crop</label><input id="crop-name" required value={cropName} onChange={(e) => setCropName(e.target.value)} /></div>
          <div><label htmlFor="field-lbl">Field / Greenhouse Block</label><input id="field-lbl" required value={fieldLabel} onChange={(e) => setFieldLabel(e.target.value)} /></div>
          <div>
            <label htmlFor="leaf-file">Leaf Photo (PNG/JPEG/WebP)</label>
            <input id="leaf-file" type="file" accept="image/png,image/jpeg,image/webp" capture="environment" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </div>
          <div><label htmlFor="sym-notes">Observed Symptom Notes</label><textarea id="sym-notes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Lesion location, humidity, spread rate..." /></div>
          <button className="btn" type="submit" disabled={busy}>{busy ? "Analyzing with PyTorch + OpenCV..." : "Run Crop Health Scan"}</button>
        </form>
      </section>

      <section className="card">
        <h2 style={{ marginTop: 0 }}>Diagnostic Result & Confidence</h2>
        {!active ? (
          <p className="muted">Upload a sample or review seeded observations.</p>
        ) : (
          <div style={{ display: "grid", gap: "0.6rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div><strong style={{ fontSize: "1.2rem" }}>{active.expert_label || active.predicted_label}</strong><div className="muted">{active.crop_name} — {active.field_label}</div></div>
              <span className={`badge ${active.review_status === "pending_review" ? "badge-warn" : "badge-ok"}`}>{active.review_status}</span>
            </div>
            {overlayUrl ? <img src={overlayUrl} alt={`Lesion contour overlay for ${active.crop_name}`} style={{ width: "100%", maxHeight: 220, objectFit: "contain", borderRadius: 8, border: "1px solid var(--border)" }} /> : null}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "0.5rem" }}>
              <div className="card"><div className="muted">Confidence</div><strong>{(active.confidence * 100).toFixed(1)}%</strong></div>
              <div className="card"><div className="muted">Severity</div><strong>{active.severity_pct}%</strong></div>
              <div className="card"><div className="muted">Image Quality</div><strong>{(active.quality_score * 100).toFixed(0)}%</strong></div>
            </div>
            <div>
              <strong style={{ fontSize: "0.9rem" }}>Class Probability Distribution</strong>
              {Object.entries(active.class_probabilities).sort((a, b) => b[1] - a[1]).map(([cls, prob]) => (
                <div key={cls} style={{ marginTop: "0.35rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.82rem" }}><span>{cls}</span><span>{(prob * 100).toFixed(1)}%</span></div>
                  <div className="prob-bar"><div className="prob-fill" style={{ width: `${Math.round(prob * 100)}%` }} /></div>
                </div>
              ))}
            </div>
            {active.symptom_notes ? <p className="muted">Notes: {active.symptom_notes}</p> : null}
          </div>
        )}
      </section>
    </div>
  );
}
