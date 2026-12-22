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
