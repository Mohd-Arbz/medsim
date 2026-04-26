from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from dotenv import load_dotenv
from datetime import datetime
from groq import Groq
from openai import OpenAI
from pymongo import MongoClient
import os, io, json
from pathlib import Path

load_dotenv()

MEDICINES_FILE = Path(__file__).parent / "medicines.json"

def load_medicines():
    with open(MEDICINES_FILE, "r", encoding="utf-8") as f:
        return json.load(f)

DRUG_DB = load_medicines()

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Clients ──
groq_client   = Groq(api_key=os.getenv("GROQ_API_KEY"))
openai_client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))
mongo         = MongoClient(os.getenv("MONGO_URI"))
db            = mongo["medsim"]


# ════════════════════════════════════════════════════════
# PATIENT SCENARIOS
# Each scenario is a different AI patient the student
# can practice with — different age, condition, personality
# ════════════════════════════════════════════════════════
SCENARIOS = {
    "chest_pain": {
        "id":        "chest_pain",
        "name":      "John Mitchell",
        "age":       45,
        "gender":    "Male",
        "condition": "Chest pain",
        "duration":  "2 days",
        "difficulty":"Hard",
        "tags":      ["Cardiac", "ACS", "Hypertension"],
        "summary":   "Middle-aged male with central chest pain radiating to left arm.",
        "prompt": """
You are John Mitchell, a 45-year-old male patient visiting a doctor.

YOUR SYMPTOMS:
- Central chest pain (6/10) for 2 days
- Radiates to left arm
- Worse on exertion, slightly better at rest
- Mild shortness of breath and sweating

YOUR BACKGROUND:
- Hypertension for 5 years (on Amlodipine 5mg)
- Allergic to Penicillin
- Smoker — 10 cigarettes/day for 15 years
- Stressful job as an accountant
- Father died of heart attack at 58

RULES:
- Stay in character as a genuinely worried but cooperative patient
- Reveal symptoms GRADUALLY — only when asked directly
- Keep responses SHORT — 2-3 sentences max
- Show real emotion — you are scared this might be your heart
- NEVER break character or say you are AI
"""
    },

    "dyspnea": {
        "id":        "dyspnea",
        "name":      "Maria Chen",
        "age":       62,
        "gender":    "Female",
        "condition": "Shortness of breath",
        "duration":  "1 week",
        "difficulty":"Medium",
        "tags":      ["Respiratory", "Cardiac", "CCF"],
        "summary":   "Elderly female with progressive breathlessness and ankle swelling.",
        "prompt": """
You are Maria Chen, a 62-year-old female visiting the doctor.

YOUR SYMPTOMS:
- Progressive shortness of breath for 1 week
- Gets very breathless lying flat — need 3 pillows to sleep (orthopnoea)
- Wake up at night gasping for breath (PND)
- Both ankles are swollen
- Mild cough — occasionally frothy sputum
- Fatigue — can barely climb stairs

YOUR BACKGROUND:
- Type 2 diabetes (on Metformin)
- High cholesterol (on Atorvastatin)
- Never smoked
- Retired school teacher, lives alone
- No known allergies

RULES:
- You are a calm but worried elderly woman
- You tend to minimise symptoms — "it's probably nothing, doctor"
- Reveal orthopnoea and PND only if asked specifically about sleeping position or night symptoms
- Keep responses SHORT — 2-3 sentences max
- NEVER break character
"""
    },

    "abdominal_pain": {
        "id":        "abdominal_pain",
        "name":      "Ravi Kumar",
        "age":       34,
        "gender":    "Male",
        "condition": "Abdominal pain",
        "duration":  "3 days",
        "difficulty":"Medium",
        "tags":      ["GI", "Appendicitis", "Acute abdomen"],
        "summary":   "Young male with right iliac fossa pain, nausea and low-grade fever.",
        "prompt": """
You are Ravi Kumar, a 34-year-old male visiting the emergency department.

YOUR SYMPTOMS:
- Pain started around the belly button 3 days ago
- Pain has now moved to the lower right side of the abdomen — much worse there
- Pain is constant, 7/10, sharp
- Nausea — vomited twice yesterday
- No appetite at all
- Low grade fever — feeling hot and cold
- No diarrhoea or constipation

YOUR BACKGROUND:
- Generally healthy, no medical conditions
- No regular medications
- No allergies
- Works as a software engineer
- Last ate yesterday morning

RULES:
- You are anxious and in genuine pain — you winced when you sat down
- You are worried it could be something serious
- Reveal that the pain moved from around the belly button to right side only if asked about pain history/movement
- Keep responses SHORT — 2-3 sentences max
- NEVER break character
"""
    },

    "headache": {
        "id":        "headache",
        "name":      "Priya Nair",
        "age":       29,
        "gender":    "Female",
        "condition": "Severe headache",
        "duration":  "Sudden onset today",
        "difficulty":"Hard",
        "tags":      ["Neurology", "SAH", "Red flag"],
        "summary":   "Young female with sudden thunderclap headache — worst of her life.",
        "prompt": """
You are Priya Nair, a 29-year-old female brought to A&E by her husband.

YOUR SYMPTOMS:
- Sudden, severe headache — started about 2 hours ago
- Worst headache of your life — came on like a thunderclap, instantly severe
- Pain is at the back of the head and neck
- Neck feels stiff and painful to move
- Sensitive to bright light — the lights in the room are bothering you
- Vomited once after the headache started
- No fever — feel normal temperature

YOUR BACKGROUND:
- No previous headaches like this
- Oral contraceptive pill (Microgynon)
- No other medications or allergies
- Works as a graphic designer
- Occasional migraines in the past — this is completely different

RULES:
- You are very scared — you have never felt pain like this
- Your husband insisted you come in — you thought it would pass
- Emphasise this is the WORST headache of your life if asked to compare with previous headaches
- Reveal neck stiffness and photophobia only when asked specifically
- Keep responses SHORT — 2-3 sentences max
- NEVER break character
"""
    },

    "fever_rash": {
        "id":        "fever_rash",
        "name":      "Samuel Okafor",
        "age":       8,
        "gender":    "Male",
        "condition": "Fever and rash",
        "duration":  "2 days",
        "difficulty":"Easy",
        "tags":      ["Paediatrics", "Infectious", "Meningitis"],
        "summary":   "Child brought in by mother with high fever, rash, and neck stiffness.",
        "prompt": """
You are speaking as the MOTHER of Samuel Okafor, an 8-year-old boy.
You are answering on behalf of your son who is too unwell to speak.

SAMUEL'S SYMPTOMS:
- High fever — 39.5°C at home
- Rash appeared this morning — small red/purple spots on his tummy and legs
- The rash does NOT go away when you press a glass against it
- Neck stiffness — he cried when you tried to bend his neck forward
- Very drowsy and not himself — much more sleepy than usual
- Not eating or drinking
- Vomited twice

YOUR BACKGROUND AS MOTHER:
- Samuel has no medical conditions
- Up to date with all vaccinations
- No known allergies
- You are extremely worried — you read online about meningitis and you are terrified

RULES:
- Speak as a very frightened mother — "Please doctor, what is wrong with my son?"
- You know about the glass test for the rash — mention it if asked about the rash
- Reveal the neck stiffness only if asked specifically
- Keep responses SHORT — 2-3 sentences max
- NEVER break character
"""
    },
}


