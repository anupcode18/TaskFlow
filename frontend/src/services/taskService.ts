import type {
  Project,
  ProjectsResponse,
  Task,
  TasksResponse,
} from "../types/task";

const API_URL = "http://localhost:3000/api/tasks";
const PROJECTS_API_URL = "http://localhost:3000/api/projects";

export const getProjects = async (): Promise<Project[]> => {
  const response = await fetch(PROJECTS_API_URL);

  if (!response.ok) {
    throw new Error("Failed to fetch projects");
  }

  const result: ProjectsResponse = await response.json();
  return result.data;
};

export const createProject = async (
  project: Pick<Project, "name" | "description">,
): Promise<Project> => {
  const response = await fetch(PROJECTS_API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(project),
  });
  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Failed to create project");
  }

  return result.data;
};

export const getTasks = async (): Promise<Task[]> => {
  const response = await fetch(API_URL);

  if (!response.ok) {
    throw new Error("Failed to fetch tasks");
  }

  const result: TasksResponse = await response.json();

  return result.data;
};

export const createTask = async (
  task: Pick<Task, "title" | "description" | "priority"> & {
    project?: string | null;
    dueDate?: string | null;
  },
): Promise<Task> => {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(task),
  });
  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Failed to create task");
  }

  return result.data;
};

export const updateTask = async (
  id: string,
  updates: Partial<Pick<Task, "title" | "description" | "priority" | "status">> & {
    project?: string | null;
    dueDate?: string | null;
  },
): Promise<Task> => {
  const response = await fetch(`${API_URL}/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(updates),
  });
  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Failed to update task");
  }

  return result.data;
};

export const deleteTask = async (id: string): Promise<void> => {
  const response = await fetch(`${API_URL}/${id}`, { method: "DELETE" });
  const result: { message?: string } = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Failed to delete task");
  }
};
