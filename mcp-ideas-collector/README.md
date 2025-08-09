## MCP Ideas Collector

- Tools
  - add_idea: 添加创意摘要到待办
  - list_todos: 列出按时间排序的待办
  - clear_todos: 清空待办（危险）
- 数据持久化: `data/todos.json`
- 可选自动采集:
  - Webhook: POST /ideas { "summary": "..." }
  - File collector: 监听 `inbox.md`

### 本地运行（独立）

```bash
WEBHOOK_PORT=39001 npm start
```

健康检查: `GET http://localhost:39001/health`

新增创意: `POST http://localhost:39001/ideas` with JSON body `{ "summary": "..." }`

### 作为 MCP 服务器

配置在客户端中为 stdio 服务器，命令为：

```json
{
  "mcpServers": {
    "ideas": {
      "command": "node",
      "args": ["dist/server.js"],
      "env": {
        "WEBHOOK": "true",
        "WEBHOOK_PORT": "39001",
        "FILE_COLLECTOR": "true"
      },
      "cwd": "/workspace/mcp-ideas-collector"
    }
  }
}
```