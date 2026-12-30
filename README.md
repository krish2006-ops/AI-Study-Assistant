# 🎓 AI Study Assistant

An AI-powered study companion designed to help students learn smarter, understand difficult topics, organize their studies, and prepare for exams.

## 🚀 Features

- **AI Chat Tutor:** Ask questions and get easy-to-understand explanations.
- **Notes Summarizer:** Convert lengthy study notes into concise summaries.
- **Quiz Generator:** Generate multiple-choice questions for practice.
- **Study Planner:** Create structured study schedules.
- **Task Manager:** Add, track, complete, and delete study tasks.
- **Flashcards:** Practice concepts using interactive flashcards.
- **PDF Assistant:** Upload PDF documents and generate study summaries.

## 🛠️ Technologies Used

**Frontend**
- React
- Vite
- JavaScript
- HTML
- CSS
- React Markdown
- Remark GFM

**Backend**
- Python
- FastAPI
- SQLite
- Google Gemini API

## 📂 Project Structure

```text
AI Study Assistant/
│
├── backend/
│   ├── main.py
│   ├── requirements.txt
│   └── .env.example
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   ├── package.json
│   └── index.html
│
├── .gitignore
└── README.md
```

## ⚙️ Installation and Setup

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd "AI Study Assistant"
```

### 2. Backend Setup

```bash
cd backend
python -m venv .venv
```

Activate the virtual environment on Windows:

```powershell
.venv\Scripts\activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Create a `.env` file inside the backend folder and add your Gemini API key:

```env
GEMINI_API_KEY=your_gemini_api_key
```

Start the backend:

```bash
python main.py
```

Backend runs at: `http://127.0.0.1:8000`

API documentation: `http://127.0.0.1:8000/docs`

### 3. Frontend Setup

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at: `http://localhost:5173`

## 🔐 Environment Variables

The Gemini API key is stored in the backend `.env` file.

**Never upload your actual API key to GitHub.**

## 📸 Screenshots

Screenshots of the application will be added here.

## 🎯 Project Goal

To make studying easier and more interactive by combining AI-powered learning tools, study planning, and task management in one application.

## 👩‍💻 Developer

Developed as a personal project to explore AI integration, full-stack development, and practical application building.