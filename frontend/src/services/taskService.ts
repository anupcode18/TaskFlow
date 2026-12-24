import type { Task, TasksResponse } from "../types/task";

const API_URL = "http://localhost:3000/api/tasks";

export const getTasks = async (): Promise<Task[]> => {
  const response = await fetch(API_URL);

  if (!response.ok) {
    throw new Error("Failed to fetch tasks");
  }

  const result: TasksResponse = await response.json();

  return result.data;
};

export const createTask = async (
  task: Pick<Task, "title" | "description" | "priority">,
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
  updates: Partial<Pick<Task, "title" | "description" | "priority" | "status">>,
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