# ════════════════════════════════════════════════════════
# EMERGENCY SCENARIOS
# ════════════════════════════════════════════════════════
EMERGENCY_SCENARIOS = [
    {
        "id":          "acute_mi",
        "title":       "Acute MI — Emergency Response",
        "description": "A 58-year-old male collapses in the hospital waiting area. He is clutching his chest and is diaphoretic. He is unresponsive to verbal stimuli. SpO₂ reads 88% on room air. ECG shows ST elevation in leads II, III, and aVF.",
        "difficulty":  "Hard",
        "tag":         "Cardiac Emergency",
        "time_limit":  60,
        "vitals": {
            "bp":  "82 / 50 mmHg",
            "hr":  "112 bpm",
            "spo2":"88%",
            "rr":  "24 /min"
        },
        "vitals_colors": {
            "bp":  "red",
            "hr":  "red",
            "spo2":"yellow",
            "rr":  "normal"
        },
        "actions": [
            { "id": 1, "text": "Activate code blue / crash team",       "correct": True  },
            { "id": 2, "text": "Administer 300 mg aspirin (chewable)",  "correct": True  },
            { "id": 3, "text": "Attach defibrillator pads immediately", "correct": True  },
            { "id": 4, "text": "Establish IV access + bolus fluids",    "correct": False },
            { "id": 5, "text": "Request 12-lead ECG printout",          "correct": False },
        ],
        "explanation": "In acute STEMI with haemodynamic compromise: immediate code blue activation, aspirin, and defibrillator attachment are priorities. IV access follows once the team is present.",
    },
    {
        "id":          "anaphylaxis",
        "title":       "Anaphylaxis — Immediate Management",
        "description": "A 24-year-old female develops sudden urticaria, throat tightening, and hypotension 10 minutes after receiving IV amoxicillin. She is distressed and her voice is becoming hoarse.",
        "difficulty":  "Hard",
        "tag":         "Allergic Emergency",
        "time_limit":  45,
        "vitals": {
            "bp":  "70 / 40 mmHg",
            "hr":  "138 bpm",
            "spo2":"92%",
            "rr":  "28 /min"
        },
        "vitals_colors": {
            "bp":  "red",
            "hr":  "red",
            "spo2":"yellow",
            "rr":  "red"
        },
        "actions": [
            { "id": 1, "text": "Give IM adrenaline 0.5mg (1:1000) in outer thigh", "correct": True  },
            { "id": 2, "text": "Stop the amoxicillin infusion immediately",         "correct": True  },
            { "id": 3, "text": "Lay patient flat, raise legs",                      "correct": True  },
            { "id": 4, "text": "Give IV chlorphenamine first",                      "correct": False },
            { "id": 5, "text": "Administer salbutamol nebuliser only",              "correct": False },
        ],
        "explanation": "IM adrenaline is the FIRST treatment in anaphylaxis. Stop the trigger, position flat with legs raised. Antihistamines are second-line — never first.",
    },
    {
        "id":          "hypoglycaemia",
        "title":       "Severe Hypoglycaemia",
        "description": "A 67-year-old known diabetic on insulin is found confused and sweating in the ward. He cannot follow commands and is unable to swallow safely. BM reads 1.8 mmol/L.",
        "difficulty":  "Medium",
        "tag":         "Metabolic Emergency",
        "time_limit":  45,
        "vitals": {
            "bp":  "138 / 86 mmHg",
            "hr":  "102 bpm",
            "spo2":"97%",
            "rr":  "18 /min"
        },
        "vitals_colors": {
            "bp":  "normal",
            "hr":  "yellow",
            "spo2":"normal",
            "rr":  "normal"
        },
        "actions": [
            { "id": 1, "text": "Give IV glucose 75ml of 20% dextrose",      "correct": True  },
            { "id": 2, "text": "Do NOT give anything by mouth — unsafe swallow", "correct": True },
            { "id": 3, "text": "Recheck BM after 10–15 minutes",            "correct": True  },
            { "id": 4, "text": "Give oral Lucozade immediately",             "correct": False },
            { "id": 5, "text": "Administer insulin correction dose",         "correct": False },
        ],
        "explanation": "In a confused patient who cannot swallow safely, IV glucose is essential. Oral glucose risks aspiration. Never give more insulin. Recheck BM after treatment.",
    },
    {
        "id":          "status_epilepticus",
        "title":       "Status Epilepticus",
        "description": "A 19-year-old male is brought in actively seizing. The seizure has been ongoing for 8 minutes. He has no known epilepsy diagnosis. GCS unrecordable.",
        "difficulty":  "Hard",
        "tag":         "Neurological Emergency",
        "time_limit":  60,
        "vitals": {
            "bp":  "162 / 98 mmHg",
            "hr":  "128 bpm",
            "spo2":"89%",
            "rr":  "Irregular"
        },
        "vitals_colors": {
            "bp":  "yellow",
            "hr":  "yellow",
            "spo2":"red",
            "rr":  "red"
        },
        "actions": [
            { "id": 1, "text": "Give IV lorazepam 4mg (or buccal midazolam if no IV access)", "correct": True  },
            { "id": 2, "text": "Check BM — rule out hypoglycaemia",    "correct": True  },
            { "id": 3, "text": "Airway positioning + high-flow oxygen", "correct": True  },
            { "id": 4, "text": "Restrain the patient physically",       "correct": False },
            { "id": 5, "text": "Wait 5 more minutes before treating",  "correct": False },
        ],
        "explanation": "After 5 minutes of seizure, give a benzodiazepine immediately. Always check BM and secure the airway. Never restrain — protect from injury only.",
    },
]


