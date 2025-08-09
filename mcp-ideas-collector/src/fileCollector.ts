import chokidar from "chokidar";
import fs from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import { loadTodos, saveTodos } from "./storage.js";
import { TodoItem } from "./types.js";

export function startFileCollector(inboxPath: string = path.resolve("./inbox.md")) {
  const watcher = chokidar.watch(inboxPath, { ignoreInitial: false, awaitWriteFinish: true });

  async function scanFileAndIngest() {
    try {
      const content = await fs.readFile(inboxPath, "utf-8");
      const lines = content
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter((s) => s && !s.startsWith("#"));

      if (lines.length === 0) return;

      const todos = await loadTodos();
      for (const line of lines) {
        const already = todos.find((t) => t.summary === line);
        if (already) continue;
        const item: TodoItem = {
          id: randomUUID(),
          summary: line,
          createdAt: new Date().toISOString(),
          source: "file",
        };
        todos.push(item);
      }
      await saveTodos(todos);
    } catch (err) {
      console.error("[fileCollector]", err);
    }
  }

  watcher.on("add", scanFileAndIngest);
  watcher.on("change", scanFileAndIngest);

  return watcher;
}