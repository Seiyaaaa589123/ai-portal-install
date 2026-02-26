import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataPath = path.join(__dirname, '../../data/cron.json');

function ensureDataDir() {
  const dir = path.dirname(dataPath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(dataPath)) fs.writeFileSync(dataPath, '[]');
}

export function getCronJobs() {
  ensureDataDir();
  return JSON.parse(fs.readFileSync(dataPath, 'utf8'));
}

export function saveCronJob(job) {
  const jobs = getCronJobs();
  const idx = jobs.findIndex((j) => j.id === job.id);
  if (idx >= 0) jobs[idx] = job;
  else jobs.push(job);
  ensureDataDir();
  fs.writeFileSync(dataPath, JSON.stringify(jobs, null, 2));
}

export function deleteCronJob(id) {
  const jobs = getCronJobs().filter((j) => j.id !== id);
  ensureDataDir();
  fs.writeFileSync(dataPath, JSON.stringify(jobs, null, 2));
}
