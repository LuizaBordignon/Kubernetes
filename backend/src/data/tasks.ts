import type { Task } from "../types/task";

let nextId = 3;

const tasks: Task[] = [
  { id: 1, title: "Criar API com Elysia e TypeScript", done: true },
  { id: 2, title: "Subir aplicação no Kubernetes", done: false },
];

export function listTasks(): Task[] {
  return tasks;
}

export function createTask(title: string): Task {
  const task: Task = {
    id: nextId++,
    title: title.trim(),
    done: false,
  };
  tasks.push(task);
  return task;
}

export function updateTask(
  id: number,
  data: { title?: string; done?: boolean }
): Task | null {
  const task = tasks.find((item) => item.id === id);
  if (!task) return null;

  if (data.title !== undefined) {
    task.title = data.title.trim();
  }
  if (data.done !== undefined) {
    task.done = data.done;
  }
  return task;
}

export function deleteTask(id: number): boolean {
  const index = tasks.findIndex((item) => item.id === id);
  if (index === -1) return false;

  tasks.splice(index, 1);
  return true;
}
