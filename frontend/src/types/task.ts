export type TaskPriority = "low" | "medium" | "high";
export type TaskStatus = "pending" | "completed";

export interface Project {
  _id: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectReference {
  _id: string;
  name: string;
}

export interface Task {
  _id: string;
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  project?: string | ProjectReference | null;
  dueDate?: string | null;
  tags?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface TasksResponse {
  success: boolean;
  count: number;
  data: Task[];
}

export interface ProjectsResponse {
  success: boolean;
  count: number;
  data: Project[];
}
