import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const navItems = [
  { to: '/', label: '首页' },
  { to: '/chat', label: '对话' },
  { to: '/skills', label: '技能' },
  { to: '/cron', label: '定时任务' },
  { to: '/settings', label: '设置' },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="flex flex-col h-screen overflow-hidden">
      <nav className="h-16 flex-shrink-0 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-6 flex items-center justify-between z-30">
        <div className="flex items-center gap-10">
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-white">
              <span className="material-symbols-outlined text-xl">bolt</span>
            </div>
            <div className="flex flex-col">
              <h1 className="text-slate-900 dark:text-white text-sm font-bold leading-none">NeoPortal</h1>
              <p className="text-slate-500 dark:text-slate-400 text-[10px] mt-0.5">Unified AI Gateway</p>
            </div>
          </div>
          <div className="hidden lg:flex items-center gap-1 overflow-x-auto">
            {navItems.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  isActive ? 'nav-link-active' : 'nav-link'
                }
              >
                {label}
              </NavLink>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative hidden xl:flex items-center">
            <span className="material-symbols-outlined absolute left-3 text-slate-400 text-lg">search</span>
            <input
              className="pl-9 pr-4 py-1.5 bg-slate-100 dark:bg-slate-800 border-none rounded-lg text-xs w-48 focus:ring-2 focus:ring-primary/50 transition-all"
              placeholder="搜索..."
              type="text"
            />
          </div>
          <button
            type="button"
            className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400"
            aria-label="通知"
          >
            <span className="material-symbols-outlined text-[22px]">notifications</span>
          </button>
          <div className="h-6 w-px bg-slate-200 dark:bg-slate-800 mx-1" />
          <div className="flex items-center gap-2 pl-2">
            <div className="hidden sm:flex items-center gap-2">
              <span className="text-xs text-slate-600 dark:text-slate-400 truncate max-w-[120px]">
                {user?.username}
              </span>
              {user?.role && (
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-400">
                  {user.role === 'admin' ? '管理员' : '用户'}
                </span>
              )}
            </div>
            <div className="w-9 h-9 rounded-full bg-primary/20 flex items-center justify-center text-primary border border-primary/30">
              <span className="material-symbols-outlined text-lg">person</span>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="text-xs font-medium text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 px-2 py-1 rounded"
            >
              退出
            </button>
          </div>
        </div>
      </nav>
      <main className="flex-1 flex flex-col min-h-0 overflow-hidden bg-background-light dark:bg-background-dark">
        <Outlet />
      </main>
    </div>
  );
}
