import express from "express";
import { randomUUID } from "crypto";
import { AddIdeaInputSchema, TodoItem } from "./types.js";
import { loadTodos, saveTodos } from "./storage.js";

export function createWebhookServer(port: number = 39001) {
  const app = express();
  app.use(express.json());

  app.get("/health", (_req, res) => res.json({ ok: true }));

  app.post("/ideas", async (req, res) => {
    const result = AddIdeaInputSchema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({ error: "Invalid payload", issues: result.error.issues });
    }

    const { summary } = result.data;
    const newItem: TodoItem = {
      id: randomUUID(),
      summary,
      createdAt: new Date().toISOString(),
      source: "webhook",
    };

    const todos = await loadTodos();
    todos.push(newItem);
    await saveTodos(todos);

    return res.status(201).json({ ok: true, item: newItem });
  });

  const server = app.listen(port, () => {
    console.error(`[webhook] listening on http://localhost:${port}`);
  });

  return { app, server };
}