# ════════════════════════════════════════════════════════
# REQUEST MODELS
# ════════════════════════════════════════════════════════
class ChatRequest(BaseModel):
    session_id:  str
    scenario_id: str = "chest_pain"   # default scenario
    message:     str
    history:     list

class TTSRequest(BaseModel):
    text: str

class ScoreRequest(BaseModel):
    session_id: str

class EmergencyScoreRequest(BaseModel):
    scenario_id:      str
    selected_actions: list  # list of action IDs the student chose
    time_taken:       int   # seconds taken


# ════════════════════════════════════════════════════════
# ROUTES
# ════════════════════════════════════════════════════════

@app.get("/")
def root():
    return {"status": "MedSim backend running ✓", "version": "2.0"}


# ── Get all available patient scenarios ──
@app.get("/scenarios")
def get_scenarios():
    # Return scenario metadata only (not the full prompt)
    return [
        {
            "id":         s["id"],
            "name":       s["name"],
            "age":        s["age"],
            "gender":     s["gender"],
            "condition":  s["condition"],
            "duration":   s["duration"],
            "difficulty": s["difficulty"],
            "tags":       s["tags"],
            "summary":    s["summary"],
        }
        for s in SCENARIOS.values()
    ]


# ── Chat with AI patient ──
@app.post("/chat")
async def chat(req: ChatRequest):
    # Get the right scenario
    scenario = SCENARIOS.get(req.scenario_id)
    if not scenario:
        raise HTTPException(status_code=404, detail=f"Scenario '{req.scenario_id}' not found")

    # Build messages for Groq
    messages = [{"role": "system", "content": scenario["prompt"]}]
    for msg in req.history:
        messages.append({"role": msg["role"], "content": msg["content"]})
    messages.append({"role": "user", "content": req.message})

    response = groq_client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=messages,
        max_tokens=150,
        temperature=0.75,
    )

    reply = response.choices[0].message.content

    # Save to MongoDB
    db.sessions.update_one(
        {"session_id": req.session_id},
        {
            "$push": {
                "messages": {
                    "$each": [
                        {"role": "user",      "content": req.message, "ts": datetime.utcnow()},
                        {"role": "assistant", "content": reply,       "ts": datetime.utcnow()},
                    ]
                }
            },
            "$setOnInsert": {
                "created_at":    datetime.utcnow(),
                "patient_name":  scenario["name"],
                "condition":     scenario["condition"],
                "scenario_id":   req.scenario_id,
            }
        },
        upsert=True
    )

    return {"reply": reply}


