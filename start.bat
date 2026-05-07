@echo off
echo Starting 办证管理平台...
echo.
echo Starting backend server (port 3001)...
start "Backend" cmd /c "cd /d %~dp0server && npx tsx src/index.ts"
echo.
echo Starting frontend dev server (port 5173)...
start "Frontend" cmd /c "cd /d %~dp0client && npx vite --host"
echo.
echo Both servers starting up...
echo Backend: http://localhost:3001
echo Frontend: http://localhost:5173
echo.
echo Default login accounts (password: admin123 for all):
echo   admin    - 系统管理员
echo   reviewer - 审核员
echo   applicant - 申请人
echo.
