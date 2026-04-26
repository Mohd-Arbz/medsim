const BASE_URL = "http://localhost:8000";

export async function sendChat(sessionId, message, history, scenarioId = "chest_pain") {
  const res = await fetch(`${BASE_URL}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      session_id:  sessionId,
      scenario_id: scenarioId,
      message,
      history,
    }),
  });
  if (!res.ok) throw new Error("Chat API failed");
  return res.json();
}

export async function fetchSessions() {
  const res = await fetch(`${BASE_URL}/sessions`);
  if (!res.ok) throw new Error("Could not fetch sessions");
  return res.json();
}

export async function scoreSession(sessionId) {
  const res = await fetch(`${BASE_URL}/score`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ session_id: sessionId }),
  });
  if (!res.ok) throw new Error("Scoring failed");
  return res.json();
}

export async function fetchEmergencyScenarios() {
  const res = await fetch(`${BASE_URL}/emergency/scenarios`);
  if (!res.ok) throw new Error("Could not load emergency scenarios");
  return res.json();
}

export async function submitEmergencyScore(scenarioId, selectedActions, timeTaken) {
  const res = await fetch(`${BASE_URL}/emergency/score`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      scenario_id:      scenarioId,
      selected_actions: selectedActions,
      time_taken:       timeTaken,
    }),
  });
  if (!res.ok) throw new Error("Emergency scoring failed");
  return res.json();
}

export async function fetchDrug(drugName) {
  const res = await fetch(`${BASE_URL}/medicine/${drugName}`);
  if (!res.ok) throw new Error(`Drug '${drugName}' not found`);
  return res.json();
}

export async function fetchAllDrugs() {
  const res = await fetch(`${BASE_URL}/medicine`);
  if (!res.ok) throw new Error("Could not load drug list");
  return res.json();
}