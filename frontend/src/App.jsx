
import { useEffect, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import './App.css'
const API = 'https://ai-study-assistant-api-538e.onrender.com'

const tools = [
  { icon: '🤖', title: 'AI Chat Tutor', desc: 'Ask questions and understand difficult topics.', color: 'purple' },
  { icon: '📝', title: 'Notes Summarizer', desc: 'Turn lengthy notes into simple summaries.', color: 'blue' },
  { icon: '🧠', title: 'Quiz Generator', desc: 'Test your knowledge with AI-generated quizzes.', color: 'orange' },
  { icon: '📅', title: 'Study Planner', desc: 'Organize your subjects and study time.', color: 'green' },
  { icon: '🎴', title: 'Flashcards', desc: 'Remember important concepts with flashcards.', color: 'pink' },
  { icon: '📚', title: 'PDF Assistant', desc: 'Learn from your study documents.', color: 'cyan' },
]

const flashcards = [
  { front: 'What is React?', back: 'A JavaScript library for building user interfaces.' },
  { front: 'What is Python?', back: 'A high-level programming language known for simple syntax.' },
  { front: 'What is an API?', back: 'An interface that allows software applications to communicate.' },
]

function cleanAIText(text) {
  if (!text) return ''

  return text
    .replace(/\\([*_#`~>|])/g, '$1')
    .replace(/&#x20;/gi, ' ')
}

function AIResponse({ text }) {
  return (
    <ReactMarkdown remarkPlugins={[remarkGfm]}>
      {cleanAIText(text)}
    </ReactMarkdown>
  )
}

async function apiRequest(path, options = {}) {
  const response = await fetch(`${API}${path}`, options)
  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(data.detail || 'Something went wrong. Please try again.')
  }

  return data
}

function App() {
  const [activePage, setActivePage] = useState('Dashboard')
  const [tasks, setTasks] = useState([])
  const [stats, setStats] = useState({
    total_tasks: 0,
    completed_tasks: 0,
    study_activities: 0,
  })
  const [history, setHistory] = useState([])

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const [question, setQuestion] = useState('')
  const [messages, setMessages] = useState([])

  const [notes, setNotes] = useState('')
  const [summary, setSummary] = useState('')

  const [quizTopic, setQuizTopic] = useState('')
  const [quizCount, setQuizCount] = useState(5)
  const [quiz, setQuiz] = useState('')

  const [subjects, setSubjects] = useState('')
  const [hours, setHours] = useState(3)
  const [studyPlan, setStudyPlan] = useState('')

  const [newTask, setNewTask] = useState('')
  const [newSubject, setNewSubject] = useState('General')
  const [duration, setDuration] = useState(30)

  const [cardIndex, setCardIndex] = useState(0)
  const [showAnswer, setShowAnswer] = useState(false)

  const [pdfFile, setPdfFile] = useState(null)
  const [pdfResult, setPdfResult] = useState('')

  const completedTasks = tasks.filter(task => task.completed).length

  async function loadDashboard() {
    try {
      const [taskData, statsData, historyData] = await Promise.all([
        apiRequest('/api/tasks'),
        apiRequest('/api/stats'),
        apiRequest('/api/history'),
      ])

      setTasks(taskData)
      setStats(statsData)
      setHistory(historyData)
    } catch (err) {
      setError(`Backend connection: ${err.message}`)
    }
  }

  useEffect(() => {
    loadDashboard()
  }, [])

  function clearMessages() {
    setError('')
    setNotice('')
  }

  async function runAction(action) {
    clearMessages()
    setLoading(true)

    try {
      await action()
      await loadDashboard()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function sendMessage() {
    if (!question.trim() || loading) return

    const userQuestion = question.trim()
    setQuestion('')
    setMessages(previous => [
      ...previous,
      { text: userQuestion, sender: 'You' },
    ])

    await runAction(async () => {
      const data = await apiRequest('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: userQuestion }),
      })

      setMessages(previous => [
        ...previous,
        { text: data.answer, sender: 'Tutor' },
      ])
    })
  }

  async function summarizeNotes() {
    if (!notes.trim()) {
      setError('Please enter your notes first.')
      return
    }

    await runAction(async () => {
      const data = await apiRequest('/api/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes }),
      })

      setSummary(data.summary)
    })
  }

  async function generateQuiz() {
    if (!quizTopic.trim()) {
      setError('Please enter a quiz topic.')
      return
    }

    await runAction(async () => {
      const data = await apiRequest('/api/quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: quizTopic,
          count: Number(quizCount),
        }),
      })

      setQuiz(data.quiz)
    })
  }

  async function generateStudyPlan() {
    if (!subjects.trim()) {
      setError('Please enter at least one subject.')
      return
    }

    await runAction(async () => {
      const data = await apiRequest('/api/study-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subjects,
          hours: Number(hours),
        }),
      })

      setStudyPlan(data.plan)
    })
  }

  async function addTask() {
    if (!newTask.trim()) {
      setError('Please enter a task title.')
      return
    }

    await runAction(async () => {
      await apiRequest('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newTask.trim(),
          subject: newSubject.trim() || 'General',
          duration: Number(duration),
        }),
      })

      setNewTask('')
      setNotice('Task added successfully!')
    })
  }

  async function toggleTask(id) {
    await runAction(async () => {
      await apiRequest(`/api/tasks/${id}`, {
  method: 'PUT',
})
      setNotice('Task status updated!')
    })
  }

  async function deleteTask(id) {
    await runAction(async () => {
      await apiRequest(`/api/tasks/${id}`, {
        method: 'DELETE',
      })
      setNotice('Task deleted successfully!')
    })
  }

  async function analyzePDF() {
    if (!pdfFile) {
      setError('Please choose a PDF file first.')
      return
    }

    const formData = new FormData()
    formData.append('file', pdfFile)

    await runAction(async () => {
      const data = await apiRequest('/api/pdf', {
        method: 'POST',
        body: formData,
      })

      setPdfResult(data.summary)
      setNotice(`Successfully analyzed: ${data.filename}`)
    })
  }

  function renderDashboard() {
    return (
      <>
        <section className="welcome">
          <div>
            <span className="eyebrow">YOUR PERSONAL LEARNING SPACE</span>
            <h1>Welcome back, Student! 👋</h1>
            <p>Learn smarter, stay organized, and achieve your goals.</p>
            <button className="primary-btn" onClick={() => setActivePage('AI Chat Tutor')}>
              ✨ Start Learning
            </button>
          </div>
          <div className="welcome-art">🎓</div>
        </section>

        <section className="stats">
          <div className="stat-card">
            <div className="stat-icon purple">📚</div>
            <div><p>Study Activities</p><h2>{stats.study_activities}</h2><small>Recorded activities</small></div>
          </div>
          <div className="stat-card">
            <div className="stat-icon green">✅</div>
            <div><p>Tasks Completed</p><h2>{completedTasks}/{stats.total_tasks}</h2><small>Your study progress</small></div>
          </div>
          <div className="stat-card">
            <div className="stat-icon orange">🔥</div>
            <div><p>Pending Tasks</p><h2>{stats.total_tasks - completedTasks}</h2><small>Keep going!</small></div>
          </div>
          <div className="stat-card">
            <div className="stat-icon blue">⏱️</div>
            <div><p>Completion</p><h2>{stats.total_tasks ? Math.round(completedTasks / stats.total_tasks * 100) : 0}%</h2><small>Task progress</small></div>
          </div>
        </section>

        <section className="section-heading">
          <div><h2>Study Tools</h2><p>Everything you need to study effectively.</p></div>
        </section>

        <section className="tools-grid">
          {tools.map(tool => (
            <div className="tool-card" key={tool.title}>
              <div className={`tool-icon ${tool.color}`}>{tool.icon}</div>
              <h3>{tool.title}</h3>
              <p>{tool.desc}</p>
              <button className="text-btn" onClick={() => setActivePage(tool.title)}>
                Open Tool →
              </button>
            </div>
          ))}
        </section>

        <section className="section-heading">
          <div><h2>Today's Study Tasks</h2><p>Small steps lead to big achievements.</p></div>
          <button className="secondary-btn" onClick={() => setActivePage('Study Planner')}>View Planner →</button>
        </section>

        {renderTasks()}

        <section className="section-heading">
          <div><h2>Recent Study Activity</h2><p>Your latest learning activities.</p></div>
        </section>

        <div className="result-box">
          {history.length === 0
            ? 'Your study activity will appear here.'
            : history.slice(0, 5).map(item => (
              <p key={item.id}>📌 {item.activity} — {item.created_at}</p>
            ))}
        </div>
      </>
    )
  }

  function renderTasks() {
    return (
      <div className="task-list">
        {tasks.length === 0 && <p className="empty-state">No tasks yet. Add your first study task in Study Planner.</p>}
        {tasks.map(task => (
          <div className="task" key={task.id}>
            <input
              type="checkbox"
              checked={Boolean(task.completed)}
              onChange={() => toggleTask(task.id)}
            />
            <div className="task-info">
              <h4 className={task.completed ? 'done' : ''}>{task.title}</h4>
              <p>{task.subject}</p>
            </div>
            <span className="task-time">{task.duration} min</span>
            <button className="delete-btn" onClick={() => deleteTask(task.id)} title="Delete task">✕</button>
          </div>
        ))}
      </div>
    )
  }

  function renderChat() {
    return (
      <div className="workspace">
        <div className="workspace-heading">
          <div className="large-icon purple">🤖</div>
          <h1>AI Chat Tutor</h1>
          <p>Ask questions and explore new concepts with Gemini AI.</p>
        </div>

        <div className="chat-box">
          <div className="chat-message tutor">
            <b>🤖 AI Tutor</b>
            <p>Hello! I'm your AI study tutor. What would you like to learn today?</p>
          </div>

          {messages.map((message, index) => (
            <div className={`chat-message ${message.sender === 'You' ? 'user-message' : 'tutor'}`} key={index}>
              <b>{message.sender === 'You' ? 'You' : '🤖 AI Tutor'}</b>
              <div className="formatted-result chat-formatted">
  <AIResponse text={message.text} />
</div>
            </div>
          ))}
        </div>

        <div className="chat-input">
          <input
            value={question}
            onChange={e => setQuestion(e.target.value)}
            placeholder="Ask your study question..."
            onKeyDown={e => e.key === 'Enter' && sendMessage()}
          />
          <button className="primary-btn" onClick={sendMessage} disabled={loading}>Send ↑</button>
        </div>
        <p className="notice">Powered by Gemini AI through your FastAPI backend.</p>
      </div>
    )
  }

  function renderSummarizer() {
    return (
      <div className="workspace">
        <div className="workspace-heading">
          <div className="large-icon blue">📝</div>
          <h1>Notes Summarizer</h1>
          <p>Turn your notes into quick revision material using AI.</p>
        </div>

        <label>Paste your study notes</label>
        <textarea
          className="big-textarea"
          value={notes}
          onChange={e => setNotes(e.target.value)}
          placeholder="Paste your study notes here..."
        />

        <button className="primary-btn" onClick={summarizeNotes} disabled={loading}>
          {loading ? 'Summarizing...' : '✨ Summarize Notes'}
        </button>

        <div className="result-box">
          <h3>AI Summary</h3>
          <div className="formatted-result">
  {summary ? <AIResponse text={summary} /> : 'Your AI-generated summary will appear here.'}
</div>
        </div>
      </div>
    )
  }

  function renderQuiz() {
    return (
      <div className="workspace">
        <div className="workspace-heading">
          <div className="large-icon orange">🧠</div>
          <h1>Quiz Generator</h1>
          <p>Generate practice questions on any study topic.</p>
        </div>

        <label>Enter quiz topic</label>
        <input
          className="full-input"
          value={quizTopic}
          onChange={e => setQuizTopic(e.target.value)}
          placeholder="Example: Java Inheritance, DBMS, Python..."
        />

        <label className="spaced-label">Number of questions</label>
        <select className="full-input" value={quizCount} onChange={e => setQuizCount(e.target.value)}>
          {[5, 10, 15].map(number => <option key={number} value={number}>{number} questions</option>)}
        </select>

        <button className="primary-btn action-gap" onClick={generateQuiz} disabled={loading}>
          {loading ? 'Generating...' : '✨ Generate AI Quiz'}
        </button>

        {quiz && (
          <div className="result-box">
            <h3>Your AI-Generated Quiz</h3>
            <div className="formatted-result">
  <AIResponse text={quiz} />
</div>
          </div>
        )}
      </div>
    )
  }

  function renderPlanner() {
    return (
      <div className="workspace">
        <div className="workspace-heading">
          <div className="large-icon green">📅</div>
          <h1>Study Planner</h1>
          <p>Create AI study plans and manage your daily tasks.</p>
        </div>

        <h3>Generate an AI Study Plan</h3>
        <label>Subjects to study</label>
        <input
          className="full-input"
          value={subjects}
          onChange={e => setSubjects(e.target.value)}
          placeholder="Example: Java, Python, DBMS"
        />

        <label className="spaced-label">Available study hours</label>
        <select className="full-input" value={hours} onChange={e => setHours(e.target.value)}>
          {[1, 2, 3, 4, 5, 6, 8, 10, 12].map(hour => (
            <option key={hour} value={hour}>{hour} hours</option>
          ))}
        </select>

        <button className="primary-btn action-gap" onClick={generateStudyPlan} disabled={loading}>
          {loading ? 'Creating plan...' : '✨ Generate Study Plan'}
        </button>

        {studyPlan && (
          <div className="result-box">
            <h3>Your AI Study Plan</h3>
            <div className="formatted-result">
  <AIResponse text={studyPlan} />
</div>
          </div>
        )}

        <div className="section-heading">
          <div><h2>Manage Your Tasks</h2><p>Tasks are saved in your SQLite database.</p></div>
        </div>

        <label>Task title</label>
        <input
          className="full-input"
          value={newTask}
          onChange={e => setNewTask(e.target.value)}
          placeholder="Example: Revise Java inheritance"
        />

        <label className="spaced-label">Subject</label>
        <input
          className="full-input"
          value={newSubject}
          onChange={e => setNewSubject(e.target.value)}
          placeholder="Subject name"
        />

        <label className="spaced-label">Duration</label>
        <select className="full-input" value={duration} onChange={e => setDuration(e.target.value)}>
          {[15, 30, 45, 60, 90, 120].map(min => (
            <option key={min} value={min}>{min} minutes</option>
          ))}
        </select>

        <button className="primary-btn action-gap" onClick={addTask} disabled={loading}>+ Add Task</button>

        <div className="section-heading">
          <div><h2>Your Study Tasks</h2><p>{completedTasks} of {tasks.length} completed.</p></div>
        </div>
        {renderTasks()}
      </div>
    )
  }

  function renderFlashcards() {
    const card = flashcards[cardIndex]

    return (
      <div className="workspace">
        <div className="workspace-heading">
          <div className="large-icon pink">🎴</div>
          <h1>Flashcards</h1>
          <p>Practice concepts and strengthen your memory.</p>
        </div>

        <div className="flashcard" onClick={() => setShowAnswer(!showAnswer)}>
          <span>{showAnswer ? 'ANSWER' : 'QUESTION'}</span>
          <h2>{showAnswer ? card.back : card.front}</h2>
          <p>Click the card to flip it</p>
        </div>

        <div className="flash-actions">
          <button className="secondary-btn" onClick={() => {
            setCardIndex((cardIndex + flashcards.length - 1) % flashcards.length)
            setShowAnswer(false)
          }}>← Previous</button>
          <span>{cardIndex + 1} / {flashcards.length}</span>
          <button className="primary-btn" onClick={() => {
            setCardIndex((cardIndex + 1) % flashcards.length)
            setShowAnswer(false)
          }}>Next →</button>
        </div>
        <p className="notice">These are sample flashcards. You can use them to revise basic programming concepts.</p>
      </div>
    )
  }

  function renderPDF() {
    return (
      <div className="workspace">
        <div className="workspace-heading">
          <div className="large-icon cyan">📚</div>
          <h1>PDF Assistant</h1>
          <p>Upload a study document and let Gemini help you understand it.</p>
        </div>

        <div className="result-box">
          <h3>Document Learning</h3>
          <p>Upload a text-based PDF (maximum 10 MB). The assistant will generate a summary, important concepts, and revision questions.</p>
        </div>

        <label>Choose a PDF document</label>
        <input
          type="file"
          accept=".pdf,application/pdf"
          onChange={e => {
            setPdfFile(e.target.files?.[0] || null)
            setPdfResult('')
            clearMessages()
          }}
        />

        {pdfFile && <p className="notice">Selected: {pdfFile.name}</p>}

        <button className="primary-btn action-gap" onClick={analyzePDF} disabled={loading || !pdfFile}>
          {loading ? 'Analyzing PDF...' : '✨ Analyze PDF'}
        </button>

        {pdfResult && (
          <div className="result-box">
            <h3>AI Document Analysis</h3>
            <div className="formatted-result">
  <AIResponse text={pdfResult} />
</div>
          </div>
        )}
      </div>
    )
  }

  function renderPage() {
    switch (activePage) {
      case 'Dashboard': return renderDashboard()
      case 'AI Chat Tutor': return renderChat()
      case 'Notes Summarizer': return renderSummarizer()
      case 'Quiz Generator': return renderQuiz()
      case 'Study Planner': return renderPlanner()
      case 'Flashcards': return renderFlashcards()
      case 'PDF Assistant': return renderPDF()
      default: return renderDashboard()
    }
  }

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">🎓</div>
          <div><h2>StudyAI</h2><span>Learning Companion</span></div>
        </div>

        <p className="nav-label">MENU</p>

        <nav>
          {['Dashboard', 'AI Chat Tutor', 'Notes Summarizer', 'Quiz Generator', 'Study Planner', 'Flashcards', 'PDF Assistant'].map((page, index) => (
            <button
              key={page}
              className={`nav-item ${activePage === page ? 'active' : ''}`}
              onClick={() => {
                setActivePage(page)
                clearMessages()
              }}
            >
              <span>{['🏠', '🤖', '📝', '🧠', '📅', '🎴', '📚'][index]}</span>
              {page}
              {activePage === page && <span className="nav-marker">●</span>}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="student-avatar">S</div>
          <div><b>Student</b><p>Learning Account</p></div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div><span className="topbar-small">YOUR LEARNING SPACE</span><h3>{activePage}</h3></div>
          <div className="topbar-right"><span className="online-dot"></span> Study Mode <div className="top-avatar">S</div></div>
        </header>

        {error && (
          <div className="alert error-alert">
            <span>{error}</span>
            <button onClick={() => setError('')}>✕</button>
          </div>
        )}

        {notice && (
          <div className="alert success-alert">
            <span>{notice}</span>
            <button onClick={() => setNotice('')}>✕</button>
          </div>
        )}

        {loading && <p className="loading-text">Please wait... connecting to your AI Study Assistant.</p>}

        {renderPage()}

        <footer>StudyAI · Your personal learning companion ✨</footer>
      </main>
    </div>
  )
}

export default App
