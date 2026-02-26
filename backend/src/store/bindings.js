import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataPath = path.join(__dirname, '../../data/bindings.json');

function ensureDataDir() {
  const dir = path.dirname(dataPath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(dataPath)) fs.writeFileSync(dataPath, '{}');
}

export function getBindings() {
  ensureDataDir();
  return JSON.parse(fs.readFileSync(dataPath, 'utf8'));
}

export function getBinding(userId) {
  const all = getBindings();
  return all[userId] || { dingtalk: null, lark: null };
}

export function setBinding(userId, channel, value) {
  const all = getBindings();
  if (!all[userId]) all[userId] = { dingtalk: null, lark: null };
  all[userId][channel] = value;
  ensureDataDir();
  fs.writeFileSync(dataPath, JSON.stringify(all, null, 2));
}
