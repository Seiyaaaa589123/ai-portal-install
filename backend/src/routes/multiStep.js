import { Router } from 'express';
import { recordUsage } from '../store/usage.js';

export const multiStepRouter = Router();
const OPENCLAW_BASE = (process.env.OPENCLAW_BASE_URL || '').replace(/\/$/, '');

multiStepRouter.post('/run', async (req, res) => {
  const { goal } = req.body || {};
  const userId = req.user?.id;
  if (!goal || typeof goal !== 'string') {
    return res.status(400).json({ error: '请提供 goal（复杂目标描述）' });
  }
  if (!OPENCLAW_BASE) {
    return res.status(503).json({
      error: 'OpenClaw 服务未配置',
      code: 'OPENCLAW_NOT_CONFIGURED',
    });
  }
  if (userId) recordUsage(userId, 'multiStep', { goal: goal.slice(0, 100) });

  // 实际应调 OpenClaw 多步编排接口并流式返回步骤；此处返回模拟
  res.json({
    taskId: `ms-${Date.now()}`,
    status: 'running',
    steps: [
      { id: 1, name: '解析目标', status: 'done' },
      { id: 2, name: '执行子任务', status: 'running' },
      { id: 3, name: '生成结果', status: 'pending' },
    ],
    message: '多步任务已提交；实际需 OpenClaw 子代理编排接口。',
  });
});

multiStepRouter.get('/:taskId', (req, res) => {
  // 模拟查询任务进度与结果
  res.json({
    taskId: req.params.taskId,
    status: 'done',
    steps: [
      { id: 1, name: '解析目标', status: 'done' },
      { id: 2, name: '执行子任务', status: 'done' },
      { id: 3, name: '生成结果', status: 'done' },
    ],
    result: '[模拟] 多步任务结果；对接 OpenClaw 后返回真实结果与 PDF/HTML。',
  });
});
