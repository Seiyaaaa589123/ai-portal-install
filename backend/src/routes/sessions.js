import { Router } from 'express';
import { 
  createSession, 
  getUserSessions, 
  getSession, 
  addMessage, 
  updateSessionModel,
  deleteSession,
  clearSession 
} from '../store/sessions.js';

export const sessionRouter = Router();

// 获取用户所有会话
sessionRouter.get('/', (req, res) => {
  const userId = req.user?.id;
  if (!userId) return res.status(401).json({ error: '请先登录' });
  
  const sessions = getUserSessions(userId);
  res.json({ sessions });
});

// 创建新会话
sessionRouter.post('/', (req, res) => {
  const userId = req.user?.id;
  if (!userId) return res.status(401).json({ error: '请先登录' });
  
  const { title } = req.body || {};
  const session = createSession(userId, title);
  res.status(201).json({ session });
});

// 获取会话详情
sessionRouter.get('/:id', (req, res) => {
  const userId = req.user?.id;
  const { id } = req.params;
  if (!userId) return res.status(401).json({ error: '请先登录' });
  
  const session = getSession(userId, id);
  if (!session) return res.status(404).json({ error: '会话不存在' });
  
  res.json({ session: { 
    id: session.id, 
    title: session.title, 
    model: session.model,
    messages: session.messages,
    createdAt: session.createdAt,
    updatedAt: session.updatedAt,
  }});
});

// 更新会话（如模型选择）
sessionRouter.patch('/:id', (req, res) => {
  const userId = req.user?.id;
  const { id } = req.params;
  const { model } = req.body || {};
  if (!userId) return res.status(401).json({ error: '请先登录' });
  
  if (model) {
    updateSessionModel(userId, id, model);
  }
  
  const session = getSession(userId, id);
  res.json({ session });
});

// 删除会话
sessionRouter.delete('/:id', (req, res) => {
  const userId = req.user?.id;
  const { id } = req.params;
  if (!userId) return res.status(401).json({ error: '请先登录' });
  
  const ok = deleteSession(userId, id);
  if (!ok) return res.status(404).json({ error: '会话不存在' });
  res.json({ ok: true });
});

// 清除会话消息
sessionRouter.delete('/:id/messages', (req, res) => {
  const userId = req.user?.id;
  const { id } = req.params;
  if (!userId) return res.status(401).json({ error: '请先登录' });
  
  const ok = clearSession(userId, id);
  if (!ok) return res.status(404).json({ error: '会话不存在' });
  res.json({ ok: true });
});
