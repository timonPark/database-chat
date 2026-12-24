@echo off
chcp 65001 >nul 2>&1
cd /d "%~dp0"
:: claude-mongodb - Build the ERD diagram (npm run erd)
::   - Analyzes index.md, collection-mapping.md and collections/*.md with the Claude CLI
::     and writes erd.mmd (a Mermaid ER diagram) to the project root.
::   - Requires collections/ and index.md: run npm run schema first.

if not exist node_modules goto :no_modules
if not exist .env goto :no_env
if not exist collections goto :no_collections
if not exist index.md goto :no_index
goto :run

:no_modules
echo [!] node_modules 가 없습니다. install.bat 를 먼저 실행하세요.
pause
exit /b 1

:no_env
echo [!] .env 파일이 없습니다. install.bat 를 먼저 실행하세요.
pause
exit /b 1

:no_collections
echo [!] collections/ 폴더가 없습니다. schema.bat 를 먼저 실행하세요.
pause
exit /b 1

:no_index
echo [!] index.md 가 없습니다. schema.bat 를 먼저 실행하세요.
pause
exit /b 1

:run
call npm run erd
pause
