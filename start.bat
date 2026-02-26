@echo off
echo ========================================
echo   AI Portal 一键启动
echo ========================================
echo.

echo [1/3] 安装后端依赖...
cd backend
call npm install
if errorlevel 1 goto :error
echo.

echo [2/3] 安装前端依赖...
cd ..\frontend
call npm install
if errorlevel 1 goto :error
echo.

echo [3/3] 启动服务...
echo.
echo 后端已启动: http://localhost:3000
echo 前端已启动: http://localhost:5173
echo.
echo 按 Ctrl+C 停止服务
echo.

start http://localhost:5173

cd backend
call npm run dev
goto :end

:error
echo.
echo 安装失败，请检查 Node.js 是否已安装
pause
exit /b 1

:end
pause
