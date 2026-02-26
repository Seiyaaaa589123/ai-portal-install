// 简单内存限流：按用户 ID 统计当日请求次数
const dailyCount = new Map();

function getKey(userId) {
  const today = new Date().toISOString().slice(0, 10);
  return `${userId}:${today}`;
}

export function rateLimitMiddleware(limit = 0) {
  const max = limit > 0 ? limit : 1e6;
  return (req, res, next) => {
    if (max >= 1e6) return next();
    const userId = req.user?.id;
    if (!userId) return next();
    const key = getKey(userId);
    const n = (dailyCount.get(key) || 0) + 1;
    dailyCount.set(key, n);
    if (n > max) {
      return res.status(429).json({
        error: '您今日可用次数已用完，请明日再试',
        code: 'RATE_LIMIT_EXCEEDED',
      });
    }
    next();
  };
}
