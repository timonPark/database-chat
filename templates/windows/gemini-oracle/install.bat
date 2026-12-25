@echo off
chcp 65001 >nul: 2>nul:
:: ================================================================
::  gemini-oracle - Install Script (Windows)
::  LLM Provider : Gemini (agy CLI)
::  Database     : Oracle  (port: 1521)
::  DB Docs      : https://docs.oracle.com/en/database/oracle/oracle-database/
:: ================================================================
::
:: [DB query tuning tips] Details: https://docs.oracle.com/en/database/oracle/oracle-database/
::   - Check the plan (FULL TABLE SCAN vs INDEX SCAN) with EXPLAIN PLAN FOR
::   - Use bind variables to reduce hard parses in the shared pool
::   - Add indexes to frequently queried columns with CREATE INDEX
::   - Refresh stale statistics with DBMS_STATS.GATHER_TABLE_STATS
::
:: The rem lines keep Korean lines apart: cmd misreads UTF-8 lines that follow each other.
:: ================================================================

echo.
echo ================================================================
echo   gemini-oracle 설치 스크립트  ^(Windows^)
echo   LLM Provider : Gemini (agy CLI)
echo   Database     : Oracle  ^(port: 1521^)
echo   DB Docs      : https://docs.oracle.com/en/database/oracle/oracle-database/
echo ================================================================
echo.

:: ── 1/5. Node.js 확인 ──────────────────────────────────────────
rem
echo   [1/5] Node.js 확인...
where node >nul: 2>nul:
if %ERRORLEVEL% neq 0 (
  echo [오류] Node.js 가 설치되어 있지 않습니다.
  rem
  echo   https://nodejs.org 에서 Node.js 20.19 이상을 설치하세요.
  pause
  exit /b 1
)
for /f "tokens=*" %%v in ('node --version') do echo [v] Node.js %%v

:: ── 2/5. LLM Provider 확인 ─────────────────────────────────────
echo.
echo   [2/5] Antigravity CLI (agy) 확인...
where agy >nul: 2>nul:
if %ERRORLEVEL% neq 0 (
  echo [!] Antigravity CLI ^(agy^) 를 PATH 에서 찾지 못했습니다.
  rem
  echo     설치하지 않았으면 PowerShell 에서 아래 명령으로 설치하고, agy 를 실행해 로그인하세요.
  echo       irm https://antigravity.google/cli/install.ps1 ^| iex
  echo     이미 설치했으면 그대로 진행하세요. 앱은 표준 설치 위치에서도 찾습니다.
) else (
  for /f "tokens=*" %%v in ('agy --version 2^>nul') do echo [v] agy %%v
)

:: ── 3/5. 의존성 설치 ───────────────────────────────────────────
echo.
echo   [3/5] 의존성 설치 중 ^(npm install^)...
call npm install
if %ERRORLEVEL% neq 0 (
  echo [오류] npm install 실패
  pause
  exit /b 1
)
echo [v] 의존성 설치 완료

:: ── 4/5. Docker / DB 확인 ──────────────────────────────────────
echo.
echo   [4/5] DB 접속 정보를 .env 파일에서 확인하세요 (PORT: 1521)

:: ── 5/5. 환경변수 설정 ─────────────────────────────────────────
echo.
echo   [5/5] 환경변수 설정...
if not exist .env (
  copy .env.example .env >nul:
  echo [!] .env 파일이 생성됐습니다. 아래 항목을 입력하세요:
  echo.
  echo   DB_HOST=127.0.0.1
  echo   DB_PORT=1521
  echo   DB_SERVICE_NAME=^<서비스명^>
  rem
  echo   DB_USER_NAME=^<DB 계정^>
  rem
  echo   DB_USER_PASSWORD=^<DB 비밀번호^>
  echo.
  echo .env 파일 편집 후 아무 키나 누르면 서버가 시작됩니다.
  pause
) else (
  echo [v] .env 파일 확인
)

:: ── 서버 시작 ──────────────────────────────────────────────────
echo.
echo ================================================================
echo   서버 시작: http://localhost:3111
echo ================================================================
echo.
call npm start
pause
