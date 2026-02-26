#!/bin/bash
echo "========================================"
echo "   AI Portal 一键启动"
echo "========================================"
echo

echo "[1/4] 安装后端依赖..."
cd backend
npm install

echo "[2/4] 安装前端依赖..."
cd ../frontend
npm install

echo "[3/4] 启动后端服务..."
cd ../backend
npm run dev &
BACKEND_PID=$!

echo "[4/4] 启动前端服务..."
cd ../frontend
npm run dev &
FRONTEND_PID=$!

echo
echo "========================================"
echo "   服务已启动！"
echo "========================================"
echo "后端: http://localhost:3000"
echo "前端: http://localhost:5173"
echo
echo "按 Ctrl+C 停止服务"
echo

# 打开浏览器
open http://localhost:5173 2>/dev/null || start http://localhost:5173 2>/dev/null || true

wait
