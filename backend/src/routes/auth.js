import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getUsers, saveUser } from '../store/users.js';

export const authRouter = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret';

authRouter.post('/register', async (req, res) => {
  const { username, password, role = 'user' } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ error: '请填写用户名和密码' });
  }
  const users = getUsers();
  if (users.find((u) => u.username === username)) {
    return res.status(400).json({ error: '该用户名已被使用' });
  }
  const hashed = await bcrypt.hash(password, 10);
  const user = {
    id: String(Date.now()),
    username,
    passwordHash: hashed,
    role: role === 'admin' ? 'admin' : 'user',
  };
  saveUser(user);
  const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, JWT_SECRET, {
    expiresIn: '7d',
  });
  res.status(201).json({
    user: { id: user.id, username: user.username, role: user.role },
    token,
  });
});

authRouter.post('/login', async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ error: '请填写用户名和密码' });
  }
  const users = getUsers();
  const user = users.find((u) => u.username === username);
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ error: '用户名或密码错误' });
  }
  const role = user.role === 'admin' ? 'admin' : 'user';
  const token = jwt.sign(
    { id: user.id, username: user.username, role },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
  res.json({
    user: { id: user.id, username: user.username, role },
    token,
  });
});

authRouter.get('/me', (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: '请先登录' });
  }
  try {
    const payload = jwt.verify(authHeader.slice(7), JWT_SECRET);
    const users = getUsers();
    const user = users.find((u) => u.id === payload.id);
    if (!user) return res.status(401).json({ error: '用户不存在' });
    const role = user.role === 'admin' ? 'admin' : 'user';
    res.json({ user: { id: user.id, username: user.username, role } });
  } catch {
    res.status(401).json({ error: '登录已过期' });
  }
});
