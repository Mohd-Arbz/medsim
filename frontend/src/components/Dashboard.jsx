const MODULES = [
  {
    id: "consultation",
    title: "AI Patient Consultation",
    desc: "Voice-based real-time consultation with a realistic AI patient persona.",
    tags: ["Deepgram STT", "Groq LLM", "ElevenLabs TTS", "MongoDB"],
    status: "Ready",
    statusColor: { bg: "#dcfce7", color: "#166534" },
    border: "#16a34a",
  },
  {
    id: "emergency",
    title: "Emergency Quick Trainer",
    desc: "Timed 30–60 second high-pressure emergency scenarios.",
    tags: ["Timer", "Scenarios", "Scoring"],
    status: "Pending",
    statusColor: { bg: "#f1f5f9", color: "#475569" },
    border: "#e8eaf0",
  },
  {
    id: "log",
    title: "Intern Log",
    desc: "Records student decisions, feedback, and learning points per session.",
    tags: ["MongoDB", "Evaluation", "Reports"],
    status: "Pending",
    statusColor: { bg: "#f1f5f9", color: "#475569" },
    border: "#e8eaf0",
  },
  {
    id: "medicines",
    title: "Medicine Safety Checker",
    desc: "Dosage guidance and drug-drug interaction alerts.",
    tags: ["Drug DB", "Interaction Alerts"],
    status: "Pending",
    statusColor: { bg: "#f1f5f9", color: "#475569" },
    border: "#e8eaf0",
  },
];

const SESSIONS = [
  { name: "John Mitchell, 45M", condition: "Chest pain",     duration: "12 min", score: "81%", status: "Complete",    statusColor: { bg: "#dcfce7", color: "#166534" } },
  { name: "Maria Chen, 62F",    condition: "Dyspnea",        duration: "9 min",  score: "68%", status: "Complete",    statusColor: { bg: "#dcfce7", color: "#166534" } },
  { name: "Ravi Kumar, 34M",    condition: "Abdominal pain", duration: "—",      score: "—",   status: "In progress", statusColor: { bg: "#fef9c3", color: "#854d0e" } },
];

export default function Dashboard({ onNavigate }) {
  return (
    <div style={s.page}>

      {/* Header */}
      <div style={s.header}>
        <div>
          <div style={s.title}>Dashboard</div>
          <div style={s.sub}>Welcome back · Saturday, 26 April 2026</div>
        </div>
        <button style={s.btnPrimary} onClick={() => onNavigate("consultation")}>
          + New session
        </button>
      </div>

      {/* Stats */}
      <div style={s.statsRow}>
        {[
          { label: "Sessions today",    value: "3"      },
          { label: "Average score",     value: "74%"    },
          { label: "Patients consulted",value: "12"     },
          { label: "Practice streak",   value: "5 days" },
        ].map((stat) => (
          <div key={stat.label} style={s.statCard}>
            <div style={s.statLabel}>{stat.label}</div>
            <div style={s.statValue}>{stat.value}</div>
          </div>
        ))}
      </div>

      {/* Modules */}
      <div style={s.sectionTitle}>Modules</div>
      <div style={s.moduleGrid}>
        {MODULES.map((m) => (
          <div
            key={m.id}
            style={{ ...s.moduleCard, borderLeftColor: m.border, borderLeftWidth: m.id === "consultation" ? 3 : 1 }}
            onClick={() => onNavigate(m.id)}
          >
            <div style={s.moduleTop}>
              <div style={s.moduleTitle}>{m.title}</div>
              <span style={{ ...s.badge, ...m.statusColor }}>{m.status}</span>
            </div>
            <div style={s.moduleDesc}>{m.desc}</div>
            <div style={s.tagRow}>
              {m.tags.map((t) => <span key={t} style={s.tag}>{t}</span>)}
            </div>
          </div>
        ))}
      </div>

      {/* Recent sessions */}
      <div style={s.sectionTitle}>Recent sessions</div>
      <div style={s.tableCard}>
        <table style={s.table}>
          <thead>
            <tr>
              {["Patient", "Condition", "Duration", "Score", "Status"].map((h) => (
                <th key={h} style={s.th}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {SESSIONS.map((row, i) => (
              <tr key={i}>
                <td style={s.td}>{row.name}</td>
                <td style={s.td}>{row.condition}</td>
                <td style={s.td}>{row.duration}</td>
                <td style={s.td}>{row.score}</td>
                <td style={s.td}>
                  <span style={{ ...s.badge, ...row.statusColor }}>{row.status}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

    </div>
  );
}

const s = {
  page:        { padding: "28px 32px", fontFamily: "'DM Sans', sans-serif" },
  header:      { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 22 },
  title:       { fontSize: 22, fontWeight: 600, color: "#0d1b2e" },
  sub:         { fontSize: 12, color: "#8892a4", marginTop: 2 },
  btnPrimary:  { background: "#16a34a", color: "#fff", border: "none", borderRadius: 8, padding: "9px 18px", fontSize: 13, fontWeight: 500, cursor: "pointer", fontFamily: "'DM Sans', sans-serif" },
  statsRow:    { display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 12, marginBottom: 24 },
  statCard:    { background: "#fff", border: "1px solid #e8eaf0", borderRadius: 10, padding: "14px 18px" },
  statLabel:   { fontSize: 11, color: "#8892a4", marginBottom: 6 },
  statValue:   { fontSize: 24, fontWeight: 600, color: "#0d1b2e" },
  sectionTitle:{ fontSize: 11, fontWeight: 600, color: "#8892a4", textTransform: "uppercase", letterSpacing: ".06em", marginBottom: 12 },
  moduleGrid:  { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 24 },
  moduleCard:  { background: "#fff", border: "1px solid #e8eaf0", borderLeft: "1px solid #e8eaf0", borderRadius: 10, padding: 16, cursor: "pointer", transition: "box-shadow .15s" },
  moduleTop:   { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
  moduleTitle: { fontSize: 13, fontWeight: 600, color: "#0d1b2e" },
  moduleDesc:  { fontSize: 12, color: "#8892a4", lineHeight: 1.55 },
  tagRow:      { display: "flex", gap: 5, marginTop: 10, flexWrap: "wrap" },
  tag:         { background: "#f1f5f9", color: "#475569", borderRadius: 20, padding: "2px 8px", fontSize: 10 },
  badge:       { display: "inline-block", borderRadius: 20, padding: "3px 9px", fontSize: 11, fontWeight: 500 },
  tableCard:   { background: "#fff", border: "1px solid #e8eaf0", borderRadius: 10, overflow: "hidden" },
  table:       { width: "100%", borderCollapse: "collapse", fontSize: 13 },
  th:          { textAlign: "left", fontWeight: 500, fontSize: 11, color: "#8892a4", padding: "10px 14px", borderBottom: "1px solid #e8eaf0", textTransform: "uppercase", letterSpacing: ".04em" },
  td:          { padding: "11px 14px", borderBottom: "1px solid #f8fafc", color: "#1a1a2e" },
};