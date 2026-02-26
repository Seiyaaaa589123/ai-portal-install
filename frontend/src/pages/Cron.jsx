import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

export default function Cron() {
  const { token } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newJob, setNewJob] = useState({
    name: '',
    cronExpr: '0 8 * * *',
    message: '',
    deliverChannel: '',
  });
  const [bindings, setBindings] = useState({ dingtalk: null, lark: null });

  const load = () => {
    fetch('/api/cron', { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((d) => setJobs(d.jobs || []))
      .finally(() => setLoading(false));
  };

  const loadBindings = () => {
    fetch('/api/settings/bindings', { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((d) => setBindings({ dingtalk: d.dingtalk, lark: d.lark }))
      .catch(console.error);
  };

  useEffect(() => {
    load();
    loadBindings();
  }, [token]);

  const remove = async (id) => {
    if (!confirm('确定删除该定时任务？')) return;
    await fetch(`/api/cron/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    load();
  };

  const runNow = async (id) => {
    if (!confirm('立即执行此任务？')) return;
    await fetch(`/api/cron/${id}/run`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    alert('任务已开始执行');
    load();
  };

  const createJob = async () => {
    if (!newJob.name.trim()) {
      alert('请输入任务名称');
      return;
    }
    if (!newJob.cronExpr.trim()) {
      alert('请输入 Cron 表达式');
      return;
    }
    
    setCreating(true);
    try {
      const res = await fetch('/api/cron', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(newJob),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || '创建失败');
        return;
      }
      setShowModal(false);
      setNewJob({ name: '', cronExpr: '0 8 * * *', message: '', deliverChannel: '' });
      load();
    } catch (e) {
      alert('创建失败: ' + e.message);
    } finally {
      setCreating(false);
    }
  };

  const cronExamples = [
    { label: '每天 8:00', value: '0 8 * * *' },
    { label: '每天 12:00', value: '0 12 * * *' },
    { label: '每天 18:00', value: '0 18 * * *' },
    { label: '每周一 9:00', value: '0 9 * * 1' },
    { label: '每小时', value: '0 * * * *' },
    { label: '每30分钟', value: '*/30 * * * *' },
  ];

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-y-auto">
      <div className="max-w-[1600px] mx-auto px-6 py-8 w-full">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h3 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">定时任务</h3>
            <p className="text-slate-500 dark:text-slate-400 mt-1">创建定时任务，自动执行并推送结果到钉钉或飞书。</p>
          </div>
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-primary text-white rounded-xl text-sm font-bold hover:bg-primary/90 transition-all shadow-lg shadow-primary/20"
          >
            <span className="material-symbols-outlined">add</span>
            创建任务
          </button>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-slate-500">加载中…</div>
          ) : jobs.length === 0 ? (
            <div className="p-12 text-center">
              <div className="mb-4">
                <span className="material-symbols-outlined text-6xl text-slate-300">schedule</span>
              </div>
              <p className="text-slate-500 mb-4">暂无定时任务</p>
              <button
                onClick={() => setShowModal(true)}
                className="px-4 py-2 bg-primary text-white rounded-lg text-sm font-bold hover:bg-primary/90"
              >
                创建第一个任务
              </button>
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800">
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">任务</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">执行时间</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">推送渠道</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">状态</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">最后执行</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {jobs.map((j) => (
                  <tr key={j.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-50 dark:bg-blue-900/30 text-blue-600 rounded-lg">
                          <span className="material-symbols-outlined text-xl">schedule</span>
                        </div>
                        <div>
                          <p className="text-sm font-bold text-slate-900 dark:text-white">{j.name}</p>
                          <p className="text-xs text-slate-500 truncate max-w-xs">{j.message || '无自定义内容'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="font-mono text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-500 px-2 py-1 rounded border border-slate-200 dark:border-slate-700">
                        {j.cronExpr}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {j.deliverChannel === 'dingtalk' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 text-xs font-bold rounded-full">
                          <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                          钉钉
                        </span>
                      ) : j.deliverChannel === 'lark' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-1 bg-cyan-100 dark:bg-cyan-900/30 text-cyan-700 dark:text-cyan-400 text-xs font-bold rounded-full">
                          <span className="w-1.5 h-1.5 rounded-full bg-cyan-500" />
                          飞书
                        </span>
                      ) : (
                        <span className="text-slate-400 text-xs">—</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-1 text-xs font-bold rounded-full flex items-center w-fit gap-1.5 ${
                        j.status === 'active' 
                          ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400' 
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${j.status === 'active' ? 'bg-green-500' : 'bg-slate-400'}`} />
                        {j.status === 'active' ? '运行中' : '已暂停'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-500">
                      {j.lastRun ? new Date(j.lastRun).toLocaleString('zh-CN') : '从未执行'}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => runNow(j.id)}
                          className="p-2 text-slate-400 hover:text-primary transition-colors rounded-lg hover:bg-primary/10"
                          title="立即执行"
                        >
                          <span className="material-symbols-outlined text-lg">play_arrow</span>
                        </button>
                        <button
                          onClick={() => remove(j.id)}
                          className="p-2 text-slate-400 hover:text-red-500 transition-colors rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20"
                          title="删除"
                        >
                          <span className="material-symbols-outlined text-lg">delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* 创建任务弹窗 */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-lg shadow-2xl">
            <div className="p-6 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">创建定时任务</h3>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">任务名称</label>
                <input
                  type="text"
                  value={newJob.name}
                  onChange={(e) => setNewJob({ ...newJob, name: e.target.value })}
                  placeholder="例如：每日早报、天气提醒"
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>
              
              <div>
                <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">执行时间</label>
                <input
                  type="text"
                  value={newJob.cronExpr}
                  onChange={(e) => setNewJob({ ...newJob, cronExpr: e.target.value })}
                  placeholder="0 8 * * *"
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm font-mono focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
                <div className="flex flex-wrap gap-2 mt-2">
                  {cronExamples.map((ex) => (
                    <button
                      key={ex.value}
                      onClick={() => setNewJob({ ...newJob, cronExpr: ex.value })}
                      className={`px-2 py-1 text-xs rounded border transition-colors ${
                        newJob.cronExpr === ex.value
                          ? 'bg-primary text-white border-primary'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700 hover:border-primary'
                      }`}
                    >
                      {ex.label}
                    </button>
                  ))}
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">执行内容（可选）</label>
                <textarea
                  value={newJob.message}
                  onChange={(e) => setNewJob({ ...newJob, message: e.target.value })}
                  placeholder="每天需要执行的任务描述，例如：查询北京天气并总结"
                  rows={3}
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none"
                />
              </div>
              
              <div>
                <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">推送渠道（可选）</label>
                <select
                  value={newJob.deliverChannel}
                  onChange={(e) => setNewJob({ ...newJob, deliverChannel: e.target.value })}
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary"
                >
                  <option value="">不推送</option>
                  <option value="dingtalk" disabled={!bindings.dingtalk}>
                    钉钉 {!bindings.dingtalk && '（请先在设置中绑定）'}
                  </option>
                  <option value="lark" disabled={!bindings.lark}>
                    飞书 {!bindings.lark && '（请先在设置中绑定）'}
                  </option>
                </select>
              </div>
            </div>
            <div className="p-6 border-t border-slate-200 dark:border-slate-800 flex gap-3 justify-end">
              <button
                onClick={() => setShowModal(false)}
                className="px-4 py-2.5 text-slate-600 dark:text-slate-400 text-sm font-bold rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                取消
              </button>
              <button
                onClick={createJob}
                disabled={creating}
                className="px-6 py-2.5 bg-primary text-white text-sm font-bold rounded-lg hover:bg-primary/90 transition-colors shadow-lg shadow-primary/20 disabled:opacity-60"
              >
                {creating ? '创建中...' : '创建任务'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
