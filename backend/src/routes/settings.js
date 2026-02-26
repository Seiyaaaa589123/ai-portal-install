import { Router } from 'express';
import { getBinding, setBinding } from '../store/bindings.js';

export const settingsRouter = Router();

// 获取绑定
settingsRouter.get('/bindings', (req, res) => {
  const userId = req.user?.id;
  if (!userId) return res.status(401).json({ error: '请先登录' });
  const b = getBinding(userId);
  res.json({ dingtalk: b.dingtalk, lark: b.lark });
});

// 设置绑定
settingsRouter.post('/bindings', (req, res) => {
  const userId = req.user?.id;
  if (!userId) return res.status(401).json({ error: '请先登录' });
  const { channel, value } = req.body || {};
  if (!channel || (channel !== 'dingtalk' && channel !== 'lark')) {
    return res.status(400).json({ error: '请提供 channel: dingtalk 或 lark' });
  }
  setBinding(userId, channel, value ?? null);
  res.json({ ok: true, [channel]: value });
});

// 测试推送
settingsRouter.post('/test-push', async (req, res) => {
  const userId = req.user?.id;
  if (!userId) return res.status(401).json({ error: '请先登录' });
  
  const { channel } = req.body || {};
  if (!channel || (channel !== 'dingtalk' && channel !== 'lark')) {
    return res.status(400).json({ error: '请提供 channel: dingtalk 或 lark' });
  }
  
  const binding = getBinding(userId);
  const webhook = binding[channel];
  
  if (!webhook || typeof webhook !== 'string' || !webhook.startsWith('http')) {
    return res.status(400).json({ error: `请先绑定${channel === 'dingtalk' ? '钉钉' : '飞书'}` });
  }
  
  const testContent = '这是一条测试消息，来自 AI Portal！✓';
  
  try {
    if (channel === 'dingtalk') {
      await fetch(webhook, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          msgtype: 'text',
          text: { content: testContent },
        }),
      });
    } else if (channel === 'lark') {
      await fetch(webhook, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          msg_type: 'text',
          content: { text: testContent },
        }),
      });
    }
    res.json({ ok: true, message: '测试消息已发送' });
  } catch (e) {
    res.status(500).json({ error: '推送失败: ' + e.message });
  }
});
