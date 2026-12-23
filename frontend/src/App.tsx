import { useEffect, useState, type FormEvent } from "react";
import { createTask, getTasks, updateTask } from "./services/taskService";
import type { Task } from "./types/task";
import "./App.css";

function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | Task["status"]>("all");
  const [menuOpen, setMenuOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const loadTasks = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getTasks();
      setTasks(data);
    } catch (error) {
      setError("Could not load tasks");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTasks();
  }, []);

  if (loading) {
    return (
      <main className="app-loading" role="status" aria-live="polite">
        Loading tasks...
      </main>
    );
  }

  if (error) {
    return (
      <main className="app-error" role="alert">
        <p>{error}</p>
        <button type="button" onClick={loadTasks}>
          Try again
        </button>
      </main>
    );
  }

  const completedCount = tasks.filter((task) => task.status === "completed").length;
  const pendingCount = tasks.filter((task) => task.status === "pending").length;
  const completionRate = tasks.length
    ? Math.round((completedCount / tasks.length) * 100)
    : 0;
  const visibleTasks = tasks.filter((task) => {
    const matchesFilter = filter === "all" || task.status === filter;
    const matchesSearch =
      task.title.toLowerCase().includes(search.toLowerCase()) ||
      task.description.toLowerCase().includes(search.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const handleToggleTask = async (task: Task) => {
    const status = task.status === "completed" ? "pending" : "completed";
    try {
      const updated = await updateTask(task._id, { status });
      setTasks((current) =>
        current.map((item) => (item._id === updated._id ? updated : item)),
      );
    } catch (error) {
      console.error(error);
    }
  };

  const handleCreateTask = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const title = String(form.get("title") || "").trim();
    const description = String(form.get("description") || "").trim();
    const priority = String(form.get("priority") || "medium") as Task["priority"];

    if (!title) {
      setFormError("Add a task title.");
      return;
    }

    setSaving(true);
    setFormError("");
    try {
      const created = await createTask({ title, description, priority });
      setTasks((current) => [created, ...current]);
      setModalOpen(false);
      event.currentTarget.reset();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Could not add task");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="taskflow-app">
      <header className="topbar">
        <a className="brand" href="#" aria-label="TaskFlow dashboard">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M5 18.5 18.5 5M7.5 5H19v11.5" />
            </svg>
          </span>
          <span>TaskElite</span>
        </a>

        <nav className="primary-nav" aria-label="Primary navigation">
          <a className="active" href="#dashboard">Dashboard</a>
          <a href="#tasks">My Tasks</a>
          <a href="#projects">Projects</a>
          <a href="#calendar">Calendar</a>
          <a href="#insights">AI Insights</a>
        </nav>

        <button
          className="menu-button"
          type="button"
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          aria-label="Toggle navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M3 5h14M3 10h14M3 15h14" />
          </svg>
        </button>

        <div className="topbar-actions">
          <label className="filter-control">
            <span>Filter:</span>
            <select
              value={filter}
              onChange={(event) =>
                setFilter(event.target.value as "all" | Task["status"])
              }
              aria-label="Filter tasks"
            >
              <option value="all">All</option>
              <option value="pending">Pending</option>
              <option value="completed">Completed</option>
            </select>
          </label>

          <label className="search-box">
            <span className="sr-only">Search tasks and projects</span>
            <input
              type="search"
              placeholder="Search tasks"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <circle cx="8.5" cy="8.5" r="4.5" />
              <path d="m12 12 4 4" />
            </svg>
          </label>

          <button className="icon-button" type="button" aria-label="Notifications">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M18 8.7a6 6 0 0 0-12 0c0 7-3 7-3 8.3h18C21 15.7 18 15.7 18 8.7Z" />
              <path d="M9.5 20h5" />
            </svg>
          </button>

          <button className="icon-button" type="button" aria-label="Settings">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-1.8 1.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-2.6V20a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L7.6 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 6.4 14h-.2v-2.6h.2A1.7 1.7 0 0 0 8 10.4a1.7 1.7 0 0 0-.3-1.9l-.1-.1L9.4 6.6l.1.1a1.7 1.7 0 0 0 1.9.3A1.7 1.7 0 0 0 12.4 5v-.2H15V5a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 8l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2V14H21a1.7 1.7 0 0 0-1.6 1Z" />
            </svg>
          </button>

          <button className="avatar" type="button" aria-label="Open profile">
            JA
          </button>
        </div>
      </header>

      {menuOpen && (
        <nav id="mobile-navigation" className="mobile-nav" aria-label="Mobile navigation">
          <a href="#dashboard" onClick={() => setMenuOpen(false)}>Dashboard</a>
          <a href="#tasks" onClick={() => setMenuOpen(false)}>My Tasks</a>
          <a href="#projects" onClick={() => setMenuOpen(false)}>Projects</a>
          <a href="#calendar" onClick={() => setMenuOpen(false)}>Calendar</a>
          <a href="#insights" onClick={() => setMenuOpen(false)}>AI Insights</a>
        </nav>
      )}

      <section className="dashboard-heading" aria-labelledby="dashboard-title">
        <div className="greeting">
          <div className="date-context">
            <span>Today</span>
            <span aria-hidden="true">•</span>
            <time dateTime="2026-12-24">Dec 24</time>
          </div>
          <h1 id="dashboard-title">Good morning, Jahangir!</h1>
          <p>{pendingCount} tasks need your attention today.</p>
        </div>

        <div className="heading-actions">
          <button
            className="add-task-button"
            type="button"
            onClick={() => setModalOpen(true)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
            <span>Add Task</span>
          </button>
        </div>
      </section>

      <section className="kpi-grid" aria-label="Task summary">
        <a className="kpi-card kpi-blue" href="#projects">
          <div>
            <span>Total Projects</span>
            <strong>{Math.max(3, Math.ceil(tasks.length / 2))}</strong>
          </div>
          <small>3 active projects</small>
        </a>
        <a className="kpi-card kpi-violet" href="#tasks">
          <div>
            <span>Total Tasks</span>
            <strong>{tasks.length}</strong>
          </div>
          <small>{visibleTasks.length} visible now</small>
        </a>
        <a className="kpi-card kpi-amber" href="#tasks">
          <div>
            <span>On Going</span>
            <strong>{pendingCount}</strong>
          </div>
          <small>{pendingCount ? "Needs attention" : "All clear"}</small>
        </a>
        <a className="kpi-card kpi-green" href="#tasks">
          <div>
            <span>Completed</span>
            <strong>{completedCount}</strong>
          </div>
          <small>{completionRate}% completion</small>
        </a>
      </section>

      <section className="workspace-grid">
        <article className="panel task-panel" id="tasks">
          <header className="panel-header">
            <div>
              <span className="panel-kicker">Focus today</span>
              <h2>Active Tasks</h2>
            </div>
            <a href="#tasks">View all</a>
          </header>

          {visibleTasks.length === 0 ? (
            <div className="empty-state">
              <span aria-hidden="true">✓</span>
              <h3>No tasks match this view</h3>
              <p>Clear the search or filter to show more tasks.</p>
              <button type="button" onClick={() => { setSearch(""); setFilter("all"); }}>
                Clear filters
              </button>
            </div>
          ) : (
            <div className="task-list">
              {visibleTasks.slice(0, 6).map((task) => (
                <div className="task-row" key={task._id}>
                  <button
                    className={`task-toggle ${task.status === "completed" ? "is-complete" : ""}`}
                    type="button"
                    aria-label={
                      task.status === "completed"
                        ? `Mark ${task.title} pending`
                        : `Complete ${task.title}`
                    }
                    aria-pressed={task.status === "completed"}
                    onClick={() => handleToggleTask(task)}
                  >
                    {task.status === "completed" && (
                      <svg viewBox="0 0 16 16" aria-hidden="true">
                        <path d="m3 8 3 3 7-7" />
                      </svg>
                    )}
                  </button>
                  <div className="task-copy">
                    <h3>{task.title}</h3>
                    <p>{task.description || "No description added"}</p>
                  </div>
                  <span className={`priority priority-${task.priority}`}>
                    {task.priority}
                  </span>
                  <time dateTime={task.updatedAt}>
                    {task.status === "completed" ? "Completed" : "Today"}
                  </time>
                  <button className="row-menu" type="button" aria-label={`More actions for ${task.title}`}>
                    <svg viewBox="0 0 20 20" aria-hidden="true">
                      <circle cx="10" cy="4" r="1" />
                      <circle cx="10" cy="10" r="1" />
                      <circle cx="10" cy="16" r="1" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          )}
        </article>

        <aside className="side-stack" id="projects">
          <article className="panel project-panel">
            <header className="panel-header">
              <div>
                <span className="panel-kicker">This week</span>
                <h2>Project Progress</h2>
              </div>
              <a href="#projects">View all</a>
            </header>
            <div className="project-list">
              {[
                { name: "Website Refresh", meta: "UX and engineering", progress: 78, color: "blue" },
                { name: "Mobile Redesign", meta: "Design system", progress: 62, color: "violet" },
                { name: "Launch Checklist", meta: "Release prep", progress: 46, color: "green" },
              ].map((project) => (
                <div className="project-item" key={project.name}>
                  <span className={`project-icon ${project.color}`} aria-hidden="true">
                    {project.name.charAt(0)}
                  </span>
                  <div className="project-content">
                    <div className="project-title">
                      <strong>{project.name}</strong>
                      <span>{project.progress}%</span>
                    </div>
                    <p>{project.meta}</p>
                    <div
                      className="progress-track"
                      role="progressbar"
                      aria-label={`${project.name} progress`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={project.progress}
                    >
                      <span className={project.color} style={{ width: `${project.progress}%` }} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </article>

          <article className="panel insight-panel" id="insights">
            <div>
              <span className="panel-kicker">AI Insight</span>
              <h2>Keep your momentum</h2>
              <p>You complete more tasks before noon. Protect a 45-minute focus block today.</p>
            </div>
            <a href="#calendar">View plan <span aria-hidden="true">→</span></a>
          </article>
        </aside>
      </section>

      {modalOpen && (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setModalOpen(false)}>
          <section
            className="task-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-task-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <header>
              <div>
                <span>New task</span>
                <h2 id="add-task-title">Add Task</h2>
              </div>
              <button type="button" aria-label="Close" onClick={() => setModalOpen(false)}>×</button>
            </header>
            <form onSubmit={handleCreateTask}>
              <label>
                Title
                <input name="title" type="text" placeholder="What needs to be done?" autoFocus />
              </label>
              <label>
                Description
                <textarea name="description" rows={3} placeholder="Add context" />
              </label>
              <label>
                Priority
                <select name="priority" defaultValue="medium">
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </label>
              {formError && <p className="form-error" role="alert">{formError}</p>}
              <footer>
                <button type="button" className="secondary-button" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="primary-button" disabled={saving}>
                  {saving ? "Adding..." : "Add task"}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}

export default App;