import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataPath = path.join(__dirname, '../../data/sessions.json');

function ensureDataDir() {
  const dir = path.dirname(dataPath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(dataPath)) fs.writeFileSync(dataPath, '[]');
}

function read() {
  ensureDataDir();
  return JSON.parse(fs.readFileSync(dataPath, 'utf8'));
}

function write(data) {
  fs.writeFileSync(dataPath, JSON.stringify(data, null, 2));
}

/** 创建新会话 */
export function createSession(userId, title = '新对话') {
  const sessions = read();
  const session = {
    id: `sess_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    userId,
    title,
    messages: [],
    model: 'openclaw',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  sessions.push(session);
  write(sessions);
  return session;
}

/** 获取用户所有会话（按更新时间倒序） */
export function getUserSessions(userId) {
  const sessions = read();
  return sessions
    .filter(s => s.userId === userId)
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
    .map(s => ({
      id: s.id,
      title: s.title,
      model: s.model,
      messageCount: s.messages.length,
      createdAt: s.createdAt,
      updatedAt: s.updatedAt,
    }));
}

/** 获取会话详情（包含消息） */
export function getSession(userId, sessionId) {
  const sessions = read();
  const session = sessions.find(s => s.id === sessionId && s.userId === userId);
  return session || null;
}

/** 添加消息到会话 */
export function addMessage(userId, sessionId, role, content, meta = {}) {
  const sessions = read();
  const idx = sessions.findIndex(s => s.id === sessionId && s.userId === userId);
  if (idx === -1) return null;
  
  const message = {
    id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    role,
    content,
    ...meta,
    createdAt: new Date().toISOString(),
  };
  
  sessions[idx].messages.push(message);
  sessions[idx].updatedAt = new Date().toISOString();
  
  // 如果是第一条用户消息，更新会话标题
  if (sessions[idx].messages.length === 1 && role === 'user') {
    const title = content.slice(0, 30) + (content.length > 30 ? '...' : '');
    sessions[idx].title = title;
  }
  
  write(sessions);
  return message;
}

/** 更新会话使用的模型 */
export function updateSessionModel(userId, sessionId, model) {
  const sessions = read();
  const idx = sessions.findIndex(s => s.id === sessionId && s.userId === userId);
  if (idx === -1) return false;
  sessions[idx].model = model;
  sessions[idx].updatedAt = new Date().toISOString();
  write(sessions);
  return true;
}

/** 删除会话 */
export function deleteSession(userId, sessionId) {
  const sessions = read();
  const idx = sessions.findIndex(s => s.id === sessionId && s.userId === userId);
  if (idx === -1) return false;
  sessions.splice(idx, 1);
  write(sessions);
  return true;
}

/** 清除会话消息（保留会话） */
export function clearSession(userId, sessionId) {
  const sessions = read();
  const idx = sessions.findIndex(s => s.id === sessionId && s.userId === userId);
  if (idx === -1) return false;
  sessions[idx].messages = [];
  sessions[idx].title = '新对话';
  sessions[idx].updatedAt = new Date().toISOString();
  write(sessions);
  return true;
}
