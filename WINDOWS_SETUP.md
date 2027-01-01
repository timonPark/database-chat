# Windows Setup Guide

> **Language**: **English** · [한국어](./WINDOWS_SETUP.ko.md)

If this is your first time, start with ["Getting started on Windows" in the README](./README.md#getting-started-on-windows). This document explains those steps in more detail and covers troubleshooting.

## 1. Supported environment

| Item | Requirement |
|------|------|
| Windows | Windows 11. Windows 10 has not been checked |
| Node.js | 22.13 or later. Chat history is stored with the SQLite built into Node |
| Terminal | PowerShell or Command Prompt (cmd) |
| LLM CLI | One of Claude, Codex, or Antigravity (`agy`) |
| Docker Desktop | Only if you run the DB in Docker. All 15 combinations were checked from starting the DB to loading sample data, building the schema and asking questions |

The generated project does not need WSL. For Docker Desktop's own requirements, see the [official page](https://docs.docker.com/desktop/setup/install/windows-install/).

## 2. PowerShell execution policy

Under PowerShell's default execution policy, `npm` and `npx` are blocked with this error:

```
File C:\Program Files\nodejs\npm.ps1 cannot be loaded because running scripts is disabled on this system.
```

Run `npm.cmd` instead. You do not need to change the policy.

```powershell
npm.cmd install
npm.cmd run schema
npm.cmd start
```

Command Prompt (cmd) and `.bat` files do not have this problem. If you installed `codex` with npm, it is blocked for the same reason, so run `codex.cmd`.

## 3. Installing and logging in to an LLM CLI

You only need the LLM you will use. Run these in PowerShell.

| LLM | CLI | Log in | Check |
|------|------|------|------|
| Claude | `claude` | `claude auth login` | `claude --version` |
| Codex | `codex` | `codex login` | `codex --version` |
| Gemini | `agy` | `agy login` | `agy --version` |

```powershell
# Claude
irm https://claude.ai/install.ps1 | iex

# Codex
irm https://chatgpt.com/codex/install.ps1 | iex

# Gemini
irm https://antigravity.google/cli/install.ps1 | iex
```

Log in with your subscription account. API keys are not used.

The generated project looks for the CLI in this order:

1. The path set in `.env`
2. `PATH`
3. The standard install location

If you installed it somewhere else, set the path without quotes in the `.env` of the project. Set only the one for your LLM.

```env
CLAUDE_CLI_PATH=C:\Users\<user>\.local\bin\claude.exe
CODEX_CLI_PATH=C:\Users\<user>\AppData\Local\Programs\OpenAI\Codex\bin\codex.exe
AGY_CLI_PATH=C:\Users\<user>\AppData\Local\agy\bin\agy.exe
```

Change the model with `CLAUDE_MODEL`, `CODEX_MODEL`, or `GEMINI_MODEL` in `.env`.

## 4. The .bat files in the generated project

Double-click them in File Explorer, or run them in PowerShell as `.\schema.bat`.

| File | What it does |
|------|------|
| `install.bat` | Installs packages, creates `.env`, starts the server. It does not build the schema index |
| `schema.bat` | Builds the schema index. When it asks for an AI model and an update scope, press Enter for the defaults |
| `start.bat` | Starts the server |
| `erd.bat` | Builds the ERD. Run it after `schema.bat` |

Packages are installed when the project is created. Fill in `.env`, then run `schema.bat` and `start.bat` in that order.

## 5. Using the create-database-chat command (optional)

To call `create-database-chat` from any folder, register it from the repository folder.

```powershell
npm.cmd link
create-database-chat.cmd my-app
```

To remove it:

```powershell
npm.cmd uninstall -g create-database-chat
```

## 6. Troubleshooting

### `npm` is blocked because "running scripts is disabled on this system"
Run `npm.cmd` instead ([section 2](#2-powershell-execution-policy)).

### The LLM CLI is not found
1. Open a new PowerShell window and check that `claude --version` works (same for `codex` and `agy`).
2. Run `where.exe claude` to see where it is installed.
3. If it is still not found, set the path in `.env` ([section 3](#3-installing-and-logging-in-to-an-llm-cli)) and restart the server.
4. If the automatic setup stopped with "CLI를 찾지 못했습니다" (CLI not found) while creating the project, the CLI is not in the environment variable, on `PATH`, or in a standard install location. Install it, then [run the steps yourself](./README.md#getting-started-on-windows) in the created folder. If it is installed somewhere else, put the path in `.env` as in step 3 and run the steps yourself. The next time you create a project, run `$env:CLAUDE_CLI_PATH = "<path>"` (`CODEX_CLI_PATH` for Codex) in PowerShell first, and the automatic setup uses that path too.

### The LLM reports a login error
Make sure you logged in with the Windows account that runs the server, then run the login command in section 3 again.

### An error says the CLI does not know the options that keep it from reading `.env`
The message is in Korean: "`.env` 를 읽지 못하게 막는 옵션을 모릅니다". Your Claude Code, Codex, or Antigravity CLI is too old, so the project did not run it. Update the one you use with `claude update`, `codex update`, or `agy update`. See ["Security" in the README](./README.md#security) for why it is blocked.

### Keeping other accounts from reading `.env`
Other accounts on the same PC can read and change the `.env` of a project created outside your user folder, such as in `C:\Project`. If you share the PC, create the project inside your user folder, or leave only yourself by running this in PowerShell in the project folder.

```powershell
icacls .env /inheritance:r /grant:r "${env:USERNAME}:F"
```

Run `icacls .env` to check that only your account is listed. `chmod` does not change these permissions on Windows.

### The server stops with `No such built-in module: node:sqlite`
This happens when Node.js is older than 22.13. Upgrade Node.js to 22.13 or later.

### `npm run seed` fails
- `docker 명령을 찾지 못했습니다` (docker not found): install Docker Desktop and open a new PowerShell window.
- `컨테이너 '...' 가 실행 중이지 않습니다` (container not running): run `docker compose -f docker/docker-compose.yml up -d` first.
- `docker ps 가 실패했습니다` (docker ps failed): Docker Desktop is not running. Start it, wait until it is ready, and run the command again.
- `내려받지 못했습니다` (download failed): check your internet connection and run it again. The MongoDB sample is about 400MB and takes a while.
- `'bash' is not recognized...` or a WSL error: the project was created with an earlier version. Create the project again.
