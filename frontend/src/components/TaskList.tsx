import type { Task } from "../types/task";

interface TaskListProps {
  tasks: Task[];
}

function TaskList({ tasks }: TaskListProps) {
  if (tasks.length === 0) {
    return <p>No tasks found.</p>;
  }

  return (
    <ul>
      {tasks.map((task) => (
        <li key={task._id}>
          <h2>{task.title}</h2>
          <p>{task.description}</p>
          <p>
            Priority: {task.priority} | Status: {task.status}
          </p>
        </li>
      ))}
    </ul>
  );
}

export default TaskList;