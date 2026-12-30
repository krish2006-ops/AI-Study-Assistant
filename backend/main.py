
import os
import sqlite3
import io
import random

from contextlib import asynccontextmanager
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from google import genai
from pypdf import PdfReader

load_dotenv()

API_KEY = os.getenv("GEMINI_API_KEY")

client = genai.Client(api_key=API_KEY) if API_KEY else None

DB_PATH = "study_assistant.db"


# DATABASE SETUP

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def setup_database():
    conn = get_db()

    conn.execute("""
        CREATE TABLE IF NOT EXISTS tasks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            subject TEXT DEFAULT 'General',
            duration INTEGER DEFAULT 30,
            completed INTEGER DEFAULT 0
        )
    """)

    conn.execute("""
        CREATE TABLE IF NOT EXISTS study_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            activity TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    conn.commit()
    conn.close()


@asynccontextmanager
async def lifespan(app: FastAPI):
    setup_database()
    yield


# FASTAPI APPLICATION

app = FastAPI(
    title="AI Study Assistant API",
    description="AI-powered learning and study management platform",
    version="1.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "https://krish2006-ops.github.io",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# REQUEST MODELS

class ChatRequest(BaseModel):
    question: str


class SummaryRequest(BaseModel):
    notes: str


class QuizRequest(BaseModel):
    topic: str
    count: int = 5


class PlanRequest(BaseModel):
    subjects: str
    hours: int = 3


class TaskRequest(BaseModel):
    title: str
    subject: str = "General"
    duration: int = 30


# AI HELPER

def ask_ai(prompt: str):
    if not client:
        raise HTTPException(
            status_code=500,
            detail="Gemini API key is missing. Configure backend/.env"
        )

    try:
        response = client.models.generate_content(
            model="gemini-3.5-flash-lite",
            contents=prompt
        )

        return response.text

    except Exception as e:
        raise HTTPException(
            status_code=502,
            detail=f"Gemini API request failed: {str(e)}"
        )


# HOME AND HEALTH

@app.get("/")
def home():
    return {
        "message": "AI Study Assistant Backend is running",
        "version": "1.0.0"
    }


@app.get("/api/health")
def health():
    return {
        "status": "healthy",
        "database": "connected",
        "ai_configured": bool(client)
    }


# AI CHAT TUTOR

@app.post("/api/chat")
def chat(request: ChatRequest):
    answer = ask_ai(
        "You are a friendly AI tutor helping college students. "
        "Explain concepts in simple English, step by step. "
        "Use examples when useful.\n\n"
        f"Student question: {request.question}"
    )

    save_history("AI Chat Tutor")

    return {"answer": answer}


# NOTES SUMMARIZER

@app.post("/api/summarize")
def summarize(request: SummaryRequest):
    if not request.notes.strip():
        raise HTTPException(
            status_code=400,
            detail="Notes cannot be empty"
        )

    answer = ask_ai(
        "Summarize these study notes in simple English. "
        "Use headings, important points, definitions, and examples. "
        "Do not invent facts not present in the notes.\n\n"
        f"Notes:\n{request.notes}"
    )

    save_history("Notes Summarizer")

    return {"summary": answer}


# QUIZ GENERATOR

@app.post("/api/quiz")
def generate_quiz(request: QuizRequest):
    count = max(1, min(request.count, 15))

    answer = ask_ai(
        f"Create {count} multiple-choice questions about "
        f"{request.topic} for a college student.\n"
        "Provide four options per question and identify the "
        "correct answer with a brief explanation.\n"
        "Use a clear numbered format."
    )

    save_history("Quiz Generator")

    return {"quiz": answer}


# STUDY PLAN GENERATOR

@app.post("/api/study-plan")
def generate_plan(request: PlanRequest):
    hours = max(1, min(request.hours, 12))

    answer = ask_ai(
        f"Create a practical study plan for {hours} hours. "
        f"Subjects: {request.subjects}. "
        "Include time blocks, breaks, revision, and practice. "
        "Present it in a clear timetable."
    )

    save_history("Study Planner")

    return {"plan": answer}


# PDF ASSISTANT

@app.post("/api/pdf")
async def analyze_pdf(file: UploadFile = File(...)):
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=400,
            detail="Please upload a PDF file"
        )

    content = await file.read()

    if len(content) > 10 * 1024 * 1024:
        raise HTTPException(
            status_code=413,
            detail="PDF must be smaller than 10 MB"
        )

    try:
        reader = PdfReader(io.BytesIO(content))

        if reader.is_encrypted:
            raise HTTPException(
                status_code=400,
                detail="Encrypted PDFs are not supported"
            )

        text = "\n".join(
            page.extract_text() or ""
            for page in reader.pages
        )

    except HTTPException:
        raise

    except Exception:
        raise HTTPException(
            status_code=400,
            detail="Could not read the PDF"
        )

    if not text.strip():
        raise HTTPException(
            status_code=400,
            detail="No readable text found in PDF"
        )

    text = text[:50000]

    answer = ask_ai(
        "Analyze these study document contents. "
        "Give a simple summary, important concepts, "
        "and five useful revision questions.\n\n"
        f"Document:\n{text}"
    )

    save_history("PDF Assistant")

    return {
        "filename": file.filename,
        "summary": answer
    }


# STUDY TASK MANAGEMENT

@app.get("/api/tasks")
def get_tasks():
    conn = get_db()

    tasks = conn.execute(
        "SELECT * FROM tasks ORDER BY id DESC"
    ).fetchall()

    conn.close()

    return [dict(task) for task in tasks]


@app.post("/api/tasks")
def create_task(request: TaskRequest):
    conn = get_db()

    cursor = conn.execute(
        """
        INSERT INTO tasks (title, subject, duration)
        VALUES (?, ?, ?)
        """,
        (request.title, request.subject, request.duration)
    )

    conn.commit()

    task_id = cursor.lastrowid

    conn.close()

    return {
        "message": "Task created successfully",
        "id": task_id
    }


@app.put("/api/tasks/{task_id}")
def update_task(task_id: int):
    conn = get_db()

    cursor = conn.execute(
        """
        UPDATE tasks
        SET completed = CASE
            WHEN completed = 0 THEN 1
            ELSE 0
        END
        WHERE id = ?
        """,
        (task_id,)
    )

    conn.commit()

    if cursor.rowcount == 0:
        conn.close()
        raise HTTPException(
            status_code=404,
            detail="Task not found"
        )

    conn.close()

    return {"message": "Task updated successfully"}


@app.delete("/api/tasks/{task_id}")
def delete_task(task_id: int):
    conn = get_db()

    cursor = conn.execute(
        "DELETE FROM tasks WHERE id = ?",
        (task_id,)
    )

    conn.commit()

    if cursor.rowcount == 0:
        conn.close()
        raise HTTPException(
            status_code=404,
            detail="Task not found"
        )

    conn.close()

    return {"message": "Task deleted successfully"}


# STUDY HISTORY

def save_history(activity):
    conn = get_db()

    conn.execute(
        "INSERT INTO study_history (activity) VALUES (?)",
        (activity,)
    )

    conn.commit()
    conn.close()


@app.get("/api/history")
def get_history():
    conn = get_db()

    history = conn.execute(
        "SELECT * FROM study_history ORDER BY id DESC LIMIT 50"
    ).fetchall()

    conn.close()

    return [dict(item) for item in history]


@app.get("/api/stats")
def get_stats():
    conn = get_db()

    total = conn.execute(
        "SELECT COUNT(*) FROM tasks"
    ).fetchone()[0]

    completed = conn.execute(
        "SELECT COUNT(*) FROM tasks WHERE completed = 1"
    ).fetchone()[0]

    activities = conn.execute(
        "SELECT COUNT(*) FROM study_history"
    ).fetchone()[0]

    conn.close()

    return {
        "total_tasks": total,
        "completed_tasks": completed,
        "study_activities": activities
    }


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "main:app",
        host="127.0.0.1",
        port=8000,
        reload=True
    )
