@echo off
chcp 65001 >nul
cd /d "%~dp0"

echo ========================================
echo   校宣通 - 校园活动宣传一体化助手
echo ========================================
echo.

where npm >nul 2>nul
if errorlevel 1 (
  echo [错误] 未找到 Node.js / npm，请先安装 Node.js 22 或更高版本。
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo [1/2] 首次运行，正在安装依赖，请稍候……
  call npm install
  if errorlevel 1 (
    echo [错误] 依赖安装失败，请检查网络后重试。
    pause
    exit /b 1
  )
)

echo [2/2] 正在启动项目……
echo 浏览器将自动打开 http://localhost:3000
echo 关闭项目时，请回到本窗口按 Ctrl+C。
echo.

start "" powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Seconds 4; Start-Process 'http://localhost:3000'"
call npm run dev

