# AI 门户前端

- React 18 + Vite
- 路由：首页、对话、网页任务、技能、定时任务、设置；登录/注册后进入
- 对话页：聊天气泡、模型选择、调用后端 `/api/chat/stream`（代理到 OpenClaw）

## 运行

```bash
npm install
npm run dev
```

默认 `http://localhost:5173`，API 通过 Vite 代理到 `http://localhost:3000`。请先启动后端。
