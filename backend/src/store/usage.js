import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataPath = path.join(__dirname, '../../data/usage.json');

function ensureDataDir() {
  const dir = path.dirname(dataPath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(dataPath)) fs.writeFileSync(dataPath, '{}');
}

function read() {
  ensureDataDir();
  return JSON.parse(fs.readFileSync(dataPath, 'utf8'));
}

function write(data) {
  ensureDataDir();
  fs.writeFileSync(dataPath, JSON.stringify(data, null, 2));
}

/** 记录一次用量。type: 'chat' | 'webTask' | 'multiStep'，meta 可选 { sessionId, url, taskId } */
export function recordUsage(userId, type, meta = {}) {
  const data = read();
  if (!data[userId]) data[userId] = { chat: 0, webTask: 0, multiStep: 0, recent: [] };
  const u = data[userId];
  if (type === 'chat') u.chat += 1;
  else if (type === 'webTask') u.webTask += 1;
  else if (type === 'multiStep') u.multiStep += 1;
  u.recent = u.recent || [];
  u.recent.unshift({ type, at: new Date().toISOString(), ...meta });
  u.recent = u.recent.slice(0, 50);
  write(data);
}

/** 获取用户用量汇总与最近记录 */
export function getUsage(userId) {
  const data = read();
  const u = data[userId] || { chat: 0, webTask: 0, multiStep: 0, recent: [] };
  return {
    summary: { chat: u.chat, webTask: u.webTask, multiStep: u.multiStep },
    recent: u.recent || [],
  };
}
