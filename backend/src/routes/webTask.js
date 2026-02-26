import { Router } from 'express';
import { recordUsage } from '../store/usage.js';

export const webTaskRouter = Router();
const OPENCLAW_BASE = (process.env.OPENCLAW_BASE_URL || '').replace(/\/$/, '');

webTaskRouter.post('/run', async (req, res) => {
  const { url, taskType } = req.body || {};
  if (!url || typeof url !== 'string') {
    return res.status(400).json({ error: '请提供 url' });
  }
  if (!OPENCLAW_BASE) {
    return res.status(503).json({
      error: '服务暂时不可用，请稍后重试',
      code: 'OPENCLAW_NOT_CONFIGURED',
    });
  }
  const userId = req.user?.id;
  if (userId) recordUsage(userId, 'webTask', { url, taskType });

  // 实际应调 OpenClaw 浏览器控制接口；此处返回占位，后续对接真实 API
  try {
    const proxyUrl = `${OPENCLAW_BASE}/api/browser/run` || `${OPENCLAW_BASE}/v1/web-task`;
    const fetchRes = await fetch(proxyUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url, taskType: taskType || 'summary' }),
      signal: AbortSignal.timeout(30000),
    });
    if (fetchRes.ok) {
      const data = await fetchRes.json();
      return res.json({ status: 'success', ...data });
    }
    const text = await fetchRes.text();
    return res.status(fetchRes.status).json({
      error: '执行失败，请稍后重试',
      code: 'OPENCLAW_ERROR',
      detail: text.slice(0, 200),
    });
  } catch (e) {
    if (e.name === 'TimeoutError') {
      return res.status(504).json({
        error: '执行超时，请缩短范围或稍后重试',
        code: 'TIMEOUT',
      });
    }
    return res.status(502).json({
      error: '无法连接服务，请检查网络后重试',
      code: 'NETWORK_ERROR',
    });
  }
  res.json({
    status: 'success',
    result: `[模拟] 已对 ${url} 执行「${taskType || '摘要'}」；实际需 OpenClaw 浏览器控制接口。`,
  });
});
