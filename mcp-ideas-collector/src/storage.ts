import fs from "fs/promises";
import path from "path";
import { TodoItem, TodoItemSchema } from "./types.js";

const DATA_DIR = path.resolve("./data");
const TODOS_PATH = path.join(DATA_DIR, "todos.json");

async function ensureDataFileExists(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(TODOS_PATH);
  } catch {
    await fs.writeFile(TODOS_PATH, "[]", "utf-8");
  }
}

export async function loadTodos(): Promise<TodoItem[]> {
  await ensureDataFileExists();
  const raw = await fs.readFile(TODOS_PATH, "utf-8");
  const parsed = JSON.parse(raw) as unknown[];
  return parsed
    .map((item) => {
      const result = TodoItemSchema.safeParse(item);
      return result.success ? result.data : undefined;
    })
    .filter((t): t is TodoItem => Boolean(t))
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
}

export async function saveTodos(todos: TodoItem[]): Promise<void> {
  await ensureDataFileExists();
  const sorted = [...todos].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  await fs.writeFile(TODOS_PATH, JSON.stringify(sorted, null, 2), "utf-8");
}