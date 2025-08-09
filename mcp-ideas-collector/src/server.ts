import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import { randomUUID } from "crypto";
import { AddIdeaInputSchema, TodoItem } from "./types.js";
import { loadTodos, saveTodos } from "./storage.js";
import { createWebhookServer } from "./webhook.js";
import { startFileCollector } from "./fileCollector.js";

async function main() {
  const server = new Server({
    name: "mcp-ideas-collector",
    version: "0.1.0",
  });

  const tools: Tool[] = [
    {
      name: "add_idea",
      description: "Add a new idea summary to the todo list with current timestamp.",
      inputSchema: {
        type: "object",
        properties: {
          summary: { type: "string" },
        },
        required: ["summary"],
      },
    },
    {
      name: "list_todos",
      description: "List all todos sorted by creation time ascending.",
      inputSchema: { type: "object", properties: {} },
    },
    {
      name: "clear_todos",
      description: "Clear all todos (dangerous).",
      inputSchema: {
        type: "object",
        properties: { confirm: { const: true } },
        required: ["confirm"],
      },
    },
  ];

  server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools }));

  server.setRequestHandler(CallToolRequestSchema, async (req) => {
    const name = req.params.name;
    const args = (req.params.arguments ?? {}) as unknown;

    if (name === "add_idea") {
      const parsed = AddIdeaInputSchema.safeParse(args);
      if (!parsed.success) {
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ error: "Invalid arguments", issues: parsed.error.issues }, null, 2),
            },
          ],
          isError: true,
        } as any;
      }
      const { summary } = parsed.data as z.infer<typeof AddIdeaInputSchema>;
      const item: TodoItem = {
        id: randomUUID(),
        summary,
        createdAt: new Date().toISOString(),
        source: "tool",
      };
      const todos = await loadTodos();
      todos.push(item);
      await saveTodos(todos);
      return { content: [{ type: "text", text: JSON.stringify(item) }] };
    }

    if (name === "list_todos") {
      const todos = await loadTodos();
      return { content: [{ type: "text", text: JSON.stringify(todos, null, 2) }] };
    }

    if (name === "clear_todos") {
      const confirm = (args as any).confirm === true;
      if (!confirm) {
        return { content: [{ type: "text", text: "Missing confirm: true" }], isError: true } as any;
      }
      await saveTodos([]);
      return { content: [{ type: "text", text: "cleared" }] };
    }

    return { content: [{ type: "text", text: `Unknown tool: ${name}` }], isError: true } as any;
  });

  if (process.env.WEBHOOK !== "false") {
    const port = Number(process.env.WEBHOOK_PORT || 39001);
    createWebhookServer(port);
  }
  if (process.env.FILE_COLLECTOR !== "false") {
    startFileCollector();
  }

  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});