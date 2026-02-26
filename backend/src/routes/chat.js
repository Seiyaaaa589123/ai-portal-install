import { Router } from 'express';
import { recordUsage } from '../store/usage.js';
import { getSession, addMessage } from '../store/sessions.js';

const chatRouter = Router();
const OPENCLAW_BASE = (process.env.OPENCLAW_BASE_URL || '').replace(/\/$/, '');
const OPENCLAW_TOKEN = process.env.OPENCLAW_TOKEN || '';

/** 非流式响应处理 */
async function handleNonStream(fetchRes) {
  const data = await fetchRes.json();
  
  // OpenAI 格式
  if (data.choices?.[0]?.message?.content) {
    return { content: data.choices[0].message.content };
  }
  
  // OpenClaw 格式
  if (data.text) return { content: data.text };
  if (data.content) return { content: data.content };
  
  return { content: JSON.stringify(data) };
}

// 使用非流式响应，避免重复问题
chatRouter.post('/stream', async (req, res) => {
  if (!OPENCLAW_BASE) {
    return res.status(503).json({
      error: 'OpenClaw 服务未配置，请设置 OPENCLAW_BASE_URL',
      code: 'OPENCLAW_NOT_CONFIGURED',
    });
  }

  const { message, sessionId, model } = req.body || {};
  const userId = req.user?.id;
  
  if (!message || typeof message !== 'string') {
    return res.status(400).json({ error: '请提供 message' });
  }

  if (userId) recordUsage(userId, 'chat', { sessionId });

  // 获取会话历史（用于上下文）
  let messagesHistory = [];
  if (sessionId) {
    const session = getSession(userId, sessionId);
    if (session) {
      messagesHistory = session.messages.slice(-20);
    }
  }

  const messages = [
    ...messagesHistory.map(m => ({ role: m.role, content: m.content })),
    { role: 'user', content: message }
  ];

  const url = `${OPENCLAW_BASE}/v1/chat/completions`;
  const headers = {
    'Content-Type': 'application/json',
    ...(OPENCLAW_TOKEN && { Authorization: `Bearer ${OPENCLAW_TOKEN}` }),
  };

  try {
    // 使用非流式，避免重复问题
    const fetchRes = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify({ 
        model: model || 'openclaw', 
        messages,
        stream: false  // 改为非流式
      }),
      signal: AbortSignal.timeout(120000),
    });

    if (!fetchRes.ok) {
      const text = await fetchRes.text();
      return res.status(fetchRes.status).json({
        error: 'OpenClaw 请求失败，请稍后重试',
        code: 'OPENCLAW_ERROR',
        detail: text.slice(0, 200),
      });
    }

    const result = await handleNonStream(fetchRes);
    
    // 保存消息到会话
    if (sessionId) {
      addMessage(userId, sessionId, 'user', message);
      addMessage(userId, sessionId, 'assistant', result.content);
    }
    
    // 直接返回完整内容
    res.json({ reply: result.content });

  } catch (e) {
    if (e.name === 'TimeoutError') {
      return res.status(504).json({ error: '请求超时，请稍后重试', code: 'TIMEOUT' });
    }
    return res.status(502).json({
      error: '无法连接 OpenClaw 服务，请检查地址与网络',
      code: 'OPENCLAW_UNREACHABLE',
    });
  }
});

// 保留非流式接口
chatRouter.post('/', async (req, res) => {
  if (!OPENCLAW_BASE) {
    return res.status(503).json({
      error: 'OpenClaw 服务未配置',
      code: 'OPENCLAW_NOT_CONFIGURED',
    });
  }

  const { message, sessionId, model } = req.body || {};
  const userId = req.user?.id;
  
  if (!message || typeof message !== 'string') {
    return res.status(400).json({ error: '请提供 message' });
  }

  if (userId) recordUsage(userId, 'chat', { sessionId });

  let messagesHistory = [];
  if (sessionId) {
    const session = getSession(userId, sessionId);
    if (session) {
      messagesHistory = session.messages.slice(-20);
    }
  }

  const messages = [
    ...messagesHistory.map(m => ({ role: m.role, content: m.content })),
    { role: 'user', content: message }
  ];

  const url = `${OPENCLAW_BASE}/v1/chat/completions`;
  const headers = {
    'Content-Type': 'application/json',
    ...(OPENCLAW_TOKEN && { Authorization: `Bearer ${OPENCLAW_TOKEN}` }),
  };

  try {
    const fetchRes = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify({ model: model || 'openclaw', messages, stream: false }),
      signal: AbortSignal.timeout(60000),
    });

    if (!fetchRes.ok) {
      const text = await fetchRes.text();
      return res.status(fetchRes.status).json({
        error: '请求失败',
        code: 'OPENCLAW_ERROR',
        detail: text.slice(0, 200),
      });
    }

    const result = await handleNonStream(fetchRes);
    
    if (sessionId) {
      addMessage(userId, sessionId, 'user', message);
      addMessage(userId, sessionId, 'assistant', result.content);
    }
    
    res.json({ reply: result.content });
  } catch (e) {
    return res.status(502).json({ error: '服务不可用', code: 'ERROR' });
  }
});

export { chatRouter };
