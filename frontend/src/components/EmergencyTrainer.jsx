import { useState, useEffect, useRef } from "react";
import { fetchEmergencyScenarios, submitEmergencyScore } from "../api";

const VITAL_COLORS = { red: "#dc2626", yellow: "#d97706", normal: "#0d1b2e" };
const DIFF_COLORS  = {
  Easy:   { bg: "#dcfce7", color: "#166534" },
  Medium: { bg: "#fef9c3", color: "#854d0e" },
  Hard:   { bg: "#fee2e2", color: "#991b1b" },
};

export default function EmergencyTrainer() {
  const [scenarios,  setScenarios]  = useState([]);
  const [active,     setActive]     = useState(null);   // current scenario
  const [phase,      setPhase]      = useState("list"); // list | running | result
  const [selected,   setSelected]   = useState([]);     // chosen action IDs
  const [timeLeft,   setTimeLeft]   = useState(60);
  const [timeTaken,  setTimeTaken]  = useState(0);
  const [result,     setResult]     = useState(null);
  const [loading,    setLoading]    = useState(true);
  const timerRef                    = useRef(null);

  useEffect(() => {
    fetchEmergencyScenarios()
      .then((data) => { setScenarios(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  // Timer
  useEffect(() => {
    if (phase !== "running") return;
    timerRef.current = setInterval(() => {
      setTimeLeft((p) => {
        if (p <= 1) { clearInterval(timerRef.current); handleSubmit(true); return 0; }
        return p - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [phase]);

  const startScenario = (sc) => {
    setActive(sc);
    setSelected([]);
    setTimeLeft(sc.time_limit);
    setResult(null);
    setPhase("running");
  };

  const toggleAction = (id) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (autoSubmit = false) => {
    clearInterval(timerRef.current);
    const taken = active.time_limit - timeLeft;
    setTimeTaken(taken);
    setPhase("submitting");
    try {
      const res = await submitEmergencyScore(active.id, selected, taken);
      setResult(res);
      setPhase("result");
    } catch {
      alert("Could not submit. Try again.");
      setPhase("running");
    }
  };

  const mins = String(Math.floor(timeLeft / 60)).padStart(2, "0");
  const secs = String(timeLeft % 60).padStart(2, "0");
  const pct  = active ? Math.round((timeLeft / active.time_limit) * 100) : 100;

  // ── SCREEN: Scenario list ──
  if (phase === "list") {
    return (
      <div style={s.page}>
        <div style={s.pageHeader}>
          <div style={s.title}>Emergency Quick Response Trainer</div>
          <div style={s.sub}>Choose a scenario and make the right decisions under pressure</div>
        </div>
        {loading && <div style={s.loading}>Loading scenarios...</div>}
        <div style={s.scList}>
          {scenarios.map((sc) => {
            const dc = DIFF_COLORS[sc.difficulty] || DIFF_COLORS.Medium;
            return (
              <div key={sc.id} style={s.scCard}>
                <div style={s.scCardTop}>
                  <div style={{ flex: 1 }}>
                    <div style={s.scTitle}>{sc.title}</div>
                    <div style={s.scDesc}>{sc.description}</div>
                  </div>
                  <div style={{ flexShrink: 0, textAlign: "right" }}>
                    <span style={{ ...s.badge, background: dc.bg, color: dc.color }}>{sc.difficulty}</span>
                    <div style={{ marginTop: 6 }}>
                      <span style={s.tagChip}>{sc.tag}</span>
                    </div>
                  </div>
                </div>
                <div style={s.vitalsRow}>
                  {Object.entries(sc.vitals).map(([k, v]) => (
                    <div key={k} style={s.vitalMini}>
                      <div style={s.vitalMiniLabel}>{k.toUpperCase()}</div>
                      <div style={{ ...s.vitalMiniVal, color: VITAL_COLORS[sc.vitals_colors[k]] || "#0d1b2e" }}>{v}</div>
                    </div>
                  ))}
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 14 }}>
                  <div style={s.timeLimit}>⏱ {sc.time_limit}s time limit</div>
                  <button style={s.startBtn} onClick={() => startScenario(sc)}>
                    Start scenario →
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ── SCREEN: Result ──
  if (phase === "result" && result) {
    const pctScore = result.percentage;
    const scoreColor = pctScore >= 70 ? "#16a34a" : pctScore >= 40 ? "#d97706" : "#dc2626";
    return (
      <div style={s.page}>
        <div style={s.pageHeader}>
          <div style={s.title}>Scenario result</div>
          <div style={s.sub}>{active.title}</div>
        </div>
        <div style={s.resultGrid}>
          <div style={s.resultLeft}>
            {/* Score card */}
            <div style={s.card}>
              <div style={{ textAlign: "center", padding: "10px 0 16px" }}>
                <div style={{ fontSize: 56, fontWeight: 700, color: scoreColor }}>{pctScore}%</div>
                <div style={{ fontSize: 14, color: "#8892a4", marginTop: 4 }}>
                  {result.score} / {result.max_score} points
                  {result.time_bonus > 0 && <span style={{ color: "#16a34a" }}> (+{result.time_bonus} time bonus!)</span>}
                </div>
              </div>
              <div style={s.explanationBox}>{result.explanation}</div>
            </div>

            {/* Action review */}
            <div style={{ ...s.card, marginTop: 12 }}>
              <div style={s.sectionTitle}>Action review</div>
              {active.actions.map((a) => {
                const wasSelected = selected.includes(a.id);
                const isCorrect   = result.correct_chosen.includes(a.id);
                const isWrong     = result.incorrect_chosen.includes(a.id);
                const isMissed    = result.missed_correct.includes(a.id);
                let style = s.reviewItem;
                let icon  = "○";
                if (isCorrect) { style = { ...s.reviewItem, ...s.reviewCorrect }; icon = "✓"; }
                if (isWrong)   { style = { ...s.reviewItem, ...s.reviewWrong   }; icon = "✕"; }
                if (isMissed)  { style = { ...s.reviewItem, ...s.reviewMissed  }; icon = "!"; }
                return (
                  <div key={a.id} style={style}>
                    <span style={{ fontWeight: 700, marginRight: 8 }}>{icon}</span>
                    {a.text}
                    {isMissed && <span style={{ fontSize: 11, marginLeft: 8, opacity: .8 }}>(you missed this)</span>}
                  </div>
                );
              })}
            </div>
          </div>

          <div style={s.resultRight}>
            <div style={s.card}>
              <div style={s.sectionTitle}>Stats</div>
              <Stat label="Time taken"     value={`${timeTaken}s of ${active.time_limit}s`} />
              <Stat label="Correct actions" value={`${result.correct_chosen.length} / ${result.correct_chosen.length + result.missed_correct.length}`} />
              <Stat label="Wrong actions"   value={result.incorrect_chosen.length} />
              <Stat label="Time bonus"      value={result.time_bonus > 0 ? `+${result.time_bonus} pts ✓` : "None"} />
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
              <button style={{ ...s.startBtn, flex: 1 }} onClick={() => startScenario(active)}>
                Retry scenario
              </button>
              <button style={{ ...s.startBtn, flex: 1, background: "#0d1b2e" }} onClick={() => setPhase("list")}>
                All scenarios
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── SCREEN: Running scenario ──
  return (
    <div style={s.page}>
      <div style={s.pageHeader}>
        <div style={s.title}>{active.title}</div>
        <div style={s.sub}>{active.tag}</div>
      </div>
      <div style={s.runGrid}>
        {/* Left */}
        <div>
          <div style={s.card}>
            <div style={s.sectionTitle}>Scenario</div>
            <div style={s.scenarioDesc}>{active.description}</div>
            <hr style={s.hr} />
            <div style={s.sectionTitle}>Vital signs</div>
            <div style={s.vitalsGrid}>
              {Object.entries(active.vitals).map(([k, v]) => (
                <div key={k} style={s.vitalBox}>
                  <div style={s.vitalLabel}>{k.toUpperCase()}</div>
                  <div style={{ ...s.vitalValue, color: VITAL_COLORS[active.vitals_colors[k]] || "#0d1b2e" }}>{v}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right */}
        <div>
          <div style={{ ...s.card, textAlign: "center", marginBottom: 12 }}>
            <div style={s.sectionTitle}>Time remaining</div>
            <div style={{ fontFamily: "monospace", fontSize: 52, fontWeight: 600, color: pct > 50 ? "#0d1b2e" : pct > 25 ? "#d97706" : "#dc2626", padding: "10px 0 6px" }}>
              {mins}:{secs}
            </div>
            <div style={s.progressBg}>
              <div style={{ ...s.progressFill, width: `${pct}%`, background: pct > 50 ? "#16a34a" : pct > 25 ? "#d97706" : "#dc2626" }} />
            </div>
          </div>

          <div style={s.card}>
            <div style={s.sectionTitle}>
              Select all correct immediate actions ({selected.length} selected)
            </div>
            {active.actions.map((a) => (
              <button
                key={a.id}
                onClick={() => toggleAction(a.id)}
                style={{
                  ...s.actionItem,
                  ...(selected.includes(a.id) ? s.actionSelected : {}),
                  marginBottom: 6,
                }}
              >
                <span style={{ marginRight: 8 }}>{selected.includes(a.id) ? "☑" : "☐"}</span>
                {a.text}
              </button>
            ))}
            <button
              style={{ ...s.startBtn, width: "100%", marginTop: 10 }}
              onClick={() => handleSubmit(false)}
              disabled={selected.length === 0}
            >
              {phase === "submitting" ? "Submitting..." : "Submit answers →"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, padding: "8px 0", borderBottom: "1px solid #f8fafc" }}>
      <span style={{ color: "#8892a4" }}>{label}</span>
      <span style={{ fontWeight: 600, color: "#0d1b2e" }}>{value}</span>
    </div>
  );
}

const s = {
  page:          { padding: "28px 32px", overflowY: "auto", height: "100vh", fontFamily: "'DM Sans', sans-serif" },
  pageHeader:    { marginBottom: 24 },
  title:         { fontSize: 22, fontWeight: 600, color: "#0d1b2e" },
  sub:           { fontSize: 12, color: "#8892a4", marginTop: 3 },
  loading:       { color: "#8892a4", fontSize: 14, textAlign: "center", marginTop: 40 },
  scList:        { display: "flex", flexDirection: "column", gap: 14 },
  scCard:        { background: "#fff", border: "1px solid #e8eaf0", borderRadius: 12, padding: "20px 22px" },
  scCardTop:     { display: "flex", gap: 16, marginBottom: 14 },
  scTitle:       { fontSize: 15, fontWeight: 600, color: "#0d1b2e", marginBottom: 6 },
  scDesc:        { fontSize: 13, color: "#475569", lineHeight: 1.6 },
  badge:         { borderRadius: 20, padding: "3px 10px", fontSize: 11, fontWeight: 500, display: "inline-block" },
  tagChip:       { background: "#f1f5f9", color: "#475569", borderRadius: 20, padding: "3px 10px", fontSize: 11 },
  vitalsRow:     { display: "flex", gap: 10 },
  vitalMini:     { background: "#f8fafc", border: "1px solid #e8eaf0", borderRadius: 8, padding: "8px 12px", flex: 1, textAlign: "center" },
  vitalMiniLabel:{ fontSize: 10, color: "#8892a4", marginBottom: 2 },
  vitalMiniVal:  { fontSize: 13, fontWeight: 600 },
  timeLimit:     { fontSize: 12, color: "#8892a4" },
  startBtn:      { background: "#16a34a", color: "#fff", border: "none", borderRadius: 8, padding: "9px 18px", fontSize: 13, fontWeight: 500, cursor: "pointer", fontFamily: "'DM Sans', sans-serif" },
  runGrid:       { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 },
  resultGrid:    { display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 14 },
  resultLeft:    {},
  resultRight:   {},
  card:          { background: "#fff", border: "1px solid #e8eaf0", borderRadius: 10, padding: "18px 20px" },
  sectionTitle:  { fontSize: 11, fontWeight: 600, color: "#8892a4", textTransform: "uppercase", letterSpacing: ".06em", marginBottom: 12 },
  scenarioDesc:  { fontSize: 13, color: "#475569", lineHeight: 1.65 },
  hr:            { border: "none", borderTop: "1px solid #f1f5f9", margin: "14px 0" },
  vitalsGrid:    { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 },
  vitalBox:      { background: "#f8fafc", border: "1px solid #e8eaf0", borderRadius: 8, padding: "10px 12px", textAlign: "center" },
  vitalLabel:    { fontSize: 10, color: "#8892a4", textTransform: "uppercase", letterSpacing: ".04em", marginBottom: 4 },
  vitalValue:    { fontSize: 18, fontWeight: 600 },
  progressBg:    { height: 6, background: "#f1f5f9", borderRadius: 3, overflow: "hidden" },
  progressFill:  { height: "100%", borderRadius: 3, transition: "width .5s, background .5s" },
  actionItem:    { display: "block", width: "100%", padding: "10px 14px", borderRadius: 8, border: "1px solid #e8eaf0", background: "#fff", fontSize: 13, color: "#1a1a2e", textAlign: "left", cursor: "pointer", fontFamily: "'DM Sans', sans-serif", transition: "all .1s" },
  actionSelected:{ borderColor: "#1d4ed8", background: "#eff6ff", color: "#1d4ed8" },
  explanationBox:{ background: "#f0fdf4", border: "1px solid #86efac", borderRadius: 8, padding: "12px 14px", fontSize: 13, color: "#166534", lineHeight: 1.65 },
  reviewItem:    { padding: "9px 12px", borderRadius: 8, fontSize: 13, marginBottom: 6, background: "#f8fafc", color: "#475569" },
  reviewCorrect: { background: "#f0fdf4", color: "#166534" },
  reviewWrong:   { background: "#fef2f2", color: "#991b1b" },
  reviewMissed:  { background: "#fffbeb", color: "#854d0e" },
};