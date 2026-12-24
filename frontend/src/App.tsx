import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  createProject,
  createTask,
  deleteTask,
  getProjects,
  getTasks,
  updateTask,
} from "./services/taskService";
import { useTheme } from "./theme";
import type { Project, Task } from "./types/task";
import "./App.css";

const projectColors = ["blue", "violet", "green"];

const navigation = [
  { label: "Dashboard", href: "#dashboard" },
  { label: "My Tasks", href: "#tasks" },
  { label: "Projects", href: "#projects" },
  { label: "Calendar", href: "#calendar" },
];

function getTaskProjectId(project: Task["project"]) {
  return typeof project === "string" ? project : project?._id ?? "";
}

function getTaskProjectName(project: Task["project"], projects: Project[]) {
  if (typeof project === "string") {
    return projects.find((item) => item._id === project)?.name;
  }
  return project?.name;
}

function getDateKey(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function formatDateKey(
  dateKey: string,
  options: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" },
) {
  return new Intl.DateTimeFormat(
    undefined,
    options,
  ).format(new Date(`${dateKey}T12:00:00`));
}

function App() {
  const { theme, toggleTheme } = useTheme();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | Task["status"]>("all");
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [activeRoute, setActiveRoute] = useState(
    window.location.hash || "#dashboard",
  );
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState(() => getDateKey(new Date()));
  const [hideCompleted, setHideCompleted] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [savingProject, setSavingProject] = useState(false);
  const [projectFormError, setProjectFormError] = useState("");
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [actionFeedback, setActionFeedback] = useState<{
    message: string;
    isError: boolean;
  } | null>(null);

  const loadDashboardData = useCallback(async () => {
    try {
      const [taskData, projectData] = await Promise.all([
        getTasks(),
        getProjects(),
      ]);
      setTasks(taskData);
      setProjects(projectData);
      setError("");
    } catch (error) {
      setError("Could not load dashboard data");
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    const loadInitialTasks = async () => {
      try {
        const [taskData, projectData] = await Promise.all([
          getTasks(),
          getProjects(),
        ]);
        if (active) {
          setTasks(taskData);
          setProjects(projectData);
        }
      } catch (error) {
        if (active) {
          setError("Could not load dashboard data");
          console.error(error);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadInitialTasks();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const syncRoute = () => setActiveRoute(window.location.hash || "#dashboard");
    window.addEventListener("hashchange", syncRoute);
    return () => window.removeEventListener("hashchange", syncRoute);
  }, []);

  if (loading) {
    return (
      <main className="app-loading" role="status" aria-live="polite">
        Loading your workspace...
      </main>
    );
  }

  if (error) {
    return (
      <main className="app-error" role="alert">
        <p>{error}</p>
        <button
          type="button"
          onClick={() => {
            setLoading(true);
            setError("");
            void loadDashboardData();
          }}
        >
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
  const now = new Date();
  const greeting =
    now.getHours() < 12
      ? "Good morning"
      : now.getHours() < 17
        ? "Good afternoon"
        : "Good evening";
  const localDate = getDateKey(now);
  const calendarYear = calendarMonth.getFullYear();
  const calendarMonthIndex = calendarMonth.getMonth();
  const firstWeekday = (new Date(calendarYear, calendarMonthIndex, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(calendarYear, calendarMonthIndex + 1, 0).getDate();
  const calendarCellCount = Math.ceil((firstWeekday + daysInMonth) / 7) * 7;
  const calendarCells = Array.from({ length: calendarCellCount }, (_, index) => {
    const day = index - firstWeekday + 1;
    if (day < 1 || day > daysInMonth) return null;

    const dateKey = getDateKey(new Date(calendarYear, calendarMonthIndex, day));
    const dueCount = tasks.filter(
      (task) => task.dueDate?.slice(0, 10) === dateKey,
    ).length;
    return { day, dateKey, dueCount };
  });
  const calendarTitle = new Intl.DateTimeFormat(undefined, {
    month: "long",
    year: "numeric",
  }).format(calendarMonth);
  const selectedDateTasks = tasks.filter(
    (task) => task.dueDate?.slice(0, 10) === selectedDate,
  );
  const visibleTasks = tasks.filter((task) => {
    const matchesFilter = filter === "all" || task.status === filter;
    const matchesCompleted =
      pendingCount > 0 || !hideCompleted || task.status !== "completed";
    const matchesSearch =
      task.title.toLowerCase().includes(search.toLowerCase()) ||
      task.description.toLowerCase().includes(search.toLowerCase()) ||
      (getTaskProjectName(task.project, projects) ?? "")
        .toLowerCase()
        .includes(search.toLowerCase());
    return matchesFilter && matchesCompleted && matchesSearch;
  });

  const handleToggleTask = async (task: Task) => {
    const status = task.status === "completed" ? "pending" : "completed";
    try {
      const updated = await updateTask(task._id, { status });
      setTasks((current) =>
        current.map((item) => (item._id === updated._id ? updated : item)),
      );
      setActionFeedback({
        message: status === "completed" ? "Task completed." : "Task marked pending.",
        isError: false,
      });
    } catch (error) {
      console.error(error);
      setActionFeedback({
        message: error instanceof Error ? error.message : "Could not update task.",
        isError: true,
      });
    }
  };

  const openAddTask = () => {
    setEditingTask(null);
    setFormError("");
    setModalOpen(true);
  };

  const openEditTask = (task: Task) => {
    setEditingTask(task);
    setFormError("");
    setModalOpen(true);
  };

  const handleSaveTask = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const title = String(form.get("title") || "").trim();
    const description = String(form.get("description") || "").trim();
    const priority = String(form.get("priority") || "medium") as Task["priority"];
    const project = String(form.get("project") || "") || null;
    const dueDate = String(form.get("dueDate") || "") || null;

    if (!title) {
      setFormError("Add a task title.");
      return;
    }

    setSaving(true);
    setFormError("");
    try {
      if (editingTask) {
        const updated = await updateTask(editingTask._id, {
          title,
          description,
          priority,
          project,
          dueDate,
        });
        setTasks((current) =>
          current.map((task) => (task._id === updated._id ? updated : task)),
        );
        setActionFeedback({ message: "Task saved.", isError: false });
      } else {
        const created = await createTask({
          title,
          description,
          priority,
          project,
          dueDate,
        });
        setTasks((current) => [created, ...current]);
        setActionFeedback({ message: "Task added.", isError: false });
      }

      setModalOpen(false);
      setEditingTask(null);
      formElement.reset();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Could not save task");
    } finally {
      setSaving(false);
    }
  };

  const handleCreateProject = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const name = String(form.get("name") || "").trim();
    const description = String(form.get("description") || "").trim();

    if (!name) {
      setProjectFormError("Add a project name.");
      return;
    }

    setSavingProject(true);
    setProjectFormError("");
    try {
      const project = await createProject({ name, description });
      setProjects((current) => [project, ...current]);
      setProjectModalOpen(false);
      setActionFeedback({ message: "Project created.", isError: false });
      formElement.reset();
    } catch (error) {
      setProjectFormError(
        error instanceof Error ? error.message : "Could not create project.",
      );
    } finally {
      setSavingProject(false);
    }
  };

  const changeCalendarMonth = (amount: number) => {
    const nextMonth = new Date(
      calendarYear,
      calendarMonthIndex + amount,
      1,
    );
    setCalendarMonth(nextMonth);
    setSelectedDate(getDateKey(nextMonth));
  };

  const handleDeleteTask = async () => {
    if (!deletingTask) return;

    setDeleting(true);
    setDeleteError("");
    try {
      await deleteTask(deletingTask._id);
      setTasks((current) =>
        current.filter((task) => task._id !== deletingTask._id),
      );
      setActionFeedback({ message: "Task deleted.", isError: false });
      setDeletingTask(null);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not delete task.";
      setDeleteError(message);
      console.error(error);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <main className="taskflow-app" id="dashboard">
      <header className="topbar">
        <a className="brand" href="#dashboard" aria-label="TaskElite dashboard">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M5 18.5 18.5 5M7.5 5H19v11.5" />
            </svg>
          </span>
          <span>TaskElite</span>
        </a>

        <nav className="primary-nav" aria-label="Primary navigation">
          {navigation.map((item) => (
            <a
              key={item.href}
              className={activeRoute === item.href ? "active" : ""}
              href={item.href}
              aria-current={activeRoute === item.href ? "page" : undefined}
            >
              {item.label}
            </a>
          ))}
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
          <button
            className="search-toggle"
            type="button"
            aria-label={searchOpen ? "Close search" : "Open search"}
            aria-expanded={searchOpen}
            onClick={() => setSearchOpen((open) => !open)}
          >
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <circle cx="8.5" cy="8.5" r="4.5" />
              <path d="m12 12 4 4" />
            </svg>
          </button>

          <label className={`search-box ${searchOpen ? "is-open" : ""}`}>
            <span className="sr-only">Search tasks</span>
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

          <button
            className="icon-button theme-toggle"
            type="button"
            aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
            aria-pressed={theme === "dark"}
            onClick={toggleTheme}
          >
            {theme === "light" ? (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M20.2 15.1A8.3 8.3 0 0 1 8.9 3.8 8.4 8.4 0 1 0 20.2 15.1Z" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
              </svg>
            )}
          </button>

          <button className="icon-button notification-button" type="button" aria-label="Notifications">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M18 8.7a6 6 0 0 0-12 0c0 7-3 7-3 8.3h18C21 15.7 18 15.7 18 8.7Z" />
              <path d="M9.5 20h5" />
            </svg>
          </button>

          <button className="icon-button settings-button" type="button" aria-label="Settings">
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
          {navigation.map((item) => (
            <a
              key={item.href}
              className={activeRoute === item.href ? "active" : ""}
              href={item.href}
              aria-current={activeRoute === item.href ? "page" : undefined}
              onClick={() => setMenuOpen(false)}
            >
              {item.label}
            </a>
          ))}
        </nav>
      )}

      <section className="dashboard-heading" aria-labelledby="dashboard-title">
        <div className="greeting">
          <div className="date-context">
            <span>Today</span>
            <span aria-hidden="true">•</span>
            <time dateTime={localDate}>
              {new Intl.DateTimeFormat(undefined, {
                month: "short",
                day: "numeric",
                year: "numeric",
              }).format(now)}
            </time>
          </div>
          <h1 id="dashboard-title">{greeting}, Jahangir!</h1>
          <p>{pendingCount} pending tasks in your workspace.</p>
        </div>

        <div className="heading-actions">
          <button
            className="add-task-button"
            type="button"
            onClick={openAddTask}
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
            <strong>{projects.length}</strong>
          </div>
          <small>Projects in this workspace</small>
        </a>
        <a className="kpi-card kpi-violet" href="#tasks">
          <div>
            <span>Total Tasks</span>
            <strong>{tasks.length}</strong>
          </div>
          <small>All tasks in this workspace</small>
        </a>
        <a className="kpi-card kpi-amber" href="#tasks">
          <div>
            <span>On Going</span>
            <strong>{pendingCount}</strong>
          </div>
          <small>Pending across this workspace</small>
        </a>
        <a className="kpi-card kpi-green" href="#tasks">
          <div>
            <span>Completed</span>
            <strong>{completedCount}</strong>
          </div>
          <small>{completionRate}% of workspace tasks</small>
        </a>
      </section>

      <section className="workspace-grid">
        <article className="panel task-panel" id="tasks">
          <header className="panel-header">
            <div>
              <span className="panel-kicker">Your workspace</span>
              <h2>Active Tasks</h2>
            </div>
            <div className="panel-tools">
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
              {pendingCount === 0 && completedCount > 0 && (
                <button
                  className={`hide-completed ${hideCompleted ? "selected" : ""}`}
                  type="button"
                  aria-pressed={hideCompleted}
                  onClick={() => setHideCompleted((hidden) => !hidden)}
                >
                  {hideCompleted ? "Show completed" : "Hide completed"}
                </button>
              )}
              <a href="#tasks">View all</a>
            </div>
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
                    {(getTaskProjectName(task.project, projects) || task.tags?.length) && (
                      <div className="task-metadata">
                        {getTaskProjectName(task.project, projects) && (
                          <span className="project-tag">
                            {getTaskProjectName(task.project, projects)}
                          </span>
                        )}
                        {task.tags?.map((tag) => (
                          <span className="task-tag" key={tag}>{tag}</span>
                        ))}
                      </div>
                    )}
                  </div>
                  <span className={`task-status ${task.status}`}>
                    {task.status === "completed" ? (
                      <>
                        <svg viewBox="0 0 16 16" aria-hidden="true">
                          <path d="m3 8 3 3 7-7" />
                        </svg>
                        Completed
                      </>
                    ) : "Pending"}
                  </span>
                  <span className={`priority priority-${task.priority}`}>
                    {task.priority}
                  </span>
                  <time
                    className={
                      task.dueDate && task.dueDate.slice(0, 10) < localDate
                        ? "is-overdue"
                        : ""
                    }
                    dateTime={task.dueDate ?? task.createdAt}
                  >
                    {task.dueDate
                      ? `${task.dueDate.slice(0, 10) < localDate ? "Overdue" : "Due"} ${formatDateKey(task.dueDate.slice(0, 10))}`
                      : `Created ${formatDateKey(task.createdAt.slice(0, 10))}`}
                  </time>
                  <details className="task-actions">
                    <summary className="row-menu" aria-label={`Actions for ${task.title}`}>
                      <svg viewBox="0 0 20 20" aria-hidden="true">
                        <circle cx="10" cy="4" r="1" />
                        <circle cx="10" cy="10" r="1" />
                        <circle cx="10" cy="16" r="1" />
                      </svg>
                    </summary>
                    <div className="task-action-menu">
                      <button
                        type="button"
                        onClick={(event) => {
                          event.currentTarget.closest("details")?.removeAttribute("open");
                          openEditTask(task);
                        }}
                      >
                        Edit task
                      </button>
                      <button
                        className="delete-action"
                        type="button"
                        onClick={(event) => {
                          event.currentTarget.closest("details")?.removeAttribute("open");
                          setDeleteError("");
                          setDeletingTask(task);
                        }}
                      >
                        Delete task
                      </button>
                    </div>
                  </details>
                </div>
              ))}
            </div>
          )}
        </article>

        <aside className="side-stack" id="projects">
          <article className="panel project-panel">
            <header className="panel-header">
              <div>
                <span className="panel-kicker">Your workspace</span>
                <h2>Project Progress</h2>
              </div>
              <button
                className="panel-action"
                type="button"
                onClick={() => {
                  setProjectFormError("");
                  setProjectModalOpen(true);
                }}
              >
                <span aria-hidden="true">+</span> New project
              </button>
            </header>
            {projects.length === 0 ? (
              <div className="project-empty">
                <p>No projects yet. Create one to group related tasks.</p>
                <button
                  type="button"
                  onClick={() => {
                    setProjectFormError("");
                    setProjectModalOpen(true);
                  }}
                >
                  Create your first project
                </button>
              </div>
            ) : (
              <div className="project-list">
                {projects.map((project, index) => {
                  const linkedTasks = tasks.filter(
                    (task) => getTaskProjectId(task.project) === project._id,
                  );
                  const completedProjectTasks = linkedTasks.filter(
                    (task) => task.status === "completed",
                  ).length;
                  const progress = linkedTasks.length
                    ? Math.round((completedProjectTasks / linkedTasks.length) * 100)
                    : 0;
                  const color = projectColors[index % projectColors.length];

                  return (
                    <div className="project-item" key={project._id}>
                      <span className={`project-icon ${color}`} aria-hidden="true">
                        {project.name.charAt(0)}
                      </span>
                      <div className="project-content">
                        <div className="project-title">
                          <strong>{project.name}</strong>
                          <span>{progress}%</span>
                        </div>
                        <p>
                          {project.description ||
                            `${linkedTasks.length} ${linkedTasks.length === 1 ? "task" : "tasks"}`}
                        </p>
                        <div
                          className="progress-track"
                          role="progressbar"
                          aria-label={`${project.name} task completion`}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={progress}
                          aria-valuetext={`${completedProjectTasks} of ${linkedTasks.length} tasks completed`}
                        >
                          <span className={color} style={{ width: `${progress}%` }} />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </article>

          <article className="panel upcoming-panel calendar-panel" id="calendar">
            <header className="calendar-header">
              <div>
                <span className="panel-kicker">Due dates</span>
                <h2>Calendar</h2>
              </div>
              <div className="calendar-month-control">
                <button
                  type="button"
                  aria-label="Previous month"
                  onClick={() => changeCalendarMonth(-1)}
                >
                  ‹
                </button>
                <strong>{calendarTitle}</strong>
                <button
                  type="button"
                  aria-label="Next month"
                  onClick={() => changeCalendarMonth(1)}
                >
                  ›
                </button>
              </div>
            </header>

            <div className="calendar-weekdays" aria-hidden="true">
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
                <span key={day}>{day}</span>
              ))}
            </div>

            <div className="calendar-grid" aria-label={calendarTitle}>
              {calendarCells.map((cell, index) =>
                cell ? (
                  <button
                    key={cell.dateKey}
                    className={[
                      "calendar-day",
                      cell.dateKey === selectedDate ? "selected" : "",
                      cell.dateKey === localDate ? "today" : "",
                      cell.dueCount ? "has-due-tasks" : "",
                    ].filter(Boolean).join(" ")}
                    type="button"
                    aria-label={`${formatDateKey(cell.dateKey, {
                      weekday: "long",
                      month: "long",
                      day: "numeric",
                      year: "numeric",
                    })}${cell.dueCount ? `, ${cell.dueCount} ${cell.dueCount === 1 ? "task" : "tasks"} due` : ""}`}
                    aria-pressed={cell.dateKey === selectedDate}
                    aria-current={cell.dateKey === localDate ? "date" : undefined}
                    onClick={() => setSelectedDate(cell.dateKey)}
                  >
                    <span>{cell.day}</span>
                    {cell.dueCount > 0 && (
                      <span className="calendar-day-indicator" aria-hidden="true">
                        {cell.dueCount}
                      </span>
                    )}
                  </button>
                ) : (
                  <span className="calendar-day-spacer" key={`empty-${index}`} />
                ),
              )}
            </div>

            <section className="selected-date-panel" aria-live="polite">
              <h3>{formatDateKey(selectedDate, { weekday: "long", month: "long", day: "numeric" })}</h3>
              {selectedDateTasks.length ? (
                <ul className="calendar-task-list">
                  {selectedDateTasks.map((task) => (
                    <li key={task._id}>
                      <a href="#tasks">{task.title}</a>
                      <span className={task.status}>
                        {task.status === "completed" ? "Done" : "Due"}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>No tasks due on this date.</p>
              )}
            </section>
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
                <span>{editingTask ? "Update task" : "New task"}</span>
                <h2 id="add-task-title">{editingTask ? "Edit Task" : "Add Task"}</h2>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => {
                  setModalOpen(false);
                  setEditingTask(null);
                }}
              >
                ×
              </button>
            </header>
            <form onSubmit={handleSaveTask}>
              <label>
                Title
                <input
                  name="title"
                  type="text"
                  placeholder="What needs to be done?"
                  defaultValue={editingTask?.title ?? ""}
                  autoFocus
                />
              </label>
              <label>
                Description
                <textarea
                  name="description"
                  rows={3}
                  placeholder="Add context"
                  defaultValue={editingTask?.description ?? ""}
                />
              </label>
              <label>
                Priority
                <select name="priority" defaultValue={editingTask?.priority ?? "medium"}>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </label>
              <label>
                Project
                <select
                  name="project"
                  defaultValue={getTaskProjectId(editingTask?.project)}
                >
                  <option value="">No project</option>
                  {projects.map((project) => (
                    <option value={project._id} key={project._id}>
                      {project.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Due date
                <input
                  name="dueDate"
                  type="date"
                  defaultValue={editingTask?.dueDate?.slice(0, 10) ?? ""}
                />
              </label>
              {formError && <p className="form-error" role="alert">{formError}</p>}
              <footer>
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => {
                    setModalOpen(false);
                    setEditingTask(null);
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className="primary-button" disabled={saving}>
                  {saving
                    ? editingTask
                      ? "Saving..."
                      : "Adding..."
                    : editingTask
                      ? "Save changes"
                      : "Add task"}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}

      {projectModalOpen && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={() => {
            if (!savingProject) setProjectModalOpen(false);
          }}
        >
          <section
            className="task-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-project-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <header>
              <div>
                <span>Workspace</span>
                <h2 id="create-project-title">New project</h2>
              </div>
              <button
                type="button"
                aria-label="Close"
                disabled={savingProject}
                onClick={() => setProjectModalOpen(false)}
              >
                ×
              </button>
            </header>
            <form onSubmit={handleCreateProject}>
              <label>
                Project name
                <input
                  name="name"
                  type="text"
                  maxLength={100}
                  placeholder="For example, Website refresh"
                  autoFocus
                  required
                />
              </label>
              <label>
                Description
                <textarea
                  name="description"
                  rows={3}
                  maxLength={500}
                  placeholder="What is this project about?"
                />
              </label>
              {projectFormError && (
                <p className="form-error" role="alert">{projectFormError}</p>
              )}
              <footer>
                <button
                  type="button"
                  className="secondary-button"
                  disabled={savingProject}
                  onClick={() => setProjectModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="primary-button"
                  disabled={savingProject}
                >
                  {savingProject ? "Creating..." : "Create project"}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}

      {deletingTask && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={() => {
            if (!deleting) setDeletingTask(null);
          }}
        >
          <section
            className="task-modal confirm-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-task-title"
            aria-describedby="delete-task-description"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <header>
              <div>
                <span>Delete task</span>
                <h2 id="delete-task-title">Delete “{deletingTask.title}”?</h2>
              </div>
            </header>
            <div className="confirm-content">
              <p id="delete-task-description">
                This removes the task permanently. You can’t undo this action.
              </p>
              {deleteError && <p className="form-error" role="alert">{deleteError}</p>}
              <footer>
                <button
                  type="button"
                  className="secondary-button"
                  disabled={deleting}
                  onClick={() => setDeletingTask(null)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="danger-button"
                  disabled={deleting}
                  onClick={handleDeleteTask}
                >
                  {deleting ? "Deleting..." : "Delete task"}
                </button>
              </footer>
            </div>
          </section>
        </div>
      )}

      {actionFeedback && (
        <div
          className={`action-toast ${actionFeedback.isError ? "is-error" : ""}`}
          role={actionFeedback.isError ? "alert" : "status"}
        >
          <span>{actionFeedback.message}</span>
          <button
            type="button"
            aria-label="Dismiss message"
            onClick={() => setActionFeedback(null)}
          >
            ×
          </button>
        </div>
      )}
    </main>
  );
}

export default App;