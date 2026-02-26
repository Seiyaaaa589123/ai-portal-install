import { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useAuth } from '../context/AuthContext';

const MODELS = [
  { id: 'openclaw', name: 'OpenClaw (默认)' },
];

const SAFE_URL_REGEX = /^https?:\/\//i;
const FILE_EXT_REGEX = /\.(pdf|csv|txt|html?|xlsx?|docx?)(\?|$)/i;

function isSafeHref(href) {
  return typeof href === 'string' && SAFE_URL_REGEX.test(href) && !href.trim().toLowerCase().startsWith('javascript:');
}

function isFileUrl(href) {
  return typeof href === 'string' && FILE_EXT_REGEX.test(href.split('?')[0]);
}

function linkifyUserContent(text) {
  if (!text || typeof text !== 'string') return text;
  const parts = text.split(/(https?:\/\/[^\s]+)/g);
  return parts.map((part, i) =>
    part.match(/^https?:\/\//) && isSafeHref(part) ? (
      <a key={i} href={part} target="_blank" rel="noopener noreferrer" className="underline opacity-90 hover:opacity-100">
        {part}
      </a>
    ) : (
      part
    )
  );
}

export default function Chat() {
  const { token } = useAuth();
  
  const [sessions, setSessions] = useState([]);
  const [currentSession, setCurrentSession] = useState(null);
  const [messages, setMessages] = useState([]);
  const [skills, setSkills] = useState([]);
  
  const [input, setInput] = useState('');
  const [model, setModel] = useState('openclaw');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  
  const bottomRef = useRef(null);

  useEffect(() => {
    if (!token) return;
    fetch('/api/sessions', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(r => r.json())
      .then(d => {
        setSessions(d.sessions || []);
        if (!currentSession && d.sessions?.length === 0) {
          createNewSession();
        } else if (!currentSession && d.sessions?.length > 0) {
          selectSession(d.sessions[0].id);
        }
      })
      .catch(console.error);
  }, [token]);

  useEffect(() => {
    if (!token) return;
    fetch('/api/skills', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(r => r.json())
      .then(d => {
        setSkills(d.skills || []);
      })
      .catch(console.error);
  }, [token]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const createNewSession = async () => {
    try {
      const res = await fetch('/api/sessions', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify({ title: '新对话' })
      });
      const data = await res.json();
      if (data.session) {
        setSessions(prev => [data.session, ...prev]);
        setCurrentSession(data.session);
        setMessages([]);
      }
    } catch (e) {
      console.error('Failed to create session:', e);
    }
  };

  const selectSession = async (sessionId) => {
    try {
      const res = await fetch(`/api/sessions/${sessionId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.session) {
        setCurrentSession(data.session);
        setMessages(data.session.messages || []);
        setModel(data.session.model || 'openclaw');
      }
    } catch (e) {
      console.error('Failed to load session:', e);
    }
  };

  const handleDeleteSession = async (e, sessionId) => {
    e.stopPropagation();
    if (!confirm('确定要删除这个对话吗？')) return;
    try {
      await fetch(`/api/sessions/${sessionId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      setSessions(prev => prev.filter(s => s.id !== sessionId));
      if (currentSession?.id === sessionId) {
        const remaining = sessions.filter(s => s.id !== sessionId);
        if (remaining.length > 0) {
          selectSession(remaining[0].id);
        } else {
          createNewSession();
        }
      }
    } catch (e) {
      console.error('Failed to delete session:', e);
    }
  };

  const send = async () => {
    const text = input.trim();
    if (!text || loading) return;
    
    const userMessage = { role: 'user', content: text, createdAt: new Date().toISOString() };
    setInput('');
    setError('');
    setMessages(prev => [...prev, userMessage]);
    setLoading(true);
    setStatus('正在思考…');

    try {
      const res = await fetch('/api/chat/stream', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          message: text,
          sessionId: currentSession?.id,
          model,
        }),
      });

      const data = await res.json();
      
      if (!res.ok) {
        const msg = res.status === 429 ? '您今日可用次数已用完' 
          : res.status === 503 ? '服务暂时不可用' 
          : res.status === 401 ? '请先登录' 
          : (data.error || '请求失败');
        setError(msg);
        setMessages(prev => prev.slice(0, -1));
        return;
      }
      
      const reply = data.reply || data.text || data.message || JSON.stringify(data);
      setMessages(prev => [...prev, { role: 'assistant', content: reply, createdAt: new Date().toISOString() }]);
      
      // 刷新会话列表
      const sessionsRes = await fetch('/api/sessions', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const sessionsData = await sessionsRes.json();
      setSessions(sessionsData.sessions || []);
      
    } catch (e) {
      setError('网络错误，请检查连接');
      setMessages(prev => prev.slice(0, -1));
    } finally {
      setLoading(false);
      setStatus('');
    }
  };

  const formatTime = (isoString) => {
    const date = new Date(isoString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    if (diffMins < 1) return '刚刚';
    if (diffMins < 60) return `${diffMins}分钟前`;
    if (diffHours < 24) return `${diffHours}小时前`;
    if (diffDays < 7) return `${diffDays}天前`;
    return date.toLocaleDateString('zh-CN');
  };

  return (
    <div className="flex flex-1 min-h-0 overflow-hidden">
      <aside className="w-64 flex-shrink-0 border-r border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex flex-col">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800">
          <button onClick={createNewSession} className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-primary text-slate-700 dark:text-slate-300 py-2.5 rounded-lg text-sm font-semibold transition-all flex items-center justify-center gap-2 shadow-sm">
            <span className="material-symbols-outlined text-lg">add</span>新建会话
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          {sessions.map((session) => (
            <div key={session.id} onClick={() => selectSession(session.id)} className={`p-3 rounded-xl shadow-sm border cursor-pointer transition-all group ${currentSession?.id === session.id ? 'bg-white dark:bg-slate-800 border-primary' : 'bg-white/50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 hover:border-slate-300'}`}>
              <div className="flex items-start justify-between">
                <p className="text-sm font-bold text-slate-900 dark:text-white truncate flex-1">{session.title || '新对话'}</p>
                <button onClick={(e) => handleDeleteSession(e, session.id)} className="opacity-0 group-hover:opacity-100 p-1 hover:bg-red-100 rounded"><span className="material-symbols-outlined text-sm text-red-500">delete</span></button>
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">{formatTime(session.updatedAt)} · {session.messageCount || 0}条</p>
            </div>
          ))}
        </div>
      </aside>

      <section className="flex-1 flex flex-col bg-white dark:bg-slate-950 relative min-w-0">
        <div className="flex items-center justify-between px-6 py-2 border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-950/80">
          <div className="flex items-center gap-2 px-3 py-1.5 bg-green-50 dark:bg-green-900/20 text-green-600 rounded-full border border-green-100">
            <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
            <span className="text-[10px] font-bold uppercase">{MODELS.find(m => m.id === model)?.name || model}</span>
          </div>
          <select value={model} onChange={(e) => setModel(e.target.value)} className="text-xs bg-slate-100 dark:bg-slate-800 border border-slate-200 rounded-lg py-1 px-2">
            {MODELS.map(m => (<option key={m.id} value={m.id}>{m.name}</option>))}
          </select>
        </div>
        
        <div className="flex-1 overflow-y-auto p-8 space-y-6">
          {messages.length === 0 && (<div className="text-center py-12 text-slate-500"><span className="material-symbols-outlined text-6xl text-slate-300">chat</span><p className="mt-4">开始新对话</p></div>)}
          
          {messages.map((m, i) => (
            <div key={i} className={m.role === 'user' ? 'flex justify-end' : 'flex gap-4'}>
              {m.role === 'assistant' && <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center"><span className="material-symbols-outlined text-primary">smart_toy</span></div>}
              <div className={m.role === 'user' ? 'max-w-[75%]' : 'max-w-[80%]'}>
                <div className={m.role === 'user' ? 'bg-primary text-white p-4 rounded-2xl rounded-tr-none' : 'bg-slate-100 dark:bg-slate-800 p-4 rounded-2xl rounded-tl-none'}>
                  {m.role === 'assistant' ? (
                    <div className="text-sm prose prose-sm dark:prose-invert"><ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content || ''}</ReactMarkdown></div>
                  ) : (<p className="text-sm whitespace-pre-wrap">{linkifyUserContent(m.content)}</p>)}
                </div>
              </div>
            </div>
          ))}
          
          {loading && status && (<div className="flex gap-4"><div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center"><span className="material-symbols-outlined text-primary animate-spin">sync</span></div><div className="bg-slate-100 dark:bg-slate-800 p-4 rounded-2xl rounded-tl-none">{status}</div></div>)}
          <div ref={bottomRef} />
        </div>
        
        {error && <div className="mx-6 mb-2 p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}
        
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-950/80">
          <div className="max-w-4xl mx-auto">
            <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2 rounded-2xl">
              <input type="text" value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }} placeholder="输入消息开始对话..." className="flex-1 bg-transparent border-none outline-none text-sm py-2 px-3" disabled={loading} />
              <button onClick={send} disabled={loading || !input.trim()} className="bg-primary text-white w-10 h-10 rounded-xl flex items-center justify-center disabled:opacity-60"><span className="material-symbols-outlined">send</span></button>
            </div>
          </div>
        </div>
      </section>

      <aside className="w-72 flex-shrink-0 border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col hidden lg:flex">
        <h4 className="text-xs font-black text-slate-400 uppercase mb-4">可用技能 ({skills.length})</h4>
        <div className="space-y-2 flex-1 overflow-y-auto">
          {skills.slice(0, 8).map((skill) => (<div key={skill.id} className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100"><div className="flex items-center gap-2"><span className="material-symbols-outlined text-primary">{skill.icon || 'extension'}</span><span className="text-sm font-semibold">{skill.name}</span></div><p className="text-xs text-slate-500">{skill.description?.slice(0, 30)}</p></div>))}
        </div>
        <div className="mt-4 pt-4 border-t border-slate-200"><Link to="/skills" className="text-xs text-primary hover:underline">查看全部 {skills.length} 个技能 →</Link></div>
      </aside>
    </div>
  );
}
