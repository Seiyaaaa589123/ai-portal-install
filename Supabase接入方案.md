# AI 门户后端 — Supabase 接入方案

本文档说明如何将当前基于 JSON 文件的存储（用户、定时任务、渠道绑定）迁移为使用 **Supabase**（PostgreSQL）作为数据库。

---

## 一、概述

| 当前 | 迁移后 |
|------|--------|
| `backend/data/users.json` | Supabase 表 `portal_users` |
| `backend/data/cron.json` | Supabase 表 `portal_cron_jobs` |
| `backend/data/bindings.json` | Supabase 表 `portal_bindings` |

- **认证**：仍由后端自行实现（bcrypt + JWT），不改用 Supabase Auth，以便保持现有登录/注册接口与前端不变。
- **数据库**：仅用 Supabase 的 PostgreSQL（通过 REST/JS 客户端访问），用于持久化用户、定时任务、渠道绑定。

---

## 二、前置准备

1. 在 [Supabase](https://supabase.com) 创建项目，记下：
   - **Project URL**：`https://xxxx.supabase.co`
   - **anon key**：前端可用的公钥（若以后前端直连再用）
   - **service_role key**：后端用，具备完整表权限，**切勿暴露到前端**

2. 在 Supabase 控制台打开 **SQL Editor**，执行下文「三、表结构」中的 SQL，创建三张表。

---

## 三、环境变量

在 `backend/.env` 中增加：

```env
# Supabase（必填，接入数据库时使用）
SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

- 使用 **service_role key**，便于后端对所有表进行增删改查，无需再配置 RLS（若后续要按用户隔离可再加 RLS）。

---

## 四、表结构（Supabase SQL）

在 Supabase **SQL Editor** 中执行：

```sql
-- 用户表（与现有 users.json 字段对应）
create table if not exists portal_users (
  id text primary key,
  username text not null unique,
  password_hash text not null,
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz default now()
);

create index if not exists idx_portal_users_username on portal_users(username);

-- 定时任务表（与现有 cron.json 对应）
create table if not exists portal_cron_jobs (
  id text primary key,
  user_id text not null references portal_users(id) on delete cascade,
  name text not null default '未命名任务',
  cron_expr text not null default '0 8 * * *',
  message text default '',
  deliver_channel text,
  status text not null default 'active',
  last_run timestamptz,
  runs jsonb default '[]',
  created_at timestamptz default now()
);

create index if not exists idx_portal_cron_jobs_user_id on portal_cron_jobs(user_id);

-- 渠道绑定表（与现有 bindings.json 对应：一个用户一行，dingtalk/lark 各一列）
create table if not exists portal_bindings (
  user_id text primary key references portal_users(id) on delete cascade,
  dingtalk text,
  lark text,
  updated_at timestamptz default now()
);

comment on table portal_users is 'AI 门户用户（本地认证，密码 bcrypt 存于 password_hash）';
comment on table portal_cron_jobs is '用户定时任务';
comment on table portal_bindings is '用户钉钉/Lark 渠道绑定';
```

字段与当前 JSON 的对应关系：

- **portal_users**：`id`、`username`、`password_hash`（原 `passwordHash`）、`role`
- **portal_cron_jobs**：`id`、`user_id`（原 `userId`）、`name`、`cron_expr`（原 `cronExpr`）、`message`、`deliver_channel`（原 `deliverChannel`）、`status`、`last_run`（原 `lastRun`）、`runs`
- **portal_bindings**：`user_id`、`dingtalk`、`lark`

---

## 五、后端改造步骤

### 5.1 安装依赖

在 `backend` 目录执行：

```bash
npm install @supabase/supabase-js
```

### 5.2 创建 Supabase 客户端

新建 `backend/src/db/supabase.js`（或 `backend/src/lib/supabase.js`）：

```javascript
import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  console.warn('SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY 未配置，将使用 JSON 文件存储');
}

export const supabase = url && key
  ? createClient(url, key, { auth: { persistSession: false } })
  : null;
