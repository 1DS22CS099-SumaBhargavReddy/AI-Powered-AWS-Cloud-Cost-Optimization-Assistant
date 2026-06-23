@echo off
title AI-Powered AWS Cost Optimization Assistant Runner

echo ========================================================
echo   AI-POWERED AWS CLOUD COST OPTIMIZATION ASSISTANT
echo ========================================================
echo.
echo [1/2] Starting Spring Boot Backend (Port 8080)...
start "FinOps Backend Service" cmd /c "cd backend && build.cmd spring-boot:run"

echo [2/2] Starting React Dashboard (Port 5173)...
start "FinOps React Dashboard" cmd /c "cd frontend && npm run dev"

echo.
echo ========================================================
echo   Launch Complete!
echo   - Frontend: http://localhost:5173/#/login
echo   - Backend H2 Console: http://localhost:8080/h2-console
echo                         (JDBC URL: jdbc:h2:file:./data/cloudcost_db)
echo.
echo   Press any key to close this runner. The processes will 
echo   continue to run in the background command windows.
echo ========================================================
pause > null
