import { useState, useEffect } from "react";
import { fetchSessions, scoreSession } from "../api";

export default function InternLog() {
  const [sessions, setSessions] = useState([]);
  const [sel,      setSel]      = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [scoring,  setScoring]  = useState(false);
  const [error,    setError]    = useState(null);

  // Load sessions from MongoDB on page open
  useEffect(() => {
    fetchSessions()
      .then((data) => {
        setSessions(data);
        if (data.length > 0) setSel(data[0]);
        setLoading(false);
      })
      .catch(() => {
        setError("Could not load sessions. Is the backend running?");
        setLoading(false);
      });
  }, []);

  const handleScore = async (sessionId) => {
    setScoring(true);
    try {
      const result = await scoreSession(sessionId);
      // Update session in local state with new score
      const updated = sessions.map((s) =>
        s.session_id === sessionId ? { ...s, score: result } : s
      );
      setSessions(updated);
      setSel((prev) => ({ ...prev, score: result }));
    } catch {
      alert("Scoring failed — make sure the session has enough messages.");
    } finally {
      setScoring(false);
    }
  };

  const pctColor = (p) =>
    p >= 75 ? { bg: "#dcfce7", color: "#166534" }
  : p >= 60 ? { bg: "#fef9c3", color: "#854d0e" }
  :           { bg: "#fee2e2", color: "#991b1b" };

  const pct = (session) =>
    session?.score
      ? Math.round((session.score.total / 80) * 100)
      : null;

  if (loading) return <div style={s.center}>Loading sessions...</div>;
  if (error)   return <div style={{ ...s.center, color: "#dc2626" }}>{error}</div>;

  return (
    <div style={s.page}>

      {/* ── Session list ── */}
      <div style={s.list}>
        <div style={s.listTitle}>Session history</div>

        {sessions.length === 0 && (
          <div style={s.empty}>
            No sessions yet.<br />Run a consultation first!
          </div>
        )}

        {sessions.map((session) => {
          const p = pct(session);
          const c = p ? pctColor(p) : { bg: "#f1f5f9", color: "#475569" };
          return (
            <div
              key={session.session_id}
              onClick={() => setSel(session)}
              style={{
                ...s.sessionCard,
                ...(sel?.session_id === session.session_id ? s.sessionActive : {}),
              }}
            >
              <div style={s.sessionTop}>
                <span style={s.sessionName}>
                  {session.patient_name || "John Mitchell"}
                </span>
                <span style={{ ...s.badge, background: c.bg, color: c.color }}>
                  {p ? `${p}%` : "Unscored"}
                </span>
              </div>
              <div style={s.sessionMeta}>
                {session.condition || "Chest pain"} ·{" "}
                {session.messages?.length ?? 0} messages ·{" "}
                {session.created_at
                  ? new Date(session.created_at).toLocaleString()
                  : ""}
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Detail panel ── */}
      <div style={s.detail}>
        {!sel ? (
          <div style={s.center}>Select a session to review</div>
        ) : (
          <>
            <div style={s.detailHeader}>
              <div>
                <div style={s.detailTitle}>
                  {sel.patient_name || "John Mitchell"} · {sel.condition || "Chest pain"}
                </div>
                <div style={s.detailSub}>
                  Session {sel.session_id?.slice(-8)} ·{" "}
                  {sel.messages?.length ?? 0} messages
                </div>
              </div>
              {!sel.score && (
                <button
                  style={{ ...s.scoreBtn, opacity: scoring ? 0.7 : 1 }}
                  onClick={() => handleScore(sel.session_id)}
                  disabled={scoring}
                >
                  {scoring ? "⏳ Scoring..." : "✨ Generate AI score"}
                </button>
              )}
            </div>

            {/* Score card */}
            {sel.score && (() => {
              const p = Math.round((sel.score.total / 80) * 100);
              const c = pctColor(p);
              return (
                <div style={s.card}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                    <div style={s.sectionTitle}>Scoring breakdown</div>
                    <span style={{ ...s.badge, background: c.bg, color: c.color, fontSize: 13, padding: "4px 12px" }}>
                      {p}% · {sel.score.total}/80
                    </span>
                  </div>

                  {Object.entries(sel.score.scores).map(([key, val]) => (
                    <div key={key}>
                      <div style={s.scoreRow}>
                        <span style={s.scoreKey}>{key.replace(/_/g, " ")}</span>
                        <span style={{
                          fontWeight: 600,
                          color: val.score >= 15 ? "#16a34a"
                               : val.score >= 10 ? "#d97706" : "#dc2626"
                        }}>
                          {val.score} / 20
                        </span>
                      </div>
                      <div style={s.scoreFeedback}>{val.feedback}</div>
                    </div>
                  ))}

                  <div style={s.totalRow}>
                    <span>Total</span>
                    <span>{sel.score.total} / 80</span>
                  </div>

                  <div style={s.feedbackBox}>
                    {sel.score.overall_feedback}
                  </div>
                </div>
              );
            })()}

            {/* Transcript */}
            <div style={{ ...s.card, marginTop: 12 }}>
              <div style={s.sectionTitle}>Consultation transcript</div>
              {(!sel.messages || sel.messages.length === 0) ? (
                <div style={s.empty}>No messages in this session.</div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 10, maxHeight: 380, overflowY: "auto" }}>
                  {sel.messages.map((m, i) => (
                    <div key={i} style={m.role === "user" ? s.rowRight : s.rowLeft}>
                      <div style={s.speakerLabel}>
                        {m.role === "user" ? "You (Student)" : "John (Patient)"}
                      </div>
                      <div style={m.role === "user" ? s.bubbleUser : s.bubbleAI}>
                        {m.content}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

const s = {
  page:         { display: "flex", height: "100vh", fontFamily: "'DM Sans', sans-serif", overflow: "hidden" },
  list:         { width: 270, borderRight: "1px solid #e8eaf0", padding: "20px 16px", overflowY: "auto", background: "#fff", flexShrink: 0 },
  listTitle:    { fontSize: 11, fontWeight: 600, color: "#8892a4", textTransform: "uppercase", letterSpacing: ".06em", marginBottom: 12 },
  sessionCard:  { padding: "12px 14px", borderRadius: 8, border: "1px solid #e8eaf0", marginBottom: 8, cursor: "pointer" },
  sessionActive:{ borderColor: "#16a34a", borderLeft: "3px solid #16a34a", paddingLeft: 11 },
  sessionTop:   { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 },
  sessionName:  { fontSize: 13, fontWeight: 600, color: "#0d1b2e" },
  sessionMeta:  { fontSize: 11, color: "#8892a4", lineHeight: 1.5 },
  badge:        { display: "inline-block", borderRadius: 20, padding: "3px 9px", fontSize: 11, fontWeight: 500 },
  detail:       { flex: 1, padding: "24px 28px", overflowY: "auto", background: "#f4f5f7" },
  detailHeader: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 },
  detailTitle:  { fontSize: 18, fontWeight: 600, color: "#0d1b2e" },
  detailSub:    { fontSize: 12, color: "#8892a4", marginTop: 3 },
  scoreBtn:     { background: "#16a34a", color: "#fff", border: "none", borderRadius: 8, padding: "9px 16px", fontSize: 13, fontWeight: 500, cursor: "pointer", fontFamily: "'DM Sans', sans-serif", flexShrink: 0 },
  card:         { background: "#fff", border: "1px solid #e8eaf0", borderRadius: 10, padding: "18px 20px" },
  sectionTitle: { fontSize: 11, fontWeight: 600, color: "#8892a4", textTransform: "uppercase", letterSpacing: ".06em", marginBottom: 12 },
  scoreRow:     { display: "flex", justifyContent: "space-between", fontSize: 13, padding: "8px 0 2px", borderBottom: "1px solid #f8fafc" },
  scoreKey:     { color: "#0d1b2e", textTransform: "capitalize" },
  scoreFeedback:{ fontSize: 11, color: "#8892a4", padding: "4px 0 8px", lineHeight: 1.5 },
  totalRow:     { display: "flex", justifyContent: "space-between", fontSize: 14, fontWeight: 600, paddingTop: 10, color: "#0d1b2e", marginTop: 4, borderTop: "1px solid #e8eaf0" },
  feedbackBox:  { background: "#f0fdf4", border: "1px solid #86efac", borderRadius: 8, padding: "12px 14px", fontSize: 13, color: "#166534", lineHeight: 1.65, marginTop: 14 },
  rowRight:     { display: "flex", flexDirection: "column", alignItems: "flex-end" },
  rowLeft:      { display: "flex", flexDirection: "column", alignItems: "flex-start" },
  speakerLabel: { fontSize: 10, color: "#8892a4", marginBottom: 3 },
  bubbleUser:   { background: "#f8fafc", border: "1px solid #e8eaf0", borderRadius: "12px 12px 4px 12px", padding: "9px 13px", fontSize: 13, maxWidth: "75%", color: "#1e293b", lineHeight: 1.55 },
  bubbleAI:     { background: "#f0fdf4", borderRadius: "12px 12px 12px 4px", padding: "9px 13px", fontSize: 13, maxWidth: "75%", color: "#14532d", lineHeight: 1.55 },
  empty:        { fontSize: 13, color: "#8892a4", textAlign: "center", padding: "20px 0", lineHeight: 1.8 },
  center:       { display: "flex", alignItems: "center", justifyContent: "center", height: "100%", fontSize: 14, color: "#8892a4" },
};