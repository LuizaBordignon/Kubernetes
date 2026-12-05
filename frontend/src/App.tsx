import { FormEvent, useEffect, useState } from "react";
import { createTask, deleteTask, getTasks, updateTask } from "./services/api";
import type { Task } from "./types/task";

export function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [newTitle, setNewTitle] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadTasks();
  }, []);

  async function loadTasks() {
    try {
      setError(null);
      setLoading(true);
      const data = await getTasks();
      setTasks(data);
    } catch {
      setError("Não foi possível carregar as tarefas. O backend está rodando?");
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed) return;

    try {
      setError(null);
      const created = await createTask(trimmed);
      setTasks((prev) => [...prev, created]);
      setNewTitle("");
    } catch {
      setError("Erro ao criar tarefa.");
    }
  }

  async function handleToggle(task: Task) {
    try {
      setError(null);
      const updated = await updateTask(task.id, { done: !task.done });
      setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)));
    } catch {
      setError("Erro ao atualizar tarefa.");
    }
  }

  function startEditing(task: Task) {
    setEditingId(task.id);
    setEditingTitle(task.title);
  }

  async function handleSaveEdit(id: number) {
    const trimmed = editingTitle.trim();
    if (!trimmed) return;

    try {
      setError(null);
      const updated = await updateTask(id, { title: trimmed });
      setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
      setEditingId(null);
      setEditingTitle("");
    } catch {
      setError("Erro ao salvar edição.");
    }
  }

  async function handleDelete(id: number) {
    try {
      setError(null);
      await deleteTask(id);
      setTasks((prev) => prev.filter((t) => t.id !== id));
    } catch {
      setError("Erro ao remover tarefa.");
    }
  }

  return (
    <main className="container">
      <header className="header">
        <h1>Lista de Tarefas</h1>
        <p>CRUD simples com Elysia + TypeScript + React</p>
      </header>

      <form className="form" onSubmit={handleCreate}>
        <input
          type="text"
          placeholder="Digite uma nova tarefa..."
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
        />
        <button type="submit">Adicionar</button>
      </form>

      {error && <p className="error">{error}</p>}

      {loading ? (
        <p className="status">Carregando tarefas...</p>
      ) : tasks.length === 0 ? (
        <p className="status">Nenhuma tarefa cadastrada.</p>
      ) : (
        <ul className="list">
          {tasks.map((task) => (
            <li key={task.id} className="item">
              <input
                type="checkbox"
                checked={task.done}
                onChange={() => handleToggle(task)}
              />

              {editingId === task.id ? (
                <div className="edit-group">
                  <input
                    type="text"
                    value={editingTitle}
                    onChange={(e) => setEditingTitle(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => handleSaveEdit(task.id)}
                  >
                    Salvar
                  </button>
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => setEditingId(null)}
                  >
                    Cancelar
                  </button>
                </div>
              ) : (
                <>
                  <span className={task.done ? "title done" : "title"}>
                    {task.title}
                  </span>
                  <div className="actions">
                    <button
                      type="button"
                      className="secondary"
                      onClick={() => startEditing(task)}
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      className="danger"
                      onClick={() => handleDelete(task.id)}
                    >
                      Excluir
                    </button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
