# Windows Setup Guide

> **Language**: **English** · [한국어](./WINDOWS_SETUP.ko.md)

If this is your first time, start with ["Getting started on Windows" in the README](./README.md#getting-started-on-windows). This document explains those steps in more detail and covers troubleshooting.

## 1. Supported environment

| Item | Requirement |
|------|------|
| Windows | Windows 11. Windows 10 has not been checked |
| Node.js | 20.19 or later. On 18, the server of a MongoDB app does not start |
| Terminal | PowerShell or Command Prompt (cmd) |
| LLM CLI | One of Claude, Codex, or Antigravity (`agy`) |
| Docker Desktop | Only if you run the DB in Docker. That mode has not been checked on Windows |

The app does not need WSL. For Docker Desktop's own requirements, see the [official page](https://docs.docker.com/desktop/setup/install/windows-install/).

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

The app looks for the CLI in this order:

1. The path set in `.env`
2. `PATH`
3. The standard install location

If you installed it somewhere else, set the path without quotes in the `.env` of the generated app. Set only the one for your LLM.

```env
CLAUDE_CLI_PATH=C:\Users\<user>\.local\bin\claude.exe
CODEX_CLI_PATH=C:\Users\<user>\AppData\Local\Programs\OpenAI\Codex\bin\codex.exe
AGY_CLI_PATH=C:\Users\<user>\AppData\Local\agy\bin\agy.exe
```

Change the model with `CLAUDE_MODEL`, `CODEX_MODEL`, or `GEMINI_MODEL` in `.env`.

## 4. The .bat files in the generated app

Double-click them in File Explorer, or run them in PowerShell as `.\schema.bat`.

| File | What it does |
|------|------|
| `install.bat` | Installs packages, creates `.env`, starts the server. It does not build the schema index |
| `schema.bat` | Builds the schema index. When it asks for an AI model and an update scope, press Enter for the defaults |
| `start.bat` | Starts the server |
| `erd.bat` | Builds the ERD. Run it after `schema.bat` |

Packages are installed when the project is created. Fill in `.env`, then run `schema.bat` and `start.bat` in that order. The server reads the schema index only at startup, so restart it after rebuilding the schema.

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

### The LLM reports a login error
Make sure you logged in with the Windows account that runs the server, then run the login command in section 3 again.

### The server stops at startup with a TypeError from `webidl-conversions`
This happens when `node --version` is below 20.19. Upgrade Node.js.

### `npm run seed` fails
It does not work on Windows yet ([#70](https://github.com/timonPark/database-chat/issues/70)).
