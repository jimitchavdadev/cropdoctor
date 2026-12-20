import { useState } from "react";
import { login, register, setToken } from "../lib/api";
import type { User } from "../types/crop";

export function AuthPanel({ onAuth }: { onAuth: (u: User) => void }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState("grower");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      if (mode === "register") await register(email, fullName, password, role);
      const res = await login(email, password);
      setToken(res.access_token);
      onAuth(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Auth failed");
    }
  }

  return (
    <main className="shell" style={{ maxWidth: 460, marginTop: "3rem" }}>
      <section className="card">
        <h1 style={{ marginTop: 0 }}>CropDoctor Intelligence</h1>
        <p className="muted">PyTorch + OpenCV leaf pathology screening, expert review, and treatment guides.</p>
        {error ? <div role="alert" className="error-banner">{error}</div> : null}
        <form onSubmit={submit} style={{ display: "grid", gap: "0.75rem" }}>
          {mode === "register" ? (
            <>
              <div>
                <label htmlFor="cd-name">Full Name</label>
                <input id="cd-name" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
              </div>
              <div>
                <label htmlFor="cd-role">Role</label>
                <select id="cd-role" value={role} onChange={(e) => setRole(e.target.value)}>
                  <option value="grower">Grower</option>
                  <option value="agronomist">Agronomist</option>
                </select>
              </div>
            </>
          ) : null}
          <div>
            <label htmlFor="cd-email">Email</label>
            <input id="cd-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <label htmlFor="cd-pass">Password</label>
            <input id="cd-pass" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            <button className="btn" type="submit">{mode === "login" ? "Sign in" : "Register"}</button>
            <button type="button" className="btn btn-secondary" onClick={() => setMode(mode === "login" ? "register" : "login")}>
              {mode === "login" ? "Create account" : "Back to login"}
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => { setMode("login"); setEmail("agronomist@cropdoctor.org"); setPassword("AgronomistDemo2026!"); }}>
              Demo Agronomist
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => { setMode("login"); setEmail("grower@cropdoctor.org"); setPassword("GrowerDemo2026!"); }}>
              Demo Grower
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}
