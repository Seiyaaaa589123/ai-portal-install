import cron from 'node-cron';
import { Router } from 'express';
import { getCronJobs, saveCronJob, deleteCronJob } from '../store/cron.js';
import { getBinding } from '../store/bindings.js';

const cronRouter = Router();
const OPENCLAW_BASE = (process.env.OPENCLAW_BASE_URL || '').replace(/\/$/, '');
const OPENCLAW_TOKEN = process.env.OPENCLAW_TOKEN || '';

// 推送消息到渠道
async function sendToChannel(channel, webhook, content) {
  if (channel === 'dingtalk') {
    try {
      await fetch(webhook, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          msgtype: 'text',
          text: { content },
        }),
      });
    } catch (e) {
      console.error('DingTalk push failed:', e.message);
    }
  } else if (channel === 'lark') {
    try {
      await fetch(webhook, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          msg_type: 'text',
          content: { text: content },
        }),
      });
    } catch (e) {
      console.error('Lark push failed:', e.message);
    }
  }
}

// 执行定时任务
async function executeCronJob(job) {
  const runId = `run_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const at = new Date().toISOString();
  
  let result = '';
  let status = 'done';
  
  if (OPENCLAW_BASE && job.message) {
    try {
      const response = await fetch(`${OPENCLAW_BASE}/v1/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(OPENCLAW_TOKEN && { Authorization: `Bearer ${OPENCLAW_TOKEN}` }),
        },
        body: JSON.stringify({
          model: 'openclaw',
          messages: [{ role: 'user', content: job.message }],
          stream: false,
        }),
        signal: AbortSignal.timeout(60000),
      });
      
      if (response.ok) {
        const data = await response.json();
        result = data.choices?.[0]?.message?.content || data.text || JSON.stringify(data);
      } else {
        result = `执行失败: ${response.status}`;
        status = 'failed';
      }
    } catch (e) {
      result = `执行出错: ${e.message}`;
      status = 'failed';
    }
  } else if (!job.message) {
    result = '定时任务已执行（无自定义内容）';
  } else {
    result = 'OpenClaw 未配置，任务跳过执行';
  }

  const run = { id: runId, at, status, result };
  job.runs = job.runs || [];
  job.runs.push(run);
  job.runs = job.runs.slice(-50);
  job.lastRun = at;
  job.lastStatus = status;
  saveCronJob(job);

  const channel = job.deliverChannel;
  if (channel && (channel === 'dingtalk' || channel === 'lark')) {
    const binding = getBinding(job.userId);
    const webhook = binding[channel];
    
    if (webhook && typeof webhook === 'string' && webhook.startsWith('http')) {
      const content = `【${job.name}】\n\n${result}\n\n⏰ ${at}`;
      await sendToChannel(channel, webhook, content);
    }
  }
  
  return { runId, status, result };
}

// 立即执行定时任务
export async function runCronJobNow(jobId) {
  const jobs = getCronJobs();
  const job = jobs.find(j => j.id === jobId);
  if (!job || job.status !== 'active') {
    return { error: '任务不存在或未激活' };
  }
  return executeCronJob(job);
}

// 获取所有定时任务
cronRouter.get('/', (req, res) => {
  const userId = req.user?.id;
  if (!userId) return res.status(401).json({ error: '请先登录' });
  
  const jobs = getCronJobs().filter(j => j.userId === userId);
  res.json({ jobs });
});

// 创建定时任务
cronRouter.post('/', async (req, res) => {
  const userId = req.user?.id;
  if (!userId) return res.status(401).json({ error: '请先登录' });
  
  const { name, cronExpr, message, deliverChannel } = req.body || {};
  
  if (cronExpr && !cron.validate(cronExpr)) {
    return res.status(400).json({ error: '无效的 Cron 表达式' });
  }

  if (deliverChannel === 'dingtalk' || deliverChannel === 'lark') {
    const binding = getBinding(userId);
    const channelLabel = deliverChannel === 'dingtalk' ? '钉钉' : '飞书';
    if (!binding[deliverChannel]) {
      return res.status(400).json({
        error: `请先在设置中绑定${channelLabel}`,
        code: 'CHANNEL_NOT_BOUND',
      });
    }
  }

  const job = {
    id: `cron_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    userId,
    name: name || '定时任务',
    cronExpr: cronExpr || '0 8 * * *',
    message: message || '',
    deliverChannel: deliverChannel || null,
    status: 'active',
    lastRun: null,
    lastStatus: null,
    runs: [],
    createdAt: new Date().toISOString(),
  };
  
  saveCronJob(job);
  
  // 重新启动调度器
  const { startCronScheduler } = await import('../cronScheduler.js');
  startCronScheduler();
  
  res.status(201).json({ job });
});

// 手动触发一次执行
cronRouter.post('/:id/run', async (req, res) => {
  const userId = req.user?.id;
  const { id } = req.params;
  if (!userId) return res.status(401).json({ error: '请先登录' });
  
  const jobs = getCronJobs();
  const job = jobs.find(j => j.id === id && j.userId === userId);
  if (!job) return res.status(404).json({ error: '任务不存在' });
  
  const result = await executeCronJob(job);
  res.json({ ok: true, ...result });
});

// 删除定时任务
cronRouter.delete('/:id', (req, res) => {
  const userId = req.user?.id;
  const { id } = req.params;
  if (!userId) return res.status(401).json({ error: '请先登录' });
  
  const jobs = getCronJobs();
  const job = jobs.find(j => j.id === id && j.userId === userId);
  if (!job) return res.status(404).json({ error: '任务不存在' });
  
  deleteCronJob(id);
  
  const { startCronScheduler } = import('../cronScheduler.js');
  startCronScheduler();
  
  res.json({ ok: true });
});

// 暂停/恢复定时任务
cronRouter.patch('/:id', (req, res) => {
  const userId = req.user?.id;
  const { id } = req.params;
  const { status } = req.body || {};
  if (!userId) return res.status(401).json({ error: '请先登录' });
  
  const jobs = getCronJobs();
  const job = jobs.find(j => j.id === id && j.userId === userId);
  if (!job) return res.status(404).json({ error: '任务不存在' });
  
  if (status === 'active' || status === 'paused') {
    job.status = status;
    saveCronJob(job);
    const { startCronScheduler } = import('../cronScheduler.js');
    startCronScheduler();
  }
  
  res.json({ job });
});

// 获取执行记录
cronRouter.get('/:id/runs', (req, res) => {
  const userId = req.user?.id;
  const { id } = req.params;
  if (!userId) return res.status(401).json({ error: '请先登录' });
  
  const jobs = getCronJobs();
  const job = jobs.find(j => j.id === id && j.userId === userId);
  if (!job) return res.status(404).json({ error: '任务不存在' });
  
  const runs = (job.runs || []).map(r => ({
    id: r.id,
    at: r.at,
    status: r.status,
    hasResult: !!r.result,
  })).reverse();
  
  res.json({ runs });
});

// 获取单次执行详情
cronRouter.get('/:id/runs/:runId', (req, res) => {
  const userId = req.user?.id;
  const { id, runId } = req.params;
  if (!userId) return res.status(401).json({ error: '请先登录' });
  
  const jobs = getCronJobs();
  const job = jobs.find(j => j.id === id && j.userId === userId);
  if (!job) return res.status(404).json({ error: '任务不存在' });
  
  const run = (job.runs || []).find(r => r.id === runId);
  if (!run) return res.status(404).json({ error: '执行记录不存在' });
  
  res.json({ run });
});

export { cronRouter };
