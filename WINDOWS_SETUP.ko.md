# Windows 환경설정 가이드

> **언어**: [English](./WINDOWS_SETUP.md) · **한국어**

처음이라면 [README 의 "Windows 에서 시작하기"](./README.ko.md#windows-에서-시작하기)를 먼저 따르세요. 이 문서는 그 단계의 자세한 설명과 문제 해결을 다룹니다.

## 1. 지원 환경

| 항목 | 조건 |
|------|------|
| Windows | Windows 11. Windows 10 에서는 확인하지 않았습니다 |
| Node.js | 22.13 이상. 채팅 기록을 Node 에 들어 있는 SQLite 로 저장합니다 |
| 터미널 | PowerShell 또는 명령 프롬프트(cmd) |
| LLM CLI | Claude, Codex, Antigravity(`agy`) 중 하나 |
| Docker Desktop | DB 를 Docker 로 띄울 때만. 15개 조합 모두 DB 기동부터 샘플 데이터, 스키마 생성, 질문까지 확인했습니다 |

만들어진 프로젝트에는 WSL 이 필요하지 않습니다. Docker Desktop 의 요구사항은 [공식 안내](https://docs.docker.com/desktop/setup/install/windows-install/)를 보세요.

## 2. PowerShell 실행 정책

PowerShell 의 기본 실행 정책에서는 `npm`, `npx` 가 다음 오류로 막힙니다.

```
이 시스템에서 스크립트를 실행할 수 없으므로 C:\Program Files\nodejs\npm.ps1 파일을 로드할 수 없습니다.
```

`npm.cmd` 로 실행하면 됩니다. 정책을 바꿀 필요가 없습니다.

```powershell
npm.cmd install
npm.cmd run schema
npm.cmd start
```

명령 프롬프트(cmd)와 `.bat` 파일에서는 이 문제가 없습니다. `codex` 를 npm 으로 설치했다면 같은 이유로 막히므로 `codex.cmd` 로 실행하세요.

## 3. LLM CLI 설치와 로그인

쓸 LLM 하나만 설치하면 됩니다. PowerShell 에서 실행합니다.

| LLM | CLI | 로그인 | 확인 |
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

구독 계정으로 로그인합니다. API 키는 쓰지 않습니다.

만들어진 프로젝트는 CLI 를 다음 순서로 찾습니다.

1. `.env` 에 적은 경로
2. `PATH`
3. 표준 설치 위치

다른 위치에 설치했으면 프로젝트의 `.env` 에 경로를 따옴표 없이 적습니다. 쓰는 LLM 의 것만 적으면 됩니다.

```env
CLAUDE_CLI_PATH=C:\Users\<사용자>\.local\bin\claude.exe
CODEX_CLI_PATH=C:\Users\<사용자>\AppData\Local\Programs\OpenAI\Codex\bin\codex.exe
AGY_CLI_PATH=C:\Users\<사용자>\AppData\Local\agy\bin\agy.exe
```

모델은 `.env` 의 `CLAUDE_MODEL`, `CODEX_MODEL`, `GEMINI_MODEL` 로 바꿉니다.

## 4. 만들어진 프로젝트의 .bat 파일

탐색기에서 두 번 누르거나 PowerShell 에서 `.\schema.bat` 처럼 실행합니다.

| 파일 | 하는 일 |
|------|------|
| `install.bat` | 패키지 설치, `.env` 생성, 서버 시작. 스키마 인덱스는 만들지 않습니다 |
| `schema.bat` | 스키마 인덱스 생성. AI 모델과 업데이트 범위를 물으면 Enter 로 기본값을 고릅니다 |
| `start.bat` | 서버 시작 |
| `erd.bat` | ERD 생성. `schema.bat` 다음에 실행합니다 |

패키지는 프로젝트를 만들 때 설치됩니다. `.env` 를 채운 뒤 `schema.bat`, `start.bat` 순서로 실행하세요.

## 5. create-database-chat 명령으로 쓰기 (선택)

어느 폴더에서든 `create-database-chat` 으로 부르고 싶으면 저장소 폴더에서 등록합니다.

```powershell
npm.cmd link
create-database-chat.cmd my-app
```

해제할 때는 다음을 실행합니다.

```powershell
npm.cmd uninstall -g create-database-chat
```

## 6. 문제 해결

### `npm` 이 "스크립트를 실행할 수 없으므로" 오류로 막힘
`npm.cmd` 로 실행하세요([2절](#2-powershell-실행-정책)).

### LLM CLI 를 찾지 못함
1. PowerShell 창을 새로 열고 `claude --version`(`codex`, `agy` 도 같음)이 되는지 봅니다.
2. `where.exe claude` 로 설치 위치를 봅니다.
3. 그래도 찾지 못하면 `.env` 에 경로를 적고([3절](#3-llm-cli-설치와-로그인)) 서버를 다시 시작합니다.
4. 프로젝트를 만들 때의 자동 실행이 "CLI를 찾지 못했습니다"로 멈췄다면 CLI 가 환경변수, `PATH`, 표준 설치 위치 어디에도 없는 것입니다. 설치한 뒤 만들어진 폴더에서 [직접 실행](./README.ko.md#windows-에서-시작하기)하세요. 다른 위치에 설치했으면 3번대로 `.env` 에 경로를 적고 직접 실행합니다. 다음에 프로젝트를 만들 때는 PowerShell 에서 `$env:CLAUDE_CLI_PATH = "<경로>"`(Codex 는 `CODEX_CLI_PATH`)를 먼저 실행하면 자동 실행도 그 경로를 씁니다.

### LLM 이 로그인 오류를 냄
서버를 실행하는 Windows 계정에서 로그인했는지 확인하고, 3절의 로그인 명령을 다시 실행합니다.

### "`.env` 를 읽지 못하게 막는 옵션을 모릅니다" 오류
Claude Code, Codex, Antigravity CLI 가 옛 버전이라 실행하지 않은 것입니다. `claude update`, `codex update`, `agy update` 가운데 쓰는 것으로 업데이트하세요. 왜 막는지는 [README 의 "보안"](./README.ko.md#보안)에 있습니다.

### 다른 계정이 `.env` 를 읽지 못하게 하기
`C:\Project` 처럼 사용자 폴더 밖에 만든 프로젝트의 `.env` 는 같은 PC 의 다른 계정이 읽고 고칠 수 있습니다. 혼자 쓰는 PC 가 아니면 사용자 폴더 안에 프로젝트를 만들거나, 프로젝트 폴더의 PowerShell 에서 본인만 남깁니다.

```powershell
icacls .env /inheritance:r /grant:r "${env:USERNAME}:F"
```

`icacls .env` 로 본인만 나오는지 봅니다. `chmod` 는 Windows 에서 이 권한을 바꾸지 않습니다.

### 서버가 `No such built-in module: node:sqlite` 로 끝남
Node.js 가 22.13 보다 낮으면 생깁니다. Node.js 를 22.13 이상으로 올리세요.

### `npm run seed` 가 실패함
- `docker 명령을 찾지 못했습니다`: Docker Desktop 을 설치하고 PowerShell 창을 새로 엽니다.
- `컨테이너 '...' 가 실행 중이지 않습니다`: `docker compose -f docker/docker-compose.yml up -d` 를 먼저 실행합니다.
- `docker ps 가 실패했습니다`: Docker Desktop 이 꺼져 있습니다. 켜고 준비될 때까지 기다린 뒤 다시 실행합니다.
- `내려받지 못했습니다`: 인터넷 연결을 확인하고 다시 실행합니다. MongoDB 의 샘플은 약 400MB 라 오래 걸립니다.
- `'bash' 는 내부 또는 외부 명령...` 이나 WSL 오류: 예전에 만든 프로젝트입니다. 프로젝트를 새로 만드세요.
