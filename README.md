# AI 工具门户

集中 OpenClaw、Claude、OpenAI 等的统一门户：登录后使用对话、网页任务、技能、定时任务、多步任务；OpenClaw 部署在海外节点，门户后端代理请求并做鉴权与限流。

## 结构

- **backend**：Node.js + Express，用户注册/登录（JWT）、OpenClaw 对话代理、技能/网页任务/定时任务/设置/多步任务 API，限流中间件。
- **frontend**：React + Vite + Tailwind CSS，按 stitch_ai_web_automation_task_center 设计稿（NeoPortal 风格）：顶栏 Logo + 主导航、工作台卡片、对话三栏布局、网页任务左右分栏、技能卡片网格、定时任务表格、设置左侧子导航 + 钉钉/Lark 卡片。

## 本地运行

1. **后端**  
   ```bash
   cd backend
   cp .env.example .env
   # 编辑 .env：JWT_SECRET、OPENCLAW_BASE_URL（海外节点 OpenClaw 地址）
   npm install && npm run dev
   ```
2. **前端**  
   ```bash
   cd frontend
   npm install && npm run dev
   ```
3. 浏览器打开 `http://localhost:5173`，注册/登录后使用。

## 部署 OpenClaw（海外节点）

见同目录上级的 [OpenClaw海外节点部署操作指南.md](../OpenClaw海外节点部署操作指南.md)。

## 测试与上线

见 [测试与上线检查清单.md](./测试与上线检查清单.md)。

## 上线部署

1. **环境变量**：在生产环境 `.env` 中配置 `JWT_SECRET`、`OPENCLAW_BASE_URL`、`OPENCLAW_TOKEN`（若需），可选 `DAILY_CHAT_LIMIT`（每人每日对话次数，0 表示不限制）。
2. **前端**：在 `frontend` 目录执行 `npm run build`，将生成的 `dist` 部署到静态托管或与后端同机通过反向代理提供。
3. **后端**：以 `NODE_ENV=production node src/index.js` 或 `npm start` 运行；确保能访问海外节点上的 OpenClaw 地址。
4. **HTTPS**：对外公网访问时建议使用 Nginx/Caddy 等反向代理为门户与 OpenClaw 配置 HTTPS。

---

## 下一步你需要做什么

1. **安装依赖并启动**
   - 在项目根目录下，分别进入 `backend` 和 `frontend`，各执行一次 `npm install`。
   - 在 `backend` 下执行 `cp .env.example .env`（已有 `.env` 可跳过），按需改 `JWT_SECRET`；`OPENCLAW_BASE_URL` 可先不改，未配置时对话会提示「OpenClaw 服务未配置」。
   - 先启动后端：在 `backend` 下执行 `npm run dev`（默认 http://localhost:3000）。
   - 再启动前端：在 `frontend` 下执行 `npm run dev`（默认 http://localhost:5173）。

2. **本地验证**
   - 浏览器打开 http://localhost:5173，先注册一个账号再登录。
   - 依次点：首页、对话、网页任务、技能、定时任务、多步任务、设置，确认页面正常、无报错；对话在未配置 OpenClaw 时会显示明确错误提示，属预期。

3. **（可选）部署 OpenClaw 后联调**
   - 按同目录上级的 [OpenClaw海外节点部署操作指南.md](../OpenClaw海外节点部署操作指南.md) 在海外 VPS 上部署 OpenClaw，拿到 `OPENCLAW_BASE_URL` 和（若需要）`OPENCLAW_TOKEN`。
   - 在 `backend/.env` 中填入上述两项，重启后端；再在门户对话页发送消息，确认能收到 OpenClaw 回复。
   - 按 [测试与上线检查清单.md](./测试与上线检查清单.md) 做多用户与安全测试，再按「上线部署」小节做生产部署。
