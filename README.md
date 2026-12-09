# MedSim: Clinical Readiness Trainer

MedSim is a practice platform for final-year MBBS students who are about to start their medical internship. It gives them realistic patient cases and timed emergency scenarios to work through, with feedback on every decision. Students can make mistakes and learn from them here, before they face real patients.

Built as a B.E. final-year major project in Computer Science and Engineering.

## Why MedSim

The move from final-year MBBS to internship is hard. Interns suddenly have to diagnose patients, order the right tests and choose treatments quickly, often in busy wards with little time to think. Before this point most of their learning comes from books and from watching seniors, so they rarely get to practise making these decisions themselves or get feedback straight away.
MedSim lets students practise those decisions as often as they want, at any time, with feedback after every answer.

## Features

### Clinical Case Simulator
Students get a patient case and choose the diagnosis, the investigations to order and the treatment. The app checks their choices against standard clinical guidelines and gives structured feedback.

### Voice-based patient simulation
Students can talk to an AI-generated patient using their voice and hear the patient answer back, so a consultation feels closer to the real thing. Speech input and spoken replies use the browser's Web Speech API, and the patient is played by Llama 3.3 70B running on Groq.

### Emergency Quick Response Trainer
Emergency cases come with a countdown of 30 to 60 seconds per case, like a casualty ward where there's no time to look things up.

### AI feedback on each session
After a practice session, the AI reviews the student's answers and gives performance feedback.

### Intern Log
Every decision the student makes is saved automatically, along with the feedback and the key learning points, so students can look back and track their progress.

### Quick Medicine Reminder and Safety Checker
Look up a medicine to see dosage guidance, side effects, safety warnings and possible interactions with other drugs.

## How it works

MedSim uses a three-tier setup: a React frontend, a FastAPI backend and a MongoDB database.
```mermaid
flowchart LR
    A[React web dashboard] -->|REST API| B[FastAPI backend]
    B --> C[(MongoDB Atlas)]
    B --> D[Groq: Llama 3.3 70B]
    A --> E[Web Speech API]
```
- The frontend has the dashboard, the case simulator, the emergency trainer with its live timer, the Intern Log with progress tracking, and the medicine checker.
- The backend serves the cases, checks answers, runs the emergency timer, scores each session, saves to the Intern Log and answers medicine safety queries.
- The database stores the clinical cases, the medicine data, each student's Intern Log and their session history.

## Tech stack

- Frontend: React, JavaScript
- Backend: Python, FastAPI
- Database: MongoDB Atlas
- AI: Llama 3.3 70B through the Groq API
- Voice: Web Speech API

## Running it locally

You need Node.js, Python 3, a MongoDB Atlas connection string and a Groq API key.

Backend:

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload
```

Add your MongoDB connection string and Groq API key to a `.env` file in the backend folder before starting it.

Frontend, in a second terminal:

```bash
cd frontend
npm install
npm start
```

Use Chrome or Edge to try the voice features.

## Testing

The app was tested with MBBS students to check that it was easy to use, that each feature worked and that the emergency timer was accurate.

## Disclaimer

MedSim is a student project built for learning and practice. It is not a medical device, and its cases, feedback and medicine information should not be used to make decisions about real patients.
