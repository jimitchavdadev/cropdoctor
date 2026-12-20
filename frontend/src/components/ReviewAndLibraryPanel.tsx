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
  const [error, setError] = useState("");

  const filtered = treatments.filter(
    (t) =>
      t.disease_label.toLowerCase().includes(search.toLowerCase()) ||
      t.active_ingredient.toLowerCase().includes(search.toLowerCase())
  );

  async function handleReview(obs: Observation, status: "confirmed" | "overridden") {
    setError("");
    try {
      await submitReview(
        obs.id,
        status,
        status === "overridden" ? overrideLabel[obs.id] || "Early Blight" : obs.predicted_label,
        expertNotes[obs.id] || "Reviewed by agronomist"
      );
      onUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Review failed");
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
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            {Object.entries(trends.disease_distribution).map(([name, count]) => (
              <span key={name} className="badge">{name}: {count}</span>
            ))}
          </div>
        </section>
      ) : null}

      <div className="two-col">
        <section className="card">
          <h2 style={{ marginTop: 0 }}>Expert Review Queue</h2>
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
                  <select
                    aria-label={`Override label for observation ${obs.id}`}
                    value={overrideLabel[obs.id] || obs.predicted_label}
                    onChange={(e) => setOverrideLabel({ ...overrideLabel, [obs.id]: e.target.value })}
                  >
                    {LABELS.map((l) => <option key={l} value={l}>{l}</option>)}
                  </select>
                  <input
                    placeholder="Agronomist review notes"
                    value={expertNotes[obs.id] || ""}
                    onChange={(e) => setExpertNotes({ ...expertNotes, [obs.id]: e.target.value })}
                  />
                  <div style={{ display: "flex", gap: "0.4rem" }}>
                    <button type="button" className="btn" onClick={() => handleReview(obs, "confirmed")}>Confirm</button>
                    <button type="button" className="btn btn-secondary" onClick={() => handleReview(obs, "overridden")}>Override</button>
                  </div>
                </div>
              ) : null}
            </div>
          ))}
        </section>

        <section className="card">
          <h2 style={{ marginTop: 0 }}>Treatment Reference Library</h2>
          <input placeholder="Filter by disease or active ingredient..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ marginBottom: "0.75rem" }} />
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
