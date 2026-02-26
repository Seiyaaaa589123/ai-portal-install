import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const usageCards = [
  { key: 'chat', title: '对话', desc: '消息次数', icon: 'forum', iconBg: 'bg-blue-50 dark:bg-blue-900/30 text-primary' },
  { key: 'webTask', title: '网页任务', desc: '执行次数', icon: 'ads_click', iconBg: 'bg-purple-50 dark:bg-purple-900/30 text-purple-600' },
  { key: 'multiStep', title: '多步任务', desc: '提交次数', icon: 'bolt', iconBg: 'bg-orange-50 dark:bg-orange-900/30 text-orange-600' },
  { key: 'cron', title: '定时任务', desc: '任务数', icon: 'schedule', iconBg: 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600' },
];

export default function Dashboard() {
  const { token } = useAuth();
  const [usage, setUsage] = useState({ summary: { chat: 0, webTask: 0, multiStep: 0, cron: 0 }, recent: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/usage', { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((d) => setUsage(d))
      .catch(() => setUsage({ summary: { chat: 0, webTask: 0, multiStep: 0, cron: 0 }, recent: [] }))
      .finally(() => setLoading(false));
  }, [token]);

  const summary = usage.summary || { chat: 0, webTask: 0, multiStep: 0, cron: 0 };
  const recent = usage.recent || [];

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <div className="h-14 flex-shrink-0 flex items-center justify-between px-8 bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800 sticky top-0 z-10">
        <div className="flex items-center gap-6">
          <h2 className="text-sm font-semibold text-slate-600 dark:text-slate-300">Overview</h2>
          <div className="relative flex items-center">
            <span className="material-symbols-outlined absolute left-3 text-slate-400 text-lg">search</span>
            <input
              className="pl-9 pr-4 py-1.5 bg-slate-200/50 dark:bg-slate-800 border-none rounded-lg text-xs w-64 focus:ring-2 focus:ring-primary/50 transition-all"
              placeholder="Search resources..."
              type="text"
            />
          </div>
        </div>
        <div className="flex items-center gap-4 text-xs font-medium text-slate-500">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-green-500" />
            <span>API Status: 42ms</span>
          </div>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto">
        <div className="p-8 mx-auto w-full max-w-7xl">
          <div className="mb-8">
            <h3 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">使用用量</h3>
            <p className="text-slate-500 dark:text-slate-400 mt-1">对话、网页任务、多步任务与定时任务的用量统计。</p>
          </div>
          {loading ? (
            <p className="text-slate-500">加载中…</p>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
                {usageCards.map(({ key, title, desc, icon, iconBg }) => (
                  <div
                    key={key}
                    className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm hover:border-primary/50 transition-all"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <div className={`p-3 rounded-lg ${iconBg}`}>
                        <span className="material-symbols-outlined text-2xl">{icon}</span>
                      </div>
                    </div>
                    <h4 className="font-bold text-slate-900 dark:text-white text-lg">{title}</h4>
                    <div className="flex items-center gap-2 mt-1">
                      <p className="text-slate-500 dark:text-slate-400 text-sm">{desc}</p>
                      <span className="text-2xl font-black text-primary">{summary[key] ?? 0}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6">
                <h4 className="font-bold text-lg text-slate-900 dark:text-white mb-4">最近使用</h4>
                {recent.length === 0 ? (
                  <p className="text-slate-500 text-sm">暂无记录，去 <Link to="/chat" className="text-primary font-bold hover:underline">对话</Link> 或使用网页任务/多步任务后这里会显示。</p>
                ) : (
                  <ul className="space-y-2">
                    {recent.slice(0, 15).map((r, i) => (
                      <li key={i} className="flex items-center gap-3 text-sm">
                        <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                          r.type === 'chat' ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400' :
                          r.type === 'webTask' ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400' :
                          r.type === 'multiStep' ? 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400' :
                          'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                        }`}>
                          {r.type === 'chat' ? '对话' : r.type === 'webTask' ? '网页任务' : r.type === 'multiStep' ? '多步任务' : r.type}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400">
                          {r.at ? new Date(r.at).toLocaleString('zh-CN') : ''}
                          {r.url && ` · ${r.url}`}
                          {r.goal && ` · ${r.goal.slice(0, 30)}…`}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