```

- 当未配置 Supabase 时，`supabase` 为 `null`，可在 store 中保留「有 DB 用 DB，无 DB 用 JSON」的兼容逻辑（可选）。

### 5.3 重写 store：用户（users.js）

用 Supabase 替代读写在 `data/users.json` 的逻辑，接口保持不变：`getUsers()`、`saveUser(user)`。

- **getUsers**：`supabase.from('portal_users').select('*')`，将返回的 `password_hash`、`role` 等映射为当前代码中的 `passwordHash`、`role`（或统一改为 snake_case）。
- **saveUser**：按 `id` 存在则 `update`，否则 `insert`；写入时把 `passwordHash` 转为 `password_hash`。

若需兼容“无 Supabase 时仍用 JSON”，可在 `users.js` 开头判断 `supabase` 是否为 `null`，为 null 则走现有 fs 逻辑，否则走 Supabase。

### 5.4 重写 store：定时任务（cron.js）

- **getCronJobs**：`supabase.from('portal_cron_jobs').select('*')`，将列名转为当前使用的 camelCase（如 `user_id` → `userId`，`cron_expr` → `cronExpr`）。
- **saveCronJob**：按 `id` 存在则 `update`，否则 `insert`；字段名转为 snake_case 写入。
- **deleteCronJob(id)**：`supabase.from('portal_cron_jobs').delete().eq('id', id)`。

同样可保留“无 Supabase 时用 JSON”的分支。

### 5.5 重写 store：渠道绑定（bindings.js）

- **getBinding(userId)**：`supabase.from('portal_bindings').select('dingtalk, lark').eq('user_id', userId).single()`，若无记录则返回 `{ dingtalk: null, lark: null }`。
- **setBinding(userId, channel, value)**：对 `portal_bindings` 做 upsert（`user_id` 为 key），更新对应 `dingtalk` 或 `lark` 列，并更新 `updated_at`。

现有路由（`auth.js`、`cron.js`、`settings.js`）仅依赖上述 store 接口，**无需改路由签名**，只需保证返回数据结构与现在一致（如 `user` 含 `id/username/role`，不含 `passwordHash`）。

---

## 六、数据迁移（可选）

若已有 `data/users.json`、`cron.json`、`bindings.json` 需要导入 Supabase：

1. **用户**：读 `users.json`，对每条 `id/username/passwordHash/role` 做 `insert` 到 `portal_users`（列名 `password_hash`）。
2. **定时任务**：读 `cron.json`，字段映射为 snake_case 后插入 `portal_cron_jobs`。
3. **渠道绑定**：读 `bindings.json`，按 `userId` 遍历，每个用户一条 `portal_bindings` 记录，填 `dingtalk`、`lark`。

可写一次性脚本（如 `backend/scripts/migrate-to-supabase.js`）读取 JSON 并调用 Supabase 客户端插入，执行前请备份现有 JSON。

---

## 七、安全与运维建议

- **密钥**：仅在后端使用 `SUPABASE_SERVICE_ROLE_KEY`，不要写入前端或提交到仓库。
- **密码**：继续使用 bcrypt 哈希存入 `password_hash`，与当前逻辑一致。
- **备份**：Supabase 控制台可配置自动备份；重要上线前可再导出一份数据。
- **RLS**：若未来希望用 Supabase 的 Row Level Security，可为三张表按 `user_id`/`id` 增加策略；当前方案用 service_role 在后端统一鉴权（JWT 校验后按 `req.user.id` 过滤）即可。

---

## 八、验收要点

- 配置好 `SUPABASE_URL` 与 `SUPABASE_SERVICE_ROLE_KEY` 后，注册、登录、/me 正常。
- 定时任务列表、创建、删除、执行历史接口行为与现有一致。
- 设置页渠道绑定读写与现有一致。
- 可选：关闭环境变量时回退到 JSON 存储，或直接报错提示必须配置 DB，以符合“生产必须用数据库”的要求。

按上述步骤即可将 AI 门户后端接入 Supabase，账号密码与业务数据均落在 Supabase（PostgreSQL）中，便于扩展与运维。
