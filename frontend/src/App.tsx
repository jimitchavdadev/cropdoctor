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

  const loadAll = useCallback(async () => {
    if (!getToken()) return;
    const [obs, trt, trd] = await Promise.all([getObservations(), getTreatments(), getTrends()]);
    setObservations(obs);
    setTreatments(trt);
    setTrends(trd);
  }, []);

  useEffect(() => {
    if (!getToken()) return;
    getMe().then((u) => { setUser(u); return loadAll(); }).catch(() => setToken(null));
  }, [loadAll]);

  if (!user) return <AuthPanel onAuth={(u) => { setUser(u); loadAll(); }} />;

  return (
    <div className="shell">
      <header className="topbar">
        <div><strong>CropDoctor</strong> | Crop Health Intelligence</div>
        <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
          <span>{user.full_name} ({user.role})</span>
          <button type="button" className="btn btn-secondary" onClick={() => { setToken(null); setUser(null); }}>Sign out</button>
        </div>
      </header>
      <nav className="tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === "scan"} className="tab-btn" onClick={() => setTab("scan")}>Image Diagnosis</button>
        <button type="button" role="tab" aria-selected={tab === "review"} className="tab-btn" onClick={() => setTab("review")}>Expert Review & Treatments</button>
      </nav>
      {tab === "scan" ? (
        <DiagnosePanel observations={observations} onDiagnosed={() => loadAll()} />
      ) : (
        <ReviewAndLibraryPanel user={user} observations={observations} treatments={treatments} trends={trends} onUpdated={loadAll} />
      )}
    </div>
  );
}