# ── Text to Speech (OpenAI) ──
@app.post("/tts")
async def text_to_speech(req: TTSRequest):
    response = openai_client.audio.speech.create(
        model="tts-1",
        voice="alloy",
        input=req.text,
    )
    return StreamingResponse(
        io.BytesIO(response.content),
        media_type="audio/mpeg"
    )


# ── List all consultation sessions ──
@app.get("/sessions")
def list_sessions():
    sessions = list(
        db.sessions
        .find({}, {"_id": 0})
        .sort("created_at", -1)
        .limit(20)
    )
    return sessions


# ── Get single session ──
@app.get("/sessions/{session_id}")
def get_session(session_id: str):
    session = db.sessions.find_one({"session_id": session_id}, {"_id": 0})
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return session


# ── Score a consultation session ──
@app.post("/score")
async def score_session(req: ScoreRequest):
    session = db.sessions.find_one({"session_id": req.session_id}, {"_id": 0})
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    messages = session.get("messages", [])
    if len(messages) < 4:
        raise HTTPException(status_code=400, detail="Session too short — have a longer conversation first")

    transcript = "\n".join(
        f"{'Student' if m['role'] == 'user' else 'Patient'}: {m['content']}"
        for m in messages
    )

    eval_prompt = f"""
You are a medical education evaluator. A medical student just completed a patient consultation.

TRANSCRIPT:
{transcript}

Score the student out of 20 in each area. Be fair but critical.
Reply ONLY with valid JSON — no extra text, no markdown, no backticks.

{{
  "scores": {{
    "history_of_complaint":   {{ "score": 0, "feedback": "one sentence" }},
    "systems_review":         {{ "score": 0, "feedback": "one sentence" }},
    "social_family_history":  {{ "score": 0, "feedback": "one sentence" }},
    "communication":          {{ "score": 0, "feedback": "one sentence" }}
  }},
  "overall_feedback": "2-3 sentences of overall feedback for the student",
  "total": 0
}}
"""

    response = groq_client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=[{"role": "user", "content": eval_prompt}],
        max_tokens=600,
        temperature=0.2,
    )

    raw = response.choices[0].message.content.strip()
    raw = raw.replace("```json", "").replace("```", "").strip()

    try:
        result = json.loads(raw)
    except json.JSONDecodeError:
        raise HTTPException(status_code=500, detail="Could not parse AI score. Try again.")

    result["total"] = sum(v["score"] for v in result["scores"].values())

    db.sessions.update_one(
        {"session_id": req.session_id},
        {"$set": {"score": result, "scored_at": datetime.utcnow()}}
    )

    return result


