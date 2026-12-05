import { Elysia } from "elysia";
import { cors } from "@elysiajs/cors";
import { taskRoutes } from "./routes/tasks";

const port = Number(process.env.PORT) || 3000;

const app = new Elysia()
  .use(cors())
  .get("/", () => ({ message: "API de Tarefas rodando!" }))
  .get("/health", () => ({ status: "ok" }))
  .get("/crash", () => {
    process.exit(1);
  })
  .use(taskRoutes)
  .listen(port);

console.log(
  `🦊 Elysia is running at ${app.server?.hostname}:${app.server?.port}`
);
