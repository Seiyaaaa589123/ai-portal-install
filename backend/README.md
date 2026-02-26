# AI 门户后端

- 用户注册/登录（JWT），角色：普通用户/管理员（功能暂不区分）
- 对话请求代理到远程 OpenClaw（`OPENCLAW_BASE_URL`）

## 环境

- Node 20+
- 复制 `.env.example` 为 `.env` 并填写 `JWT_SECRET`、`OPENCLAW_BASE_URL`（及可选 `OPENCLAW_TOKEN`）

## 运行

```bash
npm install
npm run dev
```

- 健康检查：`GET /api/health`
- 注册：`POST /api/auth/register` body `{ "username", "password" }`
- 登录：`POST /api/auth/login` body `{ "username", "password" }` 返回 `{ token, user }`
- 当前用户：`GET /api/auth/me` Header `Authorization: Bearer <token>`
- 对话（需登录）：`POST /api/chat/stream` Header `Authorization: Bearer <token>` body `{ "message", "model?" }`，若 OpenClaw 返回流则转发 SSE

## OpenClaw 接口说明

实际 OpenClaw 网关路径可能为 `/api/chat`、`/v1/chat` 等，请按官方文档修改 `src/routes/chat.js` 中的 `url` 与请求体格式。
