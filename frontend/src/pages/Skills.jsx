import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Skills() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState(new Set());

  useEffect(() => {
    let cancelled = false;
    fetch('/api/skills', { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled) setSkills(d.skills || []);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [token]);

  const addToChat = () => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    navigate('/chat', { state: { skillIds: ids } });
  };

  const useInChat = (skill) => {
    navigate('/chat', { state: { skillIds: [skill.id] } });
  };

  const filteredSkills = skills.filter(
    (s) =>
      !search.trim() ||
      s.name?.toLowerCase().includes(search.toLowerCase()) ||
      s.description?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <div className="bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800 px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <div>
            <h2 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">技能库</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">列出可用技能，安装与调用由 OpenClaw 在对话中完成。</p>
          </div>
          <div className="relative flex items-center flex-1 md:flex-none">
            <span className="material-symbols-outlined absolute left-3 text-slate-400 text-lg">search</span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜索技能…"
              className="pl-10 pr-4 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm w-full md:w-64 focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
          </div>
        </div>
        <div className="flex items-center gap-3">
          {selectedIds.size > 0 && (
            <button
              type="button"
              onClick={addToChat}
              className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg text-sm font-semibold hover:bg-primary/90 transition-all shadow-lg shadow-primary/20"
            >
              <span className="material-symbols-outlined text-lg">forum</span>
              添加到对话（{selectedIds.size}）
            </button>
          )}
        </div>
      </div>
      <div className="p-6 lg:p-10 w-full max-w-[1600px] mx-auto flex-1 overflow-y-auto">
        {loading ? (
          <p className="text-slate-500">加载中…</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredSkills.map((s) => (
              <div
                key={s.id}
                className={`bg-white dark:bg-slate-900 rounded-xl border p-6 shadow-sm transition-all group cursor-pointer ${
                  selectedIds.has(s.id) ? 'ring-2 ring-primary/30 border-primary/50' : 'border-slate-200 dark:border-slate-800 hover:border-primary/50'
                }`}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 bg-blue-50 dark:bg-blue-900/30 text-primary rounded-lg">
                    <span className="material-symbols-outlined">extension</span>
                  </div>
                  <label onClick={(e) => e.stopPropagation()} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={selectedIds.has(s.id)}
                      onChange={(e) => {
                        setSelectedIds((prev) => {
                          const next = new Set(prev);
                          if (e.target.checked) next.add(s.id);
                          else next.delete(s.id);
                          return next;
                        });
                      }}
                      className="rounded text-primary focus:ring-primary"
                    />
                    <span className="text-xs text-slate-500">多选</span>
                  </label>
                </div>
                <h4 className="font-bold text-slate-900 dark:text-white text-lg">{s.name}</h4>
                <p className="text-slate-500 dark:text-slate-400 text-sm mt-2 line-clamp-2">{s.description}</p>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); useInChat(s); }}
                  className="mt-4 w-full py-2 rounded-lg border border-primary text-primary hover:bg-primary/10 text-sm font-semibold transition-all"
                >
                  在对话中使用
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
