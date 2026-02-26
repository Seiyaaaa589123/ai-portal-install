import { Router } from 'express';
import { getUsage } from '../store/usage.js';
import { getCronJobs } from '../store/cron.js';

export const usageRouter = Router();

usageRouter.get('/', (req, res) => {
  const userId = req.user?.id;
  if (!userId) return res.status(401).json({ error: '请先登录' });
  const usage = getUsage(userId);
  const jobs = getCronJobs().filter((j) => j.userId === userId);
  res.json({
    summary: { ...usage.summary, cron: jobs.length },
    recent: usage.recent,
  });
});