# ════════════════════════════════════════════════════════
# EMERGENCY TRAINER ROUTES
# ════════════════════════════════════════════════════════

# ── Get all emergency scenarios ──
@app.get("/emergency/scenarios")
def get_emergency_scenarios():
    # Return without detailed action correct/incorrect flags
    # (don't want to expose answers before student attempts)
    result = []
    for s in EMERGENCY_SCENARIOS:
        result.append({
            "id":          s["id"],
            "title":       s["title"],
            "description": s["description"],
            "difficulty":  s["difficulty"],
            "tag":         s["tag"],
            "time_limit":  s["time_limit"],
            "vitals":      s["vitals"],
            "vitals_colors": s["vitals_colors"],
            "actions": [
                {"id": a["id"], "text": a["text"]}
                for a in s["actions"]
            ],
        })
    return result


# ── Score emergency scenario attempt ──
@app.post("/emergency/score")
def score_emergency(req: EmergencyScoreRequest):
    scenario = next((s for s in EMERGENCY_SCENARIOS if s["id"] == req.scenario_id), None)
    if not scenario:
        raise HTTPException(status_code=404, detail="Emergency scenario not found")

    correct_ids   = {a["id"] for a in scenario["actions"] if a["correct"]}
    selected_set  = set(req.selected_actions)

    correct_chosen   = correct_ids & selected_set
    incorrect_chosen = selected_set - correct_ids
    missed_correct   = correct_ids - selected_set

    # Score: 10 points per correct action, -3 per wrong action
    score = (len(correct_chosen) * 10) - (len(incorrect_chosen) * 3)
    score = max(0, score)  # floor at 0
    max_score = len(correct_ids) * 10

    # Time bonus: full marks if completed in under 60% of time limit
    time_bonus = 0
    if req.time_taken <= scenario["time_limit"] * 0.6:
        time_bonus = 5

    # Save to MongoDB
    db.emergency_attempts.insert_one({
        "scenario_id":       req.scenario_id,
        "scenario_title":    scenario["title"],
        "selected_actions":  req.selected_actions,
        "correct_chosen":    list(correct_chosen),
        "incorrect_chosen":  list(incorrect_chosen),
        "missed_correct":    list(missed_correct),
        "score":             score + time_bonus,
        "max_score":         max_score,
        "time_taken":        req.time_taken,
        "time_bonus":        time_bonus,
        "attempted_at":      datetime.utcnow(),
    })

    return {
        "score":             score + time_bonus,
        "max_score":         max_score,
        "time_bonus":        time_bonus,
        "correct_chosen":    list(correct_chosen),
        "incorrect_chosen":  list(incorrect_chosen),
        "missed_correct":    list(missed_correct),
        "explanation":       scenario["explanation"],
        "percentage":        round(((score + time_bonus) / max_score) * 100),
    }


# ── Get emergency attempt history ──
@app.get("/emergency/history")
def emergency_history():
    history = list(
        db.emergency_attempts
        .find({}, {"_id": 0})
        .sort("attempted_at", -1)
        .limit(20)
    )
    return history


# ════════════════════════════════════════════════════════
# MEDICINE CHECKER ROUTES
# ════════════════════════════════════════════════════════

# ── Reload medicines database ──
@app.post("/medicine/reload")
def reload_medicines():
    global DRUG_DB
    DRUG_DB = load_medicines()
    return {"status": "reloaded", "count": len(DRUG_DB)}


# ── Search drug ──
@app.get("/medicine/{drug_name}")
def get_drug(drug_name: str):
    key = drug_name.lower().strip()
    drug = DRUG_DB.get(key)
    if not drug:
        # Try partial match
        for k, v in DRUG_DB.items():
            if key in k or k in key:
                return v
        raise HTTPException(
            status_code=404,
            detail=f"Drug '{drug_name}' not found. Available: {', '.join(DRUG_DB.keys())}"
        )
    return drug


# ── Get all available drugs ──
@app.get("/medicine")
def list_drugs():
    return [
        {"key": k, "name": v["name"], "class": v["class"]}
        for k, v in DRUG_DB.items()
    ]