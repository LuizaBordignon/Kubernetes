import { Elysia, t } from "elysia";
import {
  createTask,
  deleteTask,
  listTasks,
  updateTask,
} from "../data/tasks";

export const taskRoutes = new Elysia({ prefix: "/tasks" })
  .get("/", () => listTasks())
  .post(
    "/",
    ({ body, set }) => {
      const title = body.title.trim();
      if (!title) {
        set.status = 400;
        return { error: "O título não pode estar vazio." };
      }
      set.status = 201;
      return createTask(title);
    },
    {
      body: t.Object({
        title: t.String(),
      }),
    }
  )
  .patch(
    "/:id",
    ({ params, body, set }) => {
      const id = Number(params.id);
      const updated = updateTask(id, body);
      if (!updated) {
        set.status = 404;
        return { error: "Tarefa não encontrada." };
      }
      return updated;
    },
    {
      body: t.Object({
        title: t.Optional(t.String()),
        done: t.Optional(t.Boolean()),
      }),
    }
  )
  .delete("/:id", ({ params, set }) => {
    const id = Number(params.id);
    const removed = deleteTask(id);
    if (!removed) {
      set.status = 404;
      return { error: "Tarefa não encontrada." };
    }
    return { deleted: true, id };
  });
