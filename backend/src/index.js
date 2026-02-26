import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { authRouter } from './routes/auth.js';
import { chatRouter } from './routes/chat.js';
import { sessionRouter } from './routes/sessions.js';
import { skillsRouter } from './routes/skills.js';
import { webTaskRouter } from './routes/webTask.js';
import { cronRouter } from './routes/cron.js';
import { settingsRouter } from './routes/settings.js';
import { multiStepRouter } from './routes/multiStep.js';
import { usageRouter } from './routes/usage.js';
import { authMiddleware } from './middleware/auth.js';
import { rateLimitMiddleware } from './middleware/rateLimit.js';
import { initCronScheduler } from './cronScheduler.js';

const app = express();
const PORT = process.env.PORT || 3000;
const DAILY_CHAT_LIMIT = parseInt(process.env.DAILY_CHAT_LIMIT || '0', 10);

app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '2mb' }));

app.use('/api/auth', authRouter);
app.use('/api/sessions', authMiddleware, sessionRouter);
app.use('/api/chat', authMiddleware, rateLimitMiddleware(DAILY_CHAT_LIMIT), chatRouter);
app.use('/api/skills', authMiddleware, skillsRouter);
app.use('/api/web-task', authMiddleware, webTaskRouter);
app.use('/api/cron', authMiddleware, cronRouter);
app.use('/api/settings', authMiddleware, settingsRouter);
app.use('/api/multi-step', authMiddleware, multiStepRouter);
app.use('/api/usage', authMiddleware, usageRouter);

app.get('/api/health', (_, res) => {
  res.json({ ok: true, timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  initCronScheduler();
  console.log(`AI Portal Backend listening on http://localhost:${PORT}`);
});
