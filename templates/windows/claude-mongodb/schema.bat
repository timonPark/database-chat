@echo off
chcp 65001 >nul 2>&1
cd /d "%~dp0"
:: claude-mongodb - Build the schema index (npm run schema)
::   - Extracts collection names, counts and fields, then updates these files with the Claude CLI:
::     index.md, collection-mapping.md, collections/*.md
::   - Interactive: asks for the AI model and the update scope (all / missing / chosen).

if not exist node_modules goto :no_modules
if not exist .env goto :no_env
goto :run

:no_modules
echo [!] node_modules 가 없습니다. install.bat 를 먼저 실행하세요.
pause
exit /b 1

:no_env
echo [!] .env 파일이 없습니다. install.bat 를 먼저 실행하세요.
pause
exit /b 1

:run
call npm run schema
pause
