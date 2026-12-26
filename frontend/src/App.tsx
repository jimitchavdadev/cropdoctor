import { useCallback, useEffect, useState } from "react";
import { AuthPanel } from "./components/AuthPanel";
import { DiagnosePanel } from "./components/DiagnosePanel";
import { ReviewAndLibraryPanel } from "./components/ReviewAndLibraryPanel";
import { getMe, getObservations, getToken, getTreatments, getTrends, setToken } from "./lib/api";
import type { Observation, TreatmentGuide, TrendSummary, User } from "./types/crop";

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [tab, setTab] = useState<"scan" | "review">("scan");
  const [observations, setObservations] = useState<Observation[]>([]);
  const [treatments, setTreatments] = useState<TreatmentGuide[]>([]);
  const [trends, setTrends] = useState<TrendSummary | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const loadAll = useCallback(async () => {
    if (!getToken()) return;
    setError("");
    setLoading(true);
    try {
      const [obs, trt, trd] = await Promise.all([getObservations(), getTreatments(), getTrends()]);
      setObservations(obs);
      setTreatments(trt);
      setTrends(trd);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load diagnostic workspace");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!getToken()) return;
    getMe()
      .then((u) => {
        setUser(u);
        return loadAll();
      })
      .catch(() => setToken(null));
  }, [loadAll]);

  function handleSignOut() {
    setToken(null);
    setUser(null);
    setObservations([]);
    setTreatments([]);
    setTrends(null);
    setTab("scan");
    setError("");
  }

  if (!user) return <AuthPanel onAuth={(u) => { setUser(u); void loadAll(); }} />;

  return (
    <div className="shell">
      <header className="topbar">
        <div><strong>CropDoctor</strong> | Crop Health Intelligence</div>
        <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
          <span>{user.full_name} ({user.role})</span>
          <button type="button" className="btn btn-secondary" onClick={handleSignOut}>Sign out</button>
        </div>
      </header>
      {error ? <div role="alert" className="error-banner">{error}</div> : null}
      <nav className="tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === "scan"} className="tab-btn" onClick={() => setTab("scan")}>Image Diagnosis</button>
        <button type="button" role="tab" aria-selected={tab === "review"} className="tab-btn" onClick={() => setTab("review")}>Expert Review & Treatments</button>
      </nav>
      {loading && observations.length === 0 ? <p className="muted">Loading workspace...</p> : null}
      {tab === "scan" ? (
        <DiagnosePanel observations={observations} onDiagnosed={() => void loadAll()} />
      ) : (
        <ReviewAndLibraryPanel user={user} observations={observations} treatments={treatments} trends={trends} onUpdated={() => void loadAll()} />
      )}
    </div>
  );
}
