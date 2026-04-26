import { useState, useEffect } from "react";
import { fetchDrug, fetchAllDrugs } from "../api";

const ALERT_STYLE = {
  ok:     { bg: "#f0fdf4", border: "#86efac", titleColor: "#166534", bodyColor: "#166534", icon: "✓" },
  warn:   { bg: "#fffbeb", border: "#fcd34d", titleColor: "#854d0e", bodyColor: "#78350f", icon: "⚠" },
  danger: { bg: "#fef2f2", border: "#fca5a5", titleColor: "#991b1b", bodyColor: "#7f1d1d", icon: "✕" },
};

export default function MedicineChecker() {
  const [query,     setQuery]     = useState("");
  const [drug,      setDrug]      = useState(null);
  const [drugList,  setDrugList]  = useState([]);
  const [loading,   setLoading]   = useState(false);
  const [error,     setError]     = useState(null);

  // Load drug list on mount (for suggestions)
  useEffect(() => {
    fetchAllDrugs().then(setDrugList).catch(() => {});
  }, []);

  const searchDrug = async (name) => {
    if (!name.trim()) return;
    setLoading(true);
    setError(null);
    setDrug(null);
    try {
      const data = await fetchDrug(name);
      setDrug(data);
    } catch (err) {
      setError(`Drug "${name}" not found. Try: ${drugList.map((d) => d.name).join(", ")}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={s.page}>
      <div style={s.header}>
        <div style={s.title}>Medicine Reminder &amp; Safety Checker</div>
        <div style={s.sub}>Search any drug for dosage, contraindications, and interaction alerts</div>
      </div>

      {/* Search */}
      <div style={s.searchRow}>
        <input
          style={s.input}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && searchDrug(query)}
          placeholder="Type drug name and press Enter…  e.g. Amlodipine, Aspirin, Metformin"
        />
        <button style={s.searchBtn} onClick={() => searchDrug(query)} disabled={loading}>
          {loading ? "Searching..." : "Check drug"}
        </button>
      </div>

      {/* Quick select buttons */}
      {drugList.length > 0 && (
        <div style={s.quickRow}>
          <span style={s.quickLabel}>Quick search:</span>
          {drugList.map((d) => (
            <button
              key={d.key}
              style={s.quickBtn}
              onClick={() => { setQuery(d.name); searchDrug(d.key); }}
            >
              {d.name}
            </button>
          ))}
        </div>
      )}

      {error && <div style={s.errorBox}>{error}</div>}

      {drug && (
        <div style={s.resultGrid}>

          {/* Left — drug info */}
          <div>
            <div style={s.card}>
              <div style={s.drugHeader}>
                <div style={s.drugName}>{drug.name}</div>
                <span style={s.safeBadge}>✓ In database</span>
              </div>
              <div style={s.infoGrid}>
                <InfoItem label="Drug class" value={drug.class}         />
                <InfoItem label="Route"      value={drug.route}         />
                <InfoItem label="Std. dose"  value={drug.standard_dose} />
              </div>
              <hr style={s.hr} />
              <div style={s.sectionTitle}>Indication</div>
              <div style={s.indication}>{drug.indication}</div>
            </div>

            <div style={{ ...s.card, marginTop: 12 }}>
              <div style={s.sectionTitle}>Contraindications</div>
              {drug.contraindications.map((c, i) => (
                <div key={i} style={s.contraRow}>
                  <span style={c.type === "absolute" ? s.badgeDanger : s.badgeWarn}>
                    {c.type === "absolute" ? "Absolute" : "Caution"}
                  </span>
                  <span style={s.contraText}>{c.text}</span>
                </div>
              ))}
              <hr style={s.hr} />
              <div style={s.sectionTitle}>Common side effects</div>
              <div style={s.tagWrap}>
                {drug.side_effects.map((e) => (
                  <span key={e} style={s.sideTag}>{e}</span>
                ))}
              </div>
            </div>
          </div>

          {/* Right — interactions */}
          <div>
            <div style={s.sectionTitle}>Drug interactions &amp; alerts</div>
            {drug.interactions.map((intx, i) => {
              const st = ALERT_STYLE[intx.type] || ALERT_STYLE.ok;
              return (
                <div
                  key={i}
                  style={{ ...s.alertBox, background: st.bg, border: `1px solid ${st.border}` }}
                >
                  <div style={{ fontSize: 18, marginTop: 1 }}>{st.icon}</div>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 600, color: st.titleColor, marginBottom: 3 }}>
                      {intx.drug}
                    </div>
                    <div style={{ fontSize: 12, color: st.bodyColor, lineHeight: 1.6 }}>
                      {intx.body}
                    </div>
                  </div>
                </div>
              );
            })}

            <div style={{ ...s.card, marginTop: 8 }}>
              <div style={s.sectionTitle}>Quick reference</div>
              <div style={s.quickRef}>
                <div style={s.qrItem}><span style={s.qrLabel}>Class</span><span>{drug.class}</span></div>
                <div style={s.qrItem}><span style={s.qrLabel}>Route</span><span>{drug.route}</span></div>
                <div style={s.qrItem}><span style={s.qrLabel}>Dose</span><span>{drug.standard_dose}</span></div>
                <div style={s.qrItem}><span style={s.qrLabel}>Interactions listed</span><span>{drug.interactions.length}</span></div>
                <div style={s.qrItem}><span style={s.qrLabel}>Contraindications</span><span>{drug.contraindications.length}</span></div>
              </div>
            </div>
          </div>

        </div>
      )}
    </div>
  );
}

function InfoItem({ label, value }) {
  return (
    <div>
      <div style={{ fontSize: 10, color: "#8892a4", textTransform: "uppercase", letterSpacing: ".04em", marginBottom: 2 }}>{label}</div>
      <div style={{ fontSize: 13, color: "#0d1b2e" }}>{value}</div>
    </div>
  );
}

const s = {
  page:        { padding: "28px 32px", overflowY: "auto", height: "100vh", fontFamily: "'DM Sans', sans-serif" },
  header:      { marginBottom: 20 },
  title:       { fontSize: 22, fontWeight: 600, color: "#0d1b2e" },
  sub:         { fontSize: 13, color: "#8892a4", marginTop: 3 },
  searchRow:   { display: "flex", gap: 8, marginBottom: 12 },
  input:       { flex: 1, padding: "10px 16px", border: "1px solid #e8eaf0", borderRadius: 8, fontSize: 13, color: "#0d1b2e", fontFamily: "'DM Sans', sans-serif", outline: "none" },
  searchBtn:   { background: "#16a34a", color: "#fff", border: "none", borderRadius: 8, padding: "10px 20px", fontSize: 13, fontWeight: 500, cursor: "pointer", fontFamily: "'DM Sans', sans-serif" },
  quickRow:    { display: "flex", alignItems: "center", gap: 6, marginBottom: 20, flexWrap: "wrap" },
  quickLabel:  { fontSize: 12, color: "#8892a4" },
  quickBtn:    { background: "#f1f5f9", color: "#475569", border: "none", borderRadius: 20, padding: "4px 12px", fontSize: 12, cursor: "pointer", fontFamily: "'DM Sans', sans-serif" },
  errorBox:    { background: "#fef2f2", border: "1px solid #fca5a5", color: "#991b1b", borderRadius: 8, padding: "12px 16px", fontSize: 13, marginBottom: 16 },
  resultGrid:  { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 },
  card:        { background: "#fff", border: "1px solid #e8eaf0", borderRadius: 10, padding: "18px 20px" },
  drugHeader:  { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 },
  drugName:    { fontSize: 18, fontWeight: 600, color: "#0d1b2e" },
  safeBadge:   { background: "#dcfce7", color: "#166534", borderRadius: 20, padding: "3px 10px", fontSize: 11, fontWeight: 500 },
  infoGrid:    { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 },
  hr:          { border: "none", borderTop: "1px solid #f1f5f9", margin: "14px 0" },
  sectionTitle:{ fontSize: 11, fontWeight: 600, color: "#8892a4", textTransform: "uppercase", letterSpacing: ".06em", marginBottom: 10 },
  indication:  { fontSize: 13, color: "#475569", lineHeight: 1.6 },
  contraRow:   { display: "flex", alignItems: "flex-start", gap: 8, marginBottom: 8, fontSize: 13 },
  contraText:  { color: "#0d1b2e", flex: 1 },
  badgeDanger: { background: "#fee2e2", color: "#991b1b", borderRadius: 20, padding: "2px 8px", fontSize: 10, fontWeight: 500, whiteSpace: "nowrap", flexShrink: 0 },
  badgeWarn:   { background: "#fef9c3", color: "#854d0e", borderRadius: 20, padding: "2px 8px", fontSize: 10, fontWeight: 500, whiteSpace: "nowrap", flexShrink: 0 },
  tagWrap:     { display: "flex", flexWrap: "wrap", gap: 6 },
  sideTag:     { background: "#f1f5f9", color: "#475569", borderRadius: 20, padding: "3px 10px", fontSize: 11 },
  alertBox:    { display: "flex", gap: 10, padding: "12px 14px", borderRadius: 8, marginBottom: 8 },
  quickRef:    { display: "flex", flexDirection: "column", gap: 2 },
  qrItem:      { display: "flex", justifyContent: "space-between", fontSize: 13, padding: "7px 0", borderBottom: "1px solid #f8fafc" },
  qrLabel:     { color: "#8892a4" },
};