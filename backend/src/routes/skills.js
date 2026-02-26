import { Router } from 'express';

export const skillsRouter = Router();

// OpenClaw 所有技能列表（52个）
const ALL_SKILLS = [
  { id: '1password', name: '1Password', description: '1Password CLI 管理密码和密钥', icon: 'key' },
  { id: 'apple-notes', name: 'Apple Notes', description: '管理 Apple 笔记', icon: 'note' },
  { id: 'apple-reminders', name: 'Apple Reminders', description: '管理 Apple 提醒事项', icon: 'alarm' },
  { id: 'bear-notes', name: 'Bear Notes', description: 'Bear 笔记管理', icon: 'book' },
  { id: 'blogwatcher', name: 'Blog Watcher', description: '监控博客和 RSS 更新', icon: 'rss_feed' },
  { id: 'blucli', name: 'BluOS', description: 'BluOS 音频设备控制', icon: 'speaker' },
  { id: 'bluebubbles', name: 'BlueBubbles', description: 'iMessage 消息管理', icon: 'message' },
  { id: 'camsnap', name: 'Camera Snap', description: '从摄像头捕获画面', icon: 'videocam' },
  { id: 'canvas', name: 'Canvas', description: 'Canvas 画布控制', icon: 'dashboard' },
  { id: 'clawhub', name: 'ClawHub', description: 'ClawHub 技能市场', icon: 'hub' },
  { id: 'coding-agent', name: 'Coding Agent', description: '代码任务代理', icon: 'computer' },
  { id: 'discord', name: 'Discord', description: 'Discord 消息和操作', icon: 'forum' },
  { id: 'eightctl', name: 'Eight Sleep', description: 'Eight Sleep 智能床垫控制', icon: 'bed' },
  { id: 'gemini', name: 'Gemini CLI', description: 'Gemini CLI 问答和生成', icon: 'psychology' },
  { id: 'gh-issues', name: 'GitHub Issues', description: 'GitHub Issues 和 PR 管理', icon: 'bug_report' },
  { id: 'gifgrep', name: 'GIF Search', description: 'GIF 搜索和下载', icon: 'gif' },
  { id: 'github', name: 'GitHub', description: 'GitHub CLI 操作', icon: 'code' },
  { id: 'gog', name: 'Google Workspace', description: 'Gmail、日历、云盘等', icon: 'cloud' },
  { id: 'goplaces', name: 'Google Places', description: 'Google Places 地点查询', icon: 'place' },
  { id: 'healthcheck', name: 'Health Check', description: '主机安全检查', icon: 'security' },
  { id: 'himalaya', name: 'Himalaya', description: '终端邮件管理', icon: 'email' },
  { id: 'imsg', name: 'iMessage', description: 'iMessage/SMS 消息', icon: 'chat' },
  { id: 'mcporter', name: 'MCPorter', description: 'MCP 服务器调用', icon: 'api' },
  { id: 'model-usage', name: 'Model Usage', description: 'AI 模型使用统计', icon: 'analytics' },
  { id: 'nano-banana-pro', name: 'Nano Banana Pro', description: ' Gemini 3 Pro 图片生成', icon: 'image' },
  { id: 'nano-pdf', name: 'Nano PDF', description: 'PDF 编辑工具', icon: 'picture_as_pdf' },
  { id: 'notion', name: 'Notion', description: 'Notion 笔记和数据库', icon: 'edit_note' },
  { id: 'obsidian', name: 'Obsidian', description: 'Obsidian 笔记管理', icon: 'book' },
  { id: 'openai-image-gen', name: 'OpenAI Image', description: 'OpenAI 图片生成', icon: 'image' },
  { id: 'openai-whisper-api', name: 'Whisper API', description: 'OpenAI 语音转文字 API', icon: 'mic' },
  { id: 'openai-whisper', name: 'Whisper Local', description: '本地 Whisper 语音转文字', icon: 'mic' },
  { id: 'openhue', name: 'Philips Hue', description: 'Philips Hue 智能灯控制', icon: 'lightbulb' },
  { id: 'oracle', name: 'Oracle', description: 'Oracle CLI 最佳实践', icon: 'smart_toy' },
  { id: 'ordercli', name: 'Food Order', description: '外卖订单查询', icon: 'fastfood' },
  { id: 'peekaboo', name: 'Peekaboo', description: 'macOS UI 自动化', icon: 'desktop_mac' },
  { id: 'sag', name: 'ElevenLabs TTS', description: 'ElevenLabs 文字转语音', icon: 'record_voice_over' },
  { id: 'session-logs', name: 'Session Logs', description: '会话日志搜索', icon: 'history' },
  { id: 'sherpa-onnx-tts', name: 'Sherpa TTS', description: '本地离线语音合成', icon: 'volume_up' },
  { id: 'skill-creator', name: 'Skill Creator', description: '创建和打包技能', icon: 'construction' },
  { id: 'slack', name: 'Slack', description: 'Slack 消息操作', icon: 'chat' },
  { id: 'songsee', name: 'SongSee', description: '音频频谱可视化', icon: 'music_note' },
  { id: 'sonoscli', name: 'Sonos', description: 'Sonos 音响控制', icon: 'speaker_group' },
  { id: 'spotify-player', name: 'Spotify', description: 'Spotify 播放控制', icon: 'play_circle' },
  { id: 'summarize', name: 'Summarize', description: '网页/视频/文件摘要', icon: 'summarize' },
  { id: 'things-mac', name: 'Things 3', description: 'Things 3 任务管理', icon: 'check_circle' },
  { id: 'tmux', name: 'Tmux', description: 'Tmux 会话控制', icon: 'terminal' },
  { id: 'trello', name: 'Trello', description: 'Trello 看板管理', icon: 'view_kanban' },
  { id: 'video-frames', name: 'Video Frames', description: '视频帧提取', icon: 'movie' },
  { id: 'voice-call', name: 'Voice Call', description: '语音通话', icon: 'call' },
  { id: 'wacli', name: 'WhatsApp', description: 'WhatsApp 消息', icon: 'send' },
  { id: 'weather', name: 'Weather', description: '天气查询', icon: 'cloud' },
  { id: 'xurl', name: 'X/Twitter', description: 'X (Twitter) API 操作', icon: 'tag' },
];

// 获取技能列表
skillsRouter.get('/', async (req, res) => {
  return res.json({ 
    skills: ALL_SKILLS, 
    source: 'openclaw',
    total: ALL_SKILLS.length,
  });
});

// 调用技能
skillsRouter.post('/call', async (req, res) => {
  const { skillId, skillName, params = {} } = req.body || {};
  const userId = req.user?.id;

  if (!skillId && !skillName) {
    return res.status(400).json({ error: '请提供 skillId 或 skillName' });
  }

  let content = '';
  if (skillName) {
    content = `@${skillName}`;
    if (Object.keys(params).length > 0) {
      content += ` ${JSON.stringify(params)}`;
    }
  } else {
    content = `@${skillId}`;
    if (Object.keys(params).length > 0) {
      content += ` ${JSON.stringify(params)}`;
    }
  }

  res.json({ 
    ok: true, 
    message: content,
    skillId: skillId || skillName,
    params,
  });
});

// 获取单个技能详情
skillsRouter.get('/:id', async (req, res) => {
  const { id } = req.params;

  const skill = ALL_SKILLS.find(s => s.id === id);
  if (skill) {
    return res.json({ skill, source: 'openclaw' });
  }
  
  return res.status(404).json({ error: '技能不存在' });
});
