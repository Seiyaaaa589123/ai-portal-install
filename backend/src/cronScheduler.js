import cron from 'node-cron';
import { getCronJobs } from './store/cron.js';
import { getBinding } from './store/bindings.js';

const scheduledTasks = new Map();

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
async function runJob(jobId) {
  const jobs = getCronJobs();
  const job = jobs.find(j => j.id === jobId && j.status === 'active');
  if (!job) return;

  const runId = `run_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const at = new Date().toISOString();
  
  let result = '';
  let status = 'done';
  
  // 如果配置了 OpenClaw，执行真实任务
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
    result = '定时任务已触发（无自定义内容）';
  } else {
    result = 'OpenClaw 未配置，任务跳过执行';
  }

  // 保存执行记录
  const run = { id: runId, at, status, result };
  job.runs = job.runs || [];
  job.runs.push(run);
  job.runs = job.runs.slice(-50);
  job.lastRun = at;
  job.lastStatus = status;
  
  // 保存更新
  const { saveCronJob } = await import('./store/cron.js');
  saveCronJob(job);

  // 推送到渠道
  const channel = job.deliverChannel;
  if (channel && (channel === 'dingtalk' || channel === 'lark')) {
    const binding = getBinding(job.userId);
    const webhook = binding[channel];
    
    if (webhook && typeof webhook === 'string' && webhook.startsWith('http')) {
      const content = `【${job.name}】\n\n${result}\n\n⏰ ${at}`;
      await sendToChannel(channel, webhook, content);
    }
  }
  
  console.log(`[Cron] Job "${job.name}" executed, status: ${status}`);
}

export function startCronScheduler() {
  // 停止现有任务
  scheduledTasks.forEach((task) => task.stop());
  scheduledTasks.clear();

  const jobs = getCronJobs().filter(j => j.status === 'active');
  
  for (const job of jobs) {
    const expr = job.cronExpr || '0 8 * * *';
    if (!cron.validate(expr)) {
      console.warn(`[Cron] Invalid cron expression for job ${job.id}: ${expr}`);
      continue;
    }
    
    const task = cron.schedule(expr, () => runJob(job.id));
    scheduledTasks.set(job.id, task);
    console.log(`[Cron] Scheduled job: "${job.name}" (${expr})`);
  }
  
  console.log(`[Cron] Scheduler started, ${scheduledTasks.size} active jobs`);
}

export function initCronScheduler() {
  startCronScheduler();
}

// 导出用于手动触发
export { runJob };
