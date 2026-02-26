import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

export default function Settings() {
  const { token } = useAuth();
  const [bindings, setBindings] = useState({ dingtalk: '', lark: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(null);
  const [saved, setSaved] = useState(null);

  useEffect(() => {
    fetch('/api/settings/bindings', { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((d) => {
        setBindings({ 
          dingtalk: d.dingtalk || '', 
          lark: d.lark || '' 
        });
      })
      .finally(() => setLoading(false));
  }, [token]);

  const saveBinding = async (channel, value) => {
    setSaving(channel);
    setSaved(null);
    try {
      await fetch('/api/settings/bindings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ channel, value: value || null }),
      });
      setBindings((prev) => ({ ...prev, [channel]: value }));
      setSaved(channel);
      setTimeout(() => setSaved(null), 3000);
    } catch (e) {
      alert('保存失败: ' + e.message);
    } finally {
      setSaving(null);
    }
  };

  if (loading) {
    return (
      <div className="max-w-[1400px] mx-auto p-8">
        <p className="text-slate-500">加载中…</p>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
    <main className="max-w-[1400px] mx-auto p-8 flex flex-col min-h-0">
      <div className="mb-10">
        <h3 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">系统设置</h3>
        <p className="text-slate-500 dark:text-slate-400 mt-1">配置工作区集成与账户行为。</p>
      </div>
      <div className="flex gap-10">
        <aside className="w-64 flex-shrink-0">
          <nav className="flex flex-col gap-1.5 sticky top-24">
            <button
              type="button"
              className="flex items-center gap-3 px-4 py-3 rounded-xl bg-white dark:bg-slate-900 text-primary border border-primary/20 shadow-sm font-bold text-left transition-all"
            >
              <span className="material-symbols-outlined">hub</span>
              <span className="text-sm">集成</span>
            </button>
            <button type="button" className="flex items-center gap-3 px-4 py-3 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-800 border border-transparent hover:border-slate-200 dark:hover:border-slate-700 font-medium text-left transition-all">
              <span className="material-symbols-outlined">person</span>
              <span className="text-sm">个人资料</span>
            </button>
            <button type="button" className="flex items-center gap-3 px-4 py-3 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-800 border border-transparent hover:border-slate-200 dark:hover:border-slate-700 font-medium text-left transition-all">
              <span className="material-symbols-outlined">tune</span>
              <span className="text-sm">偏好</span>
            </button>
            <button type="button" className="flex items-center gap-3 px-4 py-3 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-800 border border-transparent hover:border-slate-200 dark:hover:border-slate-700 font-medium text-left transition-all">
              <span className="material-symbols-outlined">security</span>
              <span className="text-sm">安全</span>
            </button>
          </nav>
        </aside>
        <div className="flex-1 space-y-8">
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {/* 钉钉 */}
            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-all">
              <div className="flex justify-between items-start mb-6">
                <div className="w-14 h-14 rounded-xl bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center">
                  <span className="material-symbols-outlined text-3xl text-blue-600">send</span>
                </div>
                <span
                  className={`px-2.5 py-1 text-[10px] font-bold rounded-full uppercase tracking-wider ${
                    bindings.dingtalk ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                  }`}
                >
                  {bindings.dingtalk ? '已绑定' : '未绑定'}
                </span>
              </div>
              <h4 className="text-lg font-bold text-slate-900 dark:text-white">钉钉</h4>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 mb-4">
                输入钉钉机器人的 Webhook 地址，定时任务结果将推送到此钉钉群。
              </p>
              <div className="space-y-3">
                <input
                  type="text"
                  value={bindings.dingtalk}
                  onChange={(e) => setBindings(prev => ({ ...prev, dingtalk: e.target.value }))}
                  placeholder="https://oapi.dingtalk.com/robot/send?access_token=xxx"
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
                <button
                  type="button"
                  onClick={() => saveBinding('dingtalk', bindings.dingtalk)}
                  disabled={saving === 'dingtalk'}
                  className="w-full py-2.5 bg-primary hover:bg-primary/90 text-white text-sm font-bold rounded-lg transition-colors shadow-lg shadow-primary/20 disabled:opacity-60"
                >
                  {saved === 'dingtalk' ? '✓ 已保存' : saving === 'dingtalk' ? '保存中...' : '保存钉钉设置'}
                </button>
              </div>
              <p className="text-xs text-slate-400 mt-3">
                如何获取：钉钉群 → 智能群助手 → 添加机器人 → 自定义机器人 → 复制 Webhook 地址
              </p>
            </div>

            {/* 飞书 */}
            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-all">
              <div className="flex justify-between items-start mb-6">
                <div className="w-14 h-14 rounded-xl bg-cyan-50 dark:bg-cyan-900/20 flex items-center justify-center">
                  <span className="material-symbols-outlined text-3xl text-cyan-600">chat</span>
                </div>
                <span
                  className={`px-2.5 py-1 text-[10px] font-bold rounded-full uppercase tracking-wider ${
                    bindings.lark ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                  }`}
                >
                  {bindings.lark ? '已绑定' : '未绑定'}
                </span>
              </div>
              <h4 className="text-lg font-bold text-slate-900 dark:text-white">飞书</h4>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 mb-4">
                输入飞书机器人的 Webhook 地址，定时任务结果将推送到此飞书群。
              </p>
              <div className="space-y-3">
                <input
                  type="text"
                  value={bindings.lark}
                  onChange={(e) => setBindings(prev => ({ ...prev, lark: e.target.value }))}
                  placeholder="https://open.feishu.cn/open-apis/bot/v2/hook/xxx"
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
                <button
                  type="button"
                  onClick={() => saveBinding('lark', bindings.lark)}
                  disabled={saving === 'lark'}
                  className="w-full py-2.5 bg-primary hover:bg-primary/90 text-white text-sm font-bold rounded-lg transition-colors shadow-lg shadow-primary/20 disabled:opacity-60"
                >
                  {saved === 'lark' ? '✓ 已保存' : saving === 'lark' ? '保存中...' : '保存飞书设置'}
                </button>
              </div>
              <p className="text-xs text-slate-400 mt-3">
                如何获取：飞书群 → 设置 → 群机器人 → 添加机器人 → 自定义 → 复制 Webhook 地址
              </p>
            </div>
          </div>

          {/* 测试推送 */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <h4 className="text-lg font-bold text-slate-900 dark:text-white mb-4">测试推送</h4>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
              点击下方按钮测试推送是否正常工作
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                disabled={!bindings.dingtalk || saving === 'test-dingtalk'}
                onClick={async () => {
                  setSaving('test-dingtalk');
                  try {
                    await fetch('/api/settings/test-push', {
                      method: 'POST',
                      headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`,
                      },
                      body: JSON.stringify({ channel: 'dingtalk' }),
                    });
                    alert('已发送测试消息到钉钉，请检查');
                  } catch (e) {
                    alert('发送失败: ' + e.message);
                  }
                  setSaving(null);
                }}
                className="px-4 py-2.5 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 text-sm font-bold rounded-lg transition-colors border border-blue-200 dark:border-blue-800 disabled:opacity-50"
              >
                测试钉钉
              </button>
              <button
                type="button"
                disabled={!bindings.lark || saving === 'test-lark'}
                onClick={async () => {
                  setSaving('test-lark');
                  try {
                    await fetch('/api/settings/test-push', {
                      method: 'POST',
                      headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`,
                      },
                      body: JSON.stringify({ channel: 'lark' }),
                    });
                    alert('已发送测试消息到飞书，请检查');
                  } catch (e) {
                    alert('发送失败: ' + e.message);
                  }
                  setSaving(null);
                }}
                className="px-4 py-2.5 bg-cyan-50 dark:bg-cyan-900/20 text-cyan-600 dark:text-cyan-400 text-sm font-bold rounded-lg transition-colors border border-cyan-200 dark:border-cyan-800 disabled:opacity-50"
              >
                测试飞书
              </button>
            </div>
          </div>

          <div className="bg-primary/5 dark:bg-primary/10 rounded-2xl border border-primary/10 p-6 flex items-start gap-4">
            <div className="p-2 bg-primary/10 rounded-lg text-primary">
              <span className="material-symbols-outlined">security</span>
            </div>
            <div>
              <h5 className="font-bold text-slate-900 dark:text-white">企业级安全</h5>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Webhook 地址加密存储，仅用于定时任务结果推送，不会泄露给第三方。
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
    </div>
  );
}
