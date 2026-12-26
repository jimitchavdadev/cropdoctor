import { useState } from "react";
import { submitReview } from "../lib/api";
import type { Observation, TreatmentGuide, TrendSummary, User } from "../types/crop";

const LABELS = [
  "Healthy",
  "Early Blight",
  "Late Blight",
  "Powdery Mildew",
  "Bacterial Leaf Spot",
  "Nutrient Chlorosis",
];

export function ReviewAndLibraryPanel({
  user,
  observations,
  treatments,
  trends,
  onUpdated,
}: {
  user: User;
  observations: Observation[];
  treatments: TreatmentGuide[];
  trends: TrendSummary | null;
  onUpdated: () => void;
}) {
  const [search, setSearch] = useState("");
  const [overrideLabel, setOverrideLabel] = useState<Record<number, string>>({});
  const [expertNotes, setExpertNotes] = useState<Record<number, string>>({});
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState("");

  const filtered = treatments.filter(
    (t) =>
      t.disease_label.toLowerCase().includes(search.toLowerCase()) ||
      t.active_ingredient.toLowerCase().includes(search.toLowerCase())
  );

  async function handleReview(obs: Observation, status: "confirmed" | "overridden" | "inconclusive") {
    setError("");
    setBusyId(obs.id);
    try {
      const chosenLabel = status === "overridden" ? (overrideLabel[obs.id] ?? obs.predicted_label) : obs.predicted_label;
      await submitReview(obs.id, status, chosenLabel, (expertNotes[obs.id] ?? "").trim() || "Reviewed by agronomist");
      onUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Review failed");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      {error ? <div role="alert" className="error-banner">{error}</div> : null}
      {trends ? (
        <section className="card">
          <h2 style={{ marginTop: 0 }}>Disease Trend Summary</h2>
          <p className="muted">
            Total scans: <strong>{trends.total_observations}</strong> | Pending expert review:{" "}
            <strong>{trends.pending_expert_review}</strong>
          </p>
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBottom: "0.5rem" }}>
            {Object.entries(trends.disease_distribution).map(([name, count]) => (
              <span key={name} className="badge">{name}: {count}</span>
            ))}
          </div>
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            {Object.entries(trends.crop_summary).map(([crop, info]) => (
              <span key={crop} className="muted" style={{ fontSize: "0.85rem" }}>{crop}: {info.count} scan(s), avg severity {info.avg_severity_pct}%</span>
            ))}
          </div>
        </section>
      ) : null}

      <div className="two-col">
        <section className="card">
          <h2 style={{ marginTop: 0 }}>Expert Review Queue</h2>
          {observations.length === 0 ? <p className="muted">No observations recorded yet.</p> : null}
          {observations.map((obs) => (
            <div key={obs.id} style={{ borderBottom: "1px solid var(--border)", paddingBottom: "0.75rem", marginBottom: "0.75rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <strong>{obs.crop_name} ({obs.field_label})</strong>
                <span className={`badge ${obs.review_status === "pending_review" ? "badge-warn" : "badge-ok"}`}>{obs.review_status}</span>
              </div>
              <div className="muted">
                Predicted: {obs.predicted_label} ({(obs.confidence * 100).toFixed(1)}%) | Severity {obs.severity_pct}%
              </div>
              {user.role === "agronomist" || user.role === "admin" ? (
                <div style={{ display: "grid", gap: "0.4rem", marginTop: "0.5rem" }}>
                  <select aria-label={`Override label for observation ${obs.id}`} value={overrideLabel[obs.id] ?? obs.predicted_label} onChange={(e) => setOverrideLabel({ ...overrideLabel, [obs.id]: e.target.value })}>
                    {LABELS.map((l) => <option key={l} value={l}>{l}</option>)}
                  </select>
                  <input placeholder="Agronomist review notes" value={expertNotes[obs.id] ?? ""} onChange={(e) => setExpertNotes({ ...expertNotes, [obs.id]: e.target.value })} />
                  <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                    <button type="button" className="btn" disabled={busyId === obs.id} onClick={() => handleReview(obs, "confirmed")}>Confirm</button>
                    <button type="button" className="btn btn-secondary" disabled={busyId === obs.id} onClick={() => handleReview(obs, "overridden")}>Override</button>
                    <button type="button" className="btn btn-secondary" disabled={busyId === obs.id} onClick={() => handleReview(obs, "inconclusive")}>Inconclusive</button>
                  </div>
                </div>
              ) : null}
            </div>
          ))}
        </section>

        <section className="card">
          <h2 style={{ marginTop: 0 }}>Treatment Reference Library</h2>
          <input aria-label="Filter treatments" placeholder="Filter by disease or active ingredient..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ marginBottom: "0.75rem" }} />
          {filtered.length === 0 ? <p className="muted">No matching treatment guides found.</p> : null}
          <div style={{ display: "grid", gap: "0.65rem" }}>
            {filtered.map((t) => (
              <article key={t.id} className="card">
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <strong>{t.disease_label}</strong>
                  <span className="badge">PHI: {t.pre_harvest_interval_days}d</span>
                </div>
                <div className="muted">{t.pathogen_type}</div>
                <p style={{ margin: "0.35rem 0" }}>{t.recommended_action}</p>
                <div className="muted">Active: {t.active_ingredient} | Organic: {t.organic_option}</div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
