/**
 * 本地测试：本机是否能调用 OpenClaw 网关
 * 在项目目录或任意有 Node 的地方运行：node test-openclaw.js
 */

const BASE = 'http://66.42.62.69:18789';
const TOKEN = 'f5edb6fa27aff0985a8963fbe8d68b326753e58aea9e45a3';

async function testHealth() {
  console.log('1. 测试 /health ...');
  try {
    const res = await fetch(`${BASE}/health`, { signal: AbortSignal.timeout(10000) });
    const text = await res.text();
    console.log('   状态:', res.status, res.statusText);
    console.log('   响应:', text.slice(0, 200));
    return res.ok;
  } catch (e) {
    console.log('   失败:', e.message || e);
    return false;
  }
}

async function testChat() {
  console.log('\n2. 测试 /v1/chat/completions ...');
  try {
    const res = await fetch(`${BASE}/v1/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${TOKEN}`,
      },
      body: JSON.stringify({
        model: 'openclaw',
        messages: [{ role: 'user', content: '你好，请回复“收到”' }],
      }),
      signal: AbortSignal.timeout(30000),
    });
    const text = await res.text();
    console.log('   状态:', res.status, res.statusText);
    console.log('   响应:', text.slice(0, 500));
    return res.ok;
  } catch (e) {
    console.log('   失败:', e.message || e);
    return false;
  }
}

(async () => {
  console.log('本地 → OpenClaw 网关测试\n');
  const healthOk = await testHealth();
  const chatOk = await testChat();
  console.log('\n--- 结果 ---');
  console.log('健康检查:', healthOk ? '通过' : '未通过');
  console.log('对话接口:', chatOk ? '通过' : '未通过（若网关未开启 chatCompletions 或鉴权不一致会失败）');
})();