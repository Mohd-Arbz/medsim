import { useState } from "react";
import Dashboard from "./components/Dashboard";
import ConsultationPage from "./components/ConsultationPage";
import InternLog from "./components/InternLog";
import EmergencyTrainer from "./components/EmergencyTrainer";
import MedicineChecker from "./components/MedicineChecker";

const NAV = [
  { id: "dashboard",    label: "Dashboard",         icon: "⊞",  dot: false },
  { id: "consultation", label: "AI Consultation",    icon: "🎤", dot: true  },
  { id: "emergency",    label: "Emergency Trainer",  icon: "⏱", dot: false },
  { id: "log",          label: "Intern Log",         icon: "📋", dot: false },
  { id: "medicines",    label: "Medicine Checker",   icon: "💊", dot: false },
];

export default function App() {
  const [page, setPage] = useState("dashboard");

  return (
    <div style={s.shell}>

      {/* ── Sidebar ── */}
      <aside style={s.sidebar}>

        {/* Logo */}
        <div style={s.logo}>
          <div style={s.logoMark}>M</div>
          <div>
            <div style={s.logoTitle}>MedSim</div>
            <div style={s.logoSub}>Dr. Aisha Patel · Year 3</div>
          </div>
        </div>

        {/* Nav links */}
        <nav style={s.nav}>
          {NAV.map((n) => (
            <button
              key={n.id}
              onClick={() => setPage(n.id)}
              style={{ ...s.navItem, ...(page === n.id ? s.navActive : {}) }}
            >
              <span style={s.navIcon}>{n.icon}</span>
              <span style={{ flex: 1 }}>{n.label}</span>
              {n.dot && <span style={s.dot} />}
            </button>
          ))}
        </nav>

        {/* Footer */}
        <div style={s.sideFooter}>
          <div style={s.footLabel}>Backend</div>
          <div style={s.footVal}>localhost:8000 ✓</div>
        </div>
      </aside>

      {/* ── Main content ── */}
      <main style={s.main}>
        {page === "dashboard"    && <Dashboard    onNavigate={setPage} />}
        {page === "consultation" && <ConsultationPage />}
        {page === "emergency"    && <EmergencyTrainer />}
        {page === "log"          && <InternLog />}
        {page === "medicines"    && <MedicineChecker />}
      </main>

    </div>
  );
}

const s = {
  shell:     { display: "flex", height: "100vh", overflow: "hidden" },
  sidebar:   { width: 220, background: "#0d1b2e", display: "flex", flexDirection: "column", flexShrink: 0 },
  logo:      { display: "flex", alignItems: "center", gap: 10, padding: "20px 18px 16px", borderBottom: "1px solid rgba(255,255,255,0.08)" },
  logoMark:  { width: 30, height: 30, borderRadius: 8, background: "#16a34a", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 700, fontSize: 15, flexShrink: 0 },
  logoTitle: { color: "#fff", fontWeight: 600, fontSize: 13 },
  logoSub:   { color: "rgba(255,255,255,0.4)", fontSize: 10, marginTop: 1 },
  nav:       { padding: "14px 10px", flex: 1, display: "flex", flexDirection: "column", gap: 2 },
  navItem:   { display: "flex", alignItems: "center", gap: 9, padding: "9px 10px", borderRadius: 8, background: "none", border: "none", color: "rgba(255,255,255,0.5)", fontSize: 13, cursor: "pointer", textAlign: "left", width: "100%", transition: "all .15s", fontFamily: "'DM Sans', sans-serif" },
  navActive: { background: "rgba(255,255,255,0.1)", color: "#fff" },
  navIcon:   { fontSize: 14, width: 18, textAlign: "center" },
  dot:       { width: 6, height: 6, borderRadius: "50%", background: "#22c55e", flexShrink: 0 },
  sideFooter:{ padding: "14px 18px", borderTop: "1px solid rgba(255,255,255,0.08)" },
  footLabel: { fontSize: 10, color: "rgba(255,255,255,0.3)", textTransform: "uppercase", letterSpacing: ".05em" },
  footVal:   { fontSize: 11, color: "rgba(255,255,255,0.5)", marginTop: 3, fontFamily: "monospace" },
  main:      { flex: 1, overflow: "auto" },
};