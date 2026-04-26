import { useState, useRef, useEffect } from "react";
import { sendChat } from "../api";

const DIFFICULTY_COLORS = {
  Easy:   { bg: "#dcfce7", color: "#166534" },
  Medium: { bg: "#fef9c3", color: "#854d0e" },
  Hard:   { bg: "#fee2e2", color: "#991b1b" },
};

// ── Browser TTS — speaks text aloud ──
function speakBrowser(text) {
  window.speechSynthesis.cancel();
  const utt  = new SpeechSynthesisUtterance(text);
  utt.lang   = "en-GB";
  utt.rate   = 0.95;
  utt.pitch  = 1.0;

  // Pick a good voice if available
  const voices = window.speechSynthesis.getVoices();
  const preferred = voices.find(
    (v) => v.lang === "en-GB" || v.lang === "en-US"
  );
  if (preferred) utt.voice = preferred;

  window.speechSynthesis.speak(utt);
}

export default function ConsultationPage() {
  const [scenarios,  setScenarios]  = useState([]);
  const [selected,   setSelected]   = useState(null);  // chosen scenario
  const [started,    setStarted]    = useState(false); // session started?
  const [history,    setHistory]    = useState([]);
  const [listening,  setListening]  = useState(false);
  const [loading,    setLoading]    = useState(false);
  const [status,     setStatus]     = useState("Click mic to speak");
  const [error,      setError]      = useState(null);
  const [sessionId]                 = useState("session_" + Date.now());
  const recognitionRef              = useRef(null);
  const bottomRef                   = useRef(null);

  // Load scenarios from backend
  useEffect(() => {
    fetch("http://localhost:8000/scenarios")
      .then((r) => r.json())
      .then((data) => { setScenarios(data); setSelected(data[0]); })
      .catch(() => setError("Could not load scenarios. Is the backend running?"));
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [history]);

  // ── Send message to backend ──
  const sendMessage = async (userText) => {
    if (!userText.trim()) return;
    setError(null);

    const updated = [...history, { role: "user", content: userText }];
    setHistory(updated);
    setLoading(true);
    setStatus("Patient is thinking...");

    try {
      const data  = await sendChat(sessionId, userText, history, selected.id);
      const reply = data.reply;

      setHistory([...updated, { role: "assistant", content: reply }]);
      setStatus("Patient is speaking...");

      // Speak the reply using browser TTS
      speakBrowser(reply);

      // Wait for speech to finish
      await new Promise((resolve) => {
        const check = setInterval(() => {
          if (!window.speechSynthesis.speaking) {
            clearInterval(check);
            resolve();
          }
        }, 200);
      });

      setStatus("Click mic to speak");
    } catch (err) {
      console.error(err);
      setError("Something went wrong. Is your backend running on port 8000?");
      setStatus("Click mic to speak");
    } finally {
      setLoading(false);
    }
  };

  // ── Mic ──
  const startListening = () => {
    if (loading) return;
    window.speechSynthesis.cancel(); // stop patient speaking if mic pressed
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { alert("Please use Chrome browser."); return; }

    const recognition        = new SR();
    recognition.lang         = "en-US";
    recognition.interimResults = false;
    recognitionRef.current   = recognition;

    recognition.onstart  = () => { setListening(true); setStatus("Listening..."); };
    recognition.onresult = (e) => sendMessage(e.results[0][0].transcript);
    recognition.onend    = () => setListening(false);
    recognition.onerror  = () => { setListening(false); setStatus("Mic error — try again"); };
    recognition.start();
  };

  const stopListening = () => { recognitionRef.current?.stop(); };

  const endSession = () => {
    if (window.confirm("End this session? It has been saved to your Intern Log.")) {
      setHistory([]); setStarted(false); setStatus("Click mic to speak"); setError(null);
    }
  };

  // ── SCREEN 1: Scenario selector ──
  if (!started) {
    return (
      <div style={s.selectorPage}>
        <div style={s.selectorHeader}>
          <div style={s.selectorTitle}>Choose a Patient Scenario</div>
          <div style={s.selectorSub}>Select the patient you want to practise consulting with</div>
        </div>

        {error && <div style={s.errorBanner}>{error}</div>}

        {scenarios.length === 0 && !error && (
          <div style={s.loading}>Loading scenarios...</div>
        )}

        <div style={s.scenarioGrid}>
          {scenarios.map((sc) => {
            const dc = DIFFICULTY_COLORS[sc.difficulty] || DIFFICULTY_COLORS.Medium;
            const isChosen = selected?.id === sc.id;
            return (
              <div
                key={sc.id}
                onClick={() => setSelected(sc)}
                style={{
                  ...s.scenarioCard,
                  borderColor:  isChosen ? "#16a34a" : "#e8eaf0",
                  borderWidth:  isChosen ? 2 : 1,
                  background:   isChosen ? "#f0fdf4" : "#fff",
                }}
              >
                {/* Top row */}
                <div style={s.scTop}>
                  <div style={s.scAvatar}>
                    {sc.name.split(" ").map((n) => n[0]).join("")}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={s.scName}>{sc.name}</div>
                    <div style={s.scMeta}>{sc.age} yrs · {sc.gender}</div>
                  </div>
                  <span style={{ ...s.scBadge, background: dc.bg, color: dc.color }}>
                    {sc.difficulty}
                  </span>
                </div>

                {/* Condition */}
                <div style={s.scCondition}>{sc.condition}</div>
                <div style={s.scSummary}>{sc.summary}</div>

                {/* Tags */}
                <div style={s.tagRow}>
                  {sc.tags.map((t) => (
                    <span key={t} style={s.tag}>{t}</span>
                  ))}
                </div>

                {/* Duration */}
                <div style={s.scDuration}>⏱ Duration: {sc.duration}</div>

                {isChosen && (
                  <div style={s.selectedTick}>✓ Selected</div>
                )}
              </div>
            );
          })}
        </div>

        {selected && (
          <div style={s.startRow}>
            <div style={s.startInfo}>
              Starting consultation with <strong>{selected.name}</strong> — {selected.condition}
            </div>
            <button
              style={s.startBtn}
              onClick={() => setStarted(true)}
            >
              Start consultation →
            </button>
          </div>
        )}
      </div>
    );
  }

  // ── SCREEN 2: Active consultation ──
  return (
    <div style={s.page}>

      {/* Patient info panel */}
      <aside style={s.patientPanel}>
        <div style={s.avatar}>
          {selected.name.split(" ").map((n) => n[0]).join("")}
        </div>
        <div style={s.patientName}>{selected.name}</div>
        <div style={s.patientMeta}>{selected.age} years · {selected.gender}</div>

        <hr style={s.hr} />

        <Info label="Chief complaint" value={selected.condition} />
        <Info label="Duration"        value={selected.duration}  />
        <div style={s.infoLabel}>Difficulty</div>
        <span style={{
          ...s.diffBadge,
          background: DIFFICULTY_COLORS[selected.difficulty]?.bg || "#f1f5f9",
          color:      DIFFICULTY_COLORS[selected.difficulty]?.color || "#475569",
        }}>
          {selected.difficulty}
        </span>

        <hr style={s.hr} />

        <div style={s.infoLabel}>Tags</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginTop: 4 }}>
          {selected.tags.map((t) => (
            <span key={t} style={s.sideTag}>{t}</span>
          ))}
        </div>

        <hr style={s.hr} />

        <div style={s.infoLabel}>Pipeline</div>
        {[
          ["🟢", "Browser STT"],
          ["🟢", "Groq LLM"],
          ["🟢", "Browser TTS"],
          ["🟢", "MongoDB"],
        ].map(([dot, label]) => (
          <div key={label} style={s.pipeItem}>
            <span>{dot}</span>
            <span style={s.pipeLabel}>{label}</span>
          </div>
        ))}

        <hr style={s.hr} />
        <button style={s.changeBtn} onClick={() => { setStarted(false); setHistory([]); }}>
          ← Change patient
        </button>
      </aside>

      {/* Chat area */}
      <div style={s.chatPanel}>

        <div style={s.chatHeader}>
          <div>
            <div style={s.chatTitle}>AI Patient Consultation</div>
            <div style={s.chatSub}>{selected.name} · {selected.condition}</div>
          </div>
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <div style={s.liveChip}><span style={s.liveDot} />Live</div>
            <button style={s.endBtn} onClick={endSession}>End session</button>
          </div>
        </div>

        {error && <div style={s.errorBanner}>⚠ {error}</div>}

        <div style={s.messages}>
          {history.length === 0 && (
            <div style={s.emptyState}>
              <div style={{ fontSize: 40 }}>🎤</div>
              <div style={s.emptyTitle}>Session ready</div>
              <div style={s.emptySub}>
                Press the mic and introduce yourself to {selected.name.split(" ")[0]}.
              </div>
              <div style={s.emptyTip}>
                💡 Try: <em>"Hello {selected.name.split(" ")[0]}, I'm your doctor today. What brings you in?"</em>
              </div>
            </div>
          )}

          {history.map((msg, i) => (
            <div key={i} style={msg.role === "user" ? s.rowRight : s.rowLeft}>
              <div style={s.speakerLabel}>
                {msg.role === "user" ? "You (Student)" : `${selected.name.split(" ")[0]} (Patient)`}
              </div>
              <div style={msg.role === "user" ? s.bubbleUser : s.bubbleAI}>
                {msg.content}
              </div>
            </div>
          ))}

          {loading && (
            <div style={s.rowLeft}>
              <div style={s.speakerLabel}>{selected.name.split(" ")[0]} (Patient)</div>
              <div style={s.typingBubble}>
                <span style={{ ...s.dot, animationDelay: "0s"   }} />
                <span style={{ ...s.dot, animationDelay: "0.2s" }} />
                <span style={{ ...s.dot, animationDelay: "0.4s" }} />
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <div style={s.controls}>
          <div style={s.statusText}>{status}</div>
          <button
            style={{
              ...s.micBtn,
              background: listening ? "#dc2626" : loading ? "#9ca3af" : "#16a34a",
              transform:  listening ? "scale(1.12)" : "scale(1)",
              cursor:     loading ? "not-allowed" : "pointer",
              boxShadow:  listening ? "0 0 0 8px rgba(220,38,38,0.15)" : "0 4px 14px rgba(0,0,0,0.15)",
            }}
            onMouseDown={startListening}
            onMouseUp={stopListening}
            onTouchStart={startListening}
            onTouchEnd={stopListening}
            disabled={loading}
          >
            🎤
          </button>
          <div style={s.micHint}>
            {listening ? "🔴 Release to send" : loading ? "⏳ Please wait..." : "Hold to speak · release to send"}
          </div>
          {history.length > 0 && (
            <div style={s.msgCount}>{Math.floor(history.length / 2)} exchanges</div>
          )}
        </div>
      </div>
    </div>
  );
}

function Info({ label, value }) {
  return (
    <>
      <div style={{ fontSize: 10, color: "rgba(255,255,255,0.4)", textTransform: "uppercase", letterSpacing: ".05em", marginTop: 10, marginBottom: 2 }}>{label}</div>
      <div style={{ fontSize: 13, color: "#fff" }}>{value}</div>
    </>
  );
}

const s = {
  // Selector screen
  selectorPage:   { padding: "32px 40px", overflowY: "auto", height: "100vh", fontFamily: "'DM Sans', sans-serif" },
  selectorHeader: { marginBottom: 28 },
  selectorTitle:  { fontSize: 22, fontWeight: 600, color: "#0d1b2e" },
  selectorSub:    { fontSize: 13, color: "#8892a4", marginTop: 4 },
  loading:        { color: "#8892a4", fontSize: 14, textAlign: "center", marginTop: 40 },
  scenarioGrid:   { display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14, marginBottom: 24 },
  scenarioCard:   { background: "#fff", borderStyle: "solid", borderRadius: 12, padding: 18, cursor: "pointer", transition: "all .15s", fontFamily: "'DM Sans', sans-serif" },
  scTop:          { display: "flex", alignItems: "center", gap: 10, marginBottom: 12 },
  scAvatar:       { width: 40, height: 40, borderRadius: "50%", background: "#0d1b2e", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 13, flexShrink: 0 },
  scName:         { fontSize: 14, fontWeight: 600, color: "#0d1b2e" },
  scMeta:         { fontSize: 11, color: "#8892a4", marginTop: 1 },
  scBadge:        { borderRadius: 20, padding: "3px 9px", fontSize: 11, fontWeight: 500, alignSelf: "flex-start", flexShrink: 0 },
  scCondition:    { fontSize: 13, fontWeight: 500, color: "#0d1b2e", marginBottom: 4 },
  scSummary:      { fontSize: 12, color: "#8892a4", lineHeight: 1.55, marginBottom: 10 },
  tagRow:         { display: "flex", gap: 4, flexWrap: "wrap", marginBottom: 10 },
  tag:            { background: "#f1f5f9", color: "#475569", borderRadius: 20, padding: "2px 8px", fontSize: 10 },
  scDuration:     { fontSize: 11, color: "#8892a4" },
  selectedTick:   { marginTop: 10, fontSize: 12, fontWeight: 600, color: "#16a34a" },
  startRow:       { display: "flex", alignItems: "center", justifyContent: "space-between", background: "#fff", border: "1px solid #e8eaf0", borderRadius: 10, padding: "16px 24px" },
  startInfo:      { fontSize: 14, color: "#0d1b2e" },
  startBtn:       { background: "#16a34a", color: "#fff", border: "none", borderRadius: 8, padding: "10px 22px", fontSize: 14, fontWeight: 500, cursor: "pointer", fontFamily: "'DM Sans', sans-serif" },
  errorBanner:    { background: "#fef2f2", border: "1px solid #fca5a5", color: "#991b1b", padding: "10px 20px", fontSize: 13, marginBottom: 16, borderRadius: 8 },

  // Consultation screen
  page:         { display: "flex", height: "100vh", fontFamily: "'DM Sans', sans-serif", overflow: "hidden" },
  patientPanel: { width: 220, background: "#0d1b2e", padding: "22px 18px", overflowY: "auto", flexShrink: 0 },
  avatar:       { width: 48, height: 48, borderRadius: "50%", background: "#16a34a", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 16, color: "#fff", marginBottom: 10 },
  patientName:  { fontSize: 15, fontWeight: 600, color: "#fff" },
  patientMeta:  { fontSize: 12, color: "rgba(255,255,255,0.5)", marginTop: 2 },
  hr:           { border: "none", borderTop: "1px solid rgba(255,255,255,0.1)", margin: "14px 0" },
  infoLabel:    { fontSize: 10, color: "rgba(255,255,255,0.4)", textTransform: "uppercase", letterSpacing: ".05em", marginTop: 10, marginBottom: 4 },
  diffBadge:    { borderRadius: 20, padding: "2px 10px", fontSize: 11, fontWeight: 500, display: "inline-block" },
  sideTag:      { background: "rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.6)", borderRadius: 20, padding: "2px 8px", fontSize: 10 },
  pipeItem:     { display: "flex", alignItems: "center", gap: 7, padding: "4px 0" },
  pipeLabel:    { fontSize: 12, color: "rgba(255,255,255,0.55)" },
  changeBtn:    { background: "none", border: "1px solid rgba(255,255,255,0.2)", color: "rgba(255,255,255,0.6)", borderRadius: 8, padding: "7px 12px", fontSize: 12, cursor: "pointer", width: "100%", marginTop: 8, fontFamily: "'DM Sans', sans-serif" },
  chatPanel:    { flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" },
  chatHeader:   { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "18px 28px 14px", borderBottom: "1px solid #e8eaf0", background: "#fff", flexShrink: 0 },
  chatTitle:    { fontSize: 18, fontWeight: 600, color: "#0d1b2e" },
  chatSub:      { fontSize: 12, color: "#8892a4", marginTop: 2 },
  liveChip:     { display: "flex", alignItems: "center", gap: 6, background: "#dcfce7", color: "#166534", borderRadius: 20, padding: "5px 12px", fontSize: 12, fontWeight: 500 },
  liveDot:      { width: 6, height: 6, borderRadius: "50%", background: "#16a34a" },
  endBtn:       { background: "#fee2e2", color: "#991b1b", border: "none", borderRadius: 8, padding: "7px 14px", fontSize: 12, fontWeight: 500, cursor: "pointer", fontFamily: "'DM Sans', sans-serif" },
  messages:     { flex: 1, overflowY: "auto", padding: "20px 28px", display: "flex", flexDirection: "column", gap: 14 },
  emptyState:   { display: "flex", flexDirection: "column", alignItems: "center", paddingTop: 60, gap: 10 },
  emptyTitle:   { fontSize: 17, fontWeight: 600, color: "#0d1b2e" },
  emptySub:     { fontSize: 13, color: "#8892a4", textAlign: "center", lineHeight: 1.6 },
  emptyTip:     { background: "#f0fdf4", border: "1px solid #86efac", borderRadius: 8, padding: "10px 16px", fontSize: 12, color: "#166534", maxWidth: 380, textAlign: "center", lineHeight: 1.6 },
  rowRight:     { display: "flex", flexDirection: "column", alignItems: "flex-end" },
  rowLeft:      { display: "flex", flexDirection: "column", alignItems: "flex-start" },
  speakerLabel: { fontSize: 10, color: "#8892a4", marginBottom: 4 },
  bubbleUser:   { background: "#fff", border: "1px solid #e8eaf0", borderRadius: "12px 12px 4px 12px", padding: "10px 14px", fontSize: 13, maxWidth: "72%", color: "#1e293b", lineHeight: 1.6 },
  bubbleAI:     { background: "#f0fdf4", borderRadius: "12px 12px 12px 4px", padding: "10px 14px", fontSize: 13, maxWidth: "72%", color: "#14532d", lineHeight: 1.6 },
  typingBubble: { background: "#f0fdf4", borderRadius: "12px 12px 12px 4px", padding: "12px 16px", display: "flex", gap: 5, alignItems: "center" },
  dot:          { width: 7, height: 7, borderRadius: "50%", background: "#86efac", display: "inline-block" },
  controls:     { textAlign: "center", padding: "16px 0 20px", borderTop: "1px solid #e8eaf0", background: "#fff", flexShrink: 0 },
  statusText:   { fontSize: 12, color: "#8892a4", marginBottom: 12 },
  micBtn:       { width: 68, height: 68, borderRadius: "50%", border: "none", fontSize: 28, display: "inline-flex", alignItems: "center", justifyContent: "center", transition: "all .2s" },
  micHint:      { fontSize: 11, color: "#8892a4", marginTop: 10 },
  msgCount:     { fontSize: 11, color: "#c4c9d4", marginTop: 6 },
};