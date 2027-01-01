# create-database-chat

> **언어**: [English](./README.md) · **한국어**

자연어로 데이터베이스를 조회하는 채팅 앱을 한 줄 명령어로 생성하는 CLI 스캐폴딩 도구.

LLM 제공자(Claude / Gemini / Codex)와 데이터베이스(MongoDB / MySQL / PostgreSQL / Oracle / MSSQL)를 선택하면 바로 실행 가능한 프로젝트를 생성합니다.

```
$ npx create-database-chat my-app
```

- Repo: <https://github.com/timonPark/database-chat>
- 라이선스: MIT

---

## 동작 방식

```
사용자 자연어 입력
       ↓
  Express 서버  ── 질문 + 스키마 설명 ──→  LLM (Claude 등)
       ↑                                      │
       └────────── 쿼리 JSON (텍스트) ────────┘
       ↓  서버가 JSON 을 읽어 검사하고 실행
   데이터베이스
       ↓
  HTML 채팅 UI 에 결과 표시
```

채팅에서 LLM은 쿼리만 쓰고, 실행은 서버가 합니다. LLM은 도구나 명령을 쓰지 않고 쿼리를 담은 JSON 텍스트 하나만 출력하며, 서버가 그 텍스트를 읽어 DB를 조회하고 결과를 화면에 바로 보냅니다. DB 자격증명(Claude 의 예외는 [보안](#보안)의 한계 참고)과 조회한 데이터 행은 LLM에 전달되지 않으며, 커넥션 풀도 서버가 관리합니다.

---

## 빠른 시작

### 요구사항

- **OS: macOS, Windows 11, Linux**
  - 🪟 **Windows 사용자**: 아래 명령 대신 [Windows 에서 시작하기](#windows-에서-시작하기)를 따르세요.
- Node.js 22.13 이상 (채팅 히스토리가 Node 내장 `node:sqlite` 를 쓰므로 컴파일할 네이티브 모듈이 없고 Node 상한 버전도 없습니다).
- **구독 플랜으로 사전 로그인된 provider CLI** — Claude Code (Claude), `codex` (ChatGPT), `agy` (Antigravity) 중 하나. 서버 실행 전에 동일 사용자 계정에서 `claude auth login` / `codex login` / `agy login` 을 **한 번** 실행해두면 됩니다. Node.js 서버가 CLI 를 `spawn` 할 때 그 계정의 로그인 세션을 그대로 사용해 동작하며, API 키·요청별 토큰은 필요하지 않습니다. 종량제 API 는 지원하지 않습니다.
- 연결할 데이터베이스

### 프로젝트 생성

```bash
npx create-database-chat my-app
```

> **⚠️ 지금은 npm 에서 받을 수 없습니다.** npm 레지스트리에 `create-database-chat` 패키지가 없어(2026-12-23 확인) 위 명령은 실패합니다. 배포([#9](https://github.com/timonPark/database-chat/issues/9))되기 전까지는 아래 소스 빌드 절차를 사용하세요.

```bash
git clone https://github.com/timonPark/database-chat.git
cd database-chat
npm install
npm run build             # dist/index.js를 실행 가능한 상태로 생성
node dist/index.js my-app
```

대화형 프롬프트에서 LLM 제공자, 데이터베이스, DB 연동 방식, 패키지 매니저를 선택합니다. Docker 를 고르면 샘플 데이터를 넣을지도 묻습니다.

```
┌  create-database-chat
│
◆  LLM provider:
│  ● Claude
│  ○ Gemini
│  ○ Codex
└

◆  Database:
│  ● MongoDB
│  ○ MySQL
│  ○ PostgreSQL
│  ○ Oracle Database
│  ○ Microsoft SQL Server
└

◆  DB 연동 방식:
│  ● 기존 DB 연동
│  ○ Docker로 새 DB 생성
└

◆  Package manager:
│  ● npm
│  ○ pnpm
│  ○ yarn
└
```

### 프로젝트 실행

```bash
cd my-app

# (선택) 도커로 로컬 DB 기동
docker compose -f docker/docker-compose.yml up -d

cp .env.example .env    # DB 접속 정보를 입력

# (선택) 샘플 데이터 마이그레이션 — 프로젝트 생성 때 샘플 데이터를 고른 경우
npm run seed

npm run schema
# DB에 접속해 컬렉션(테이블) 목록·건수·필드를 추출하고
# LLM이 index.md / (collection|table)-mapping.md 를 자동 생성합니다

npm start
# → http://localhost:3111
```

> **`npm run schema` 동작 방식**
> 1. `scripts/extract-schema.ts` — .env를 읽어 DB에 접속, 스키마 정보만 stdout 출력 (자격증명 미노출)
> 2. `scripts/generate-schema.sh` (Windows 는 `generate-schema.ts`) — 출력된 스키마를 프롬프트에 주입해 LLM 호출
> 3. LLM이 `index.md` / `collection-mapping.md` (SQL DB는 `table-mapping.md`) 생성

### Windows 에서 시작하기

Windows 11 을 지원합니다. Windows 10 에서는 확인하지 않았습니다.

**1. 필요한 것을 설치합니다.**

| 도구 | 설치 |
|------|------|
| Node.js 22.13 이상 | <https://nodejs.org/> |
| Git | <https://git-scm.com/downloads/win> |
| LLM CLI (하나만) | 아래 명령을 PowerShell 에서 실행 |
| 연결할 데이터베이스 | 이미 있는 DB. 없으면 [Docker Desktop](https://docs.docker.com/desktop/setup/install/windows-install/) |

```powershell
# Claude
irm https://claude.ai/install.ps1 | iex
claude auth login

# Codex
irm https://chatgpt.com/codex/install.ps1 | iex
codex login

# Gemini
irm https://antigravity.google/cli/install.ps1 | iex
agy login
```

쓸 LLM 하나만 설치하고 한 번 로그인합니다. 설치한 뒤 명령을 찾지 못하면 PowerShell 창을 새로 여세요.

**2. 프로젝트를 만듭니다.** npm 에 배포되기 전이라 `npx` 대신 소스에서 만듭니다.

```powershell
git clone https://github.com/timonPark/database-chat.git
cd database-chat
npm.cmd install
npm.cmd run build
node dist/index.js my-app
```

질문에 답하면 `my-app` 폴더가 생기고 패키지가 설치됩니다. 자동으로 실행할지 묻는 마지막 질문에는 "No" 를 고르고 3단계로 가세요. 화면에 나오는 `npm` 명령은 `npm.cmd` 로 바꿔 실행합니다. DB 연동 방식은 "기존 DB 연동"을 권합니다. Docker 를 골랐다면 3단계 대신 `my-app` 폴더의 `README.md` 를 따르세요. DB 를 띄우고 샘플 데이터를 넣는 순서가 들어 있습니다.

**3. 설정하고 실행합니다.**

```powershell
cd my-app
copy .env.example .env    # .env 가 이미 있으면 건너뜁니다
notepad .env              # DB 접속 정보를 입력하고 저장합니다
npm.cmd run schema        # 스키마 인덱스를 만듭니다
npm.cmd start             # http://localhost:3111 (끝낼 때는 Ctrl+C)
```

`npm.cmd run schema` 는 AI 모델과 업데이트 범위를 차례로 묻습니다. 둘 다 Enter 를 눌러 기본값을 고르면 됩니다. 테이블 수에 따라 몇 분 걸릴 수 있습니다.

`npm.cmd run schema` 와 `npm.cmd start` 대신 `my-app` 폴더의 `schema.bat`, `start.bat` 을 차례로 두 번 눌러도 됩니다. PowerShell 에서는 `.\schema.bat` 처럼 실행합니다.

**알려진 제약**

- PowerShell 의 기본 실행 정책은 `npm`, `npx` 를 막습니다. 위처럼 `npm.cmd` 로 실행하면 정책을 바꾸지 않아도 됩니다.
- 자동 실행은 Claude 와 Codex 의 CLI 를 표준 설치 위치에서 찾지 않습니다. CLI 가 PATH 에 없으면 자동 실행이 멈춥니다(Codex 는 환경변수 `CODEX_CLI_PATH` 로 알려 줄 수 있습니다). 위처럼 직접 실행하면 앱이 그 위치에서도 찾습니다.
- Claude 를 고른 앱은 `npm.cmd run schema` 에서 일부 테이블의 문서가 빠질 때가 있습니다. `⚠ … 가 생성되지 않았습니다` 가 나오면 `npm.cmd run schema` 를 다시 실행하고 업데이트 범위에서 2번을 고르세요. 빠진 것만 다시 만듭니다. 예전 문서가 남아 있어 2번에 대상이 없다고 나오면 3번을 고르고 그 테이블 이름을 적으세요.

문제가 생기면 [Windows 환경설정 가이드](./WINDOWS_SETUP.ko.md)를 보세요.

---

## 지원 조합 현황

프로젝트 생성 시 DB 연동 방식으로 **"Docker로 새 DB 생성"** 과 **"기존 DB 연동"** 중 하나를 고를 수 있습니다. 검증 상태가 다르니 아래 표를 참고하세요.

### Docker 새 DB 모드 (검증 완료)

> 아래 표는 Mac 과 Windows 11 의 결과입니다. Windows 11 에서는 2027-01-01 에 조합마다 샘플 데이터를 넣고 스키마를 만든 뒤 질문 2개까지 확인했습니다(#75).

> **용도**: 맛보기 · 데모. 샘플 데이터가 한 번에 세팅되어, 별도 DB 준비 없이 앱이 어떻게 동작하는지 end-to-end 로 체험해 볼 수 있습니다. 프로덕션 용도는 아닙니다.

| | MongoDB | MySQL | PostgreSQL | Oracle | MSSQL |
|---|:---:|:---:|:---:|:---:|:---:|
| **Claude** | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Gemini** | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Codex**  | ✅ | ✅ | ✅ | ✅[^1] | ✅ |

[^1]: Oracle 은 어느 LLM 이든 `docker-compose.yml` 의 계정(`APP_USER` / `APP_USER_PASSWORD`)과 `DB_SERVICE_NAME=FREEPDB1` 이 `.env` 에 자동으로 들어가지 않습니다. 샘플 데이터를 넣으면 `npm run seed` 가 `hr` 계정으로 채워 주고, 넣지 않으면 `.env` 를 직접 편집해야 합니다.

### 기존 DB 연동 모드 (검증 완료)

> **용도**: 실사용. 로컬·원격에 이미 있는 자신의 DB 에 붙어 프로덕션·스테이징 데이터를 그대로 질의합니다. `.env` 에 접속 정보만 넣으면 됩니다.

| | MongoDB | MySQL | PostgreSQL | Oracle | MSSQL |
|---|:---:|:---:|:---:|:---:|:---:|
| **Claude** | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Gemini** | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Codex**  | ✅ | ✅ | ✅ | ✅ | ✅ |

✅ end-to-end 검증 완료

### 샘플 데이터 (`npm run seed`)

> Windows 에서는 Node 와 Docker 만 있으면 됩니다. PowerShell 에서는 `npm.cmd run seed` 로 실행합니다.

프로젝트 생성 시 "샘플 데이터 마이그레이션" 옵션을 선택하면 DB별로 실전 예제 데이터를 자동 적재합니다.

| DB | 샘플 세트 | 출처 |
|---|---|---|
| **PostgreSQL** | `dvdrental` (15 tables) | postgresqltutorial |
| **MySQL** | Sakila (16 tables) | [MySQL 공식 샘플](https://dev.mysql.com/doc/sakila/en/) |
| **Oracle** | `HR` schema (7 tables) | [oracle/db-sample-schemas](https://github.com/oracle/db-sample-schemas) |
| **MongoDB** | Atlas Sample Datasets (`sample_data` DB 하나로 통합) | MongoDB Atlas |
| **MSSQL** | `AdventureWorksLT2022` | [microsoft/sql-server-samples](https://github.com/microsoft/sql-server-samples) |

샘플 데이터는 실행할 때 내려받으므로 인터넷 연결이 필요합니다.

Oracle은 `gvenzl/oracle-free:23-slim` 을 사용하므로 Apple Silicon(arm64)에서도 네이티브로 동작합니다.

---

## 생성된 프로젝트 구조 (Mac 의 claude-mongodb 기준)

```
my-app/
├── server.ts                  # Express 서버 + LLM spawn 로직
├── public/
│   └── index.html             # 채팅 UI (단일 파일, 빌드 없음)
├── scripts/
│   ├── extract-schema.ts      # DB 접속 → 스키마 추출 (자격증명 LLM 미노출)
│   ├── generate-schema-prompt.md  # LLM에게 전달할 인덱스 생성 프롬프트
│   ├── generate-schema.sh     # schema 추출 → LLM 호출 → 파일 생성 오케스트레이터
│   ├── generate-erd.ts        # ERD 생성 (npm run erd)
│   └── ...                    # 서버가 쓰는 모듈 (컬럼 매칭, 채팅 히스토리 등)
├── collections/               # 컬렉션별 필드 스키마 마크다운
├── index.md                   # 전체 컬렉션 목록 (npm run schema로 자동 생성)
├── collection-mapping.md      # 자연어 ↔ 컬렉션명 매핑 (npm run schema로 자동 생성)
├── docker/
│   └── docker-compose.yml     # 로컬 DB 컨테이너
├── .env.example               # 환경변수 템플릿
└── package.json
```

### 주요 API 엔드포인트

| 엔드포인트 | 설명 |
|-----------|------|
| `POST /chat` | LLM spawn, SSE 스트림으로 응답 |
| `POST /chat/cancel` | 진행 중인 LLM 프로세스 중단 |
| `POST /db-query` | 쿼리를 직접 실행 (테스트용. 화면과 LLM 은 부르지 않음) |
| `POST /db-aggregate` | aggregate pipeline 을 직접 실행 (MongoDB 템플릿에만 있음) |
| `POST /db-export` | 엑셀 내보내기용 전체 조회 |
| `GET /meta` | 컬렉션 인덱스 최종 업데이트 시각 |
| `GET /meta/table-info` | 컬렉션 목록 마크다운 (UI 모달용) |
| `GET /meta/erd` | ERD (UI 모달용) |
| `/sessions`, `/exports` | 채팅 세션과 엑셀 파일 보관 |

---

## 환경변수 (.env)

### 공통

| 변수명 | 설명 | 기본값 |
|--------|------|--------|
| `PORT` | 서버 포트 | `3111` |
| `DB_HOST` | DB 호스트 | `localhost` |
| `DB_USER_NAME` | DB 계정명 | — |
| `DB_USER_PASSWORD` | DB 비밀번호 | — |
| `DB_ALLOW_PUBLIC_KEY_RETRIEVAL` | MySQL 만: 다른 컴퓨터의 MySQL 8 에 TLS 없이 접속하려면 `true`. 비밀번호가 샐 수 있으니 믿을 수 있는 네트워크에서만 | — |
| `CLAUDE_MODEL` | 사용할 Claude 모델 (Claude 전용) | `claude-haiku-4-5-20251001` |
| `CLAUDE_MAX_TURNS` | 현재 쓰이지 않음 — `.env.example` 에 남아 있지만 서버는 항상 1턴으로 실행 (Claude 전용) | `10` |
| `CLAUDE_CLI_PATH` | Claude CLI 경로 — 자동으로 찾지 못할 때 지정 (Windows 의 Claude 전용) | — |
| `CODEX_MODEL` | 사용할 Codex 모델 (Codex 전용) | `gpt-5.6-luna` |
| `CODEX_CLI_PATH` | Codex CLI 바이너리 경로 — `PATH`에 없을 때 지정 (Codex 전용) | — |
| `GEMINI_MODEL` | 사용할 Gemini 모델 (Gemini 전용) | Windows `gemini-4-hydrogen-low`, macOS `gemini-3.8-flash-medium` |
| `GEMINI_PRINT_TIMEOUT` | `agy --print-timeout` 값 (Gemini 전용) | `5m` |
| `AGY_CLI_PATH` | Antigravity CLI(`agy`) 바이너리 경로 — `PATH`에 없을 때 지정 (Gemini 전용) | — |

> `npm run schema` 는 실행 시점에 지원 모델을 실시간 조회합니다 — Claude 는 `docs.anthropic.com` (현재 지원 섹션), Gemini 는 `agy models`, Codex 는 `~/.codex/models_cache.json` 사용. 위 `*_MODEL` 은 채팅 서버가 쓰는 모델입니다. Windows 의 Gemini 는 `npm run schema` 의 기본 선택도 `GEMINI_MODEL` 입니다.

### DB별 차이

| DB | 포트 | 접속 대상 변수 | 매핑 파일 변수 |
|---|---|---|---|
| MongoDB | `27017` | `DB_DATABASE` | `COLLECTION_MAPPING_FILE=./collection-mapping.md` |
| MySQL | `3306` | `DB_DATABASE` | `TABLE_MAPPING_FILE=./table-mapping.md` |
| PostgreSQL | `5432` | `DB_DATABASE` | `TABLE_MAPPING_FILE=./table-mapping.md` |
| **Oracle** | `1521` | **`DB_SERVICE_NAME`** (PDB 서비스명) | `TABLE_MAPPING_FILE=./table-mapping.md` |
| MSSQL | `1433` | `DB_DATABASE` | `TABLE_MAPPING_FILE=./table-mapping.md` |

> Oracle 만 `DB_DATABASE` 대신 `DB_SERVICE_NAME` 을 사용합니다 (예: `FREEPDB1`).

---

## 보안

`.env` 에는 DB 접속 정보가 있습니다. **`.env` 는 사용자가 직접 만들고 고칩니다.** LLM 에게 읽거나 고쳐 달라고 하지 마세요.

만들어진 프로젝트는 LLM 에 보내는 글에 DB 호스트, 계정, 비밀번호를 넣지 않습니다. DB 이름과 스키마는 쿼리를 쓰는 데 필요해 넣습니다. LLM 을 부를 때 `.env` 에서 읽은 접속 정보를 환경변수로 넘기지도 않습니다.

### LLM 이 `.env` 를 읽거나 쓰지 못하게 막는 방법

| LLM | 채팅 | `npm run schema`, MongoDB 의 `npm run erd` |
|---|---|---|
| **Claude** (Windows) | 도구를 모두 끄고, 사용자가 등록한 MCP 서버도 쓰지 않습니다. `.claude/settings.local.json` 의 거부 규칙도 적용됩니다 | 채팅처럼 도구를 끕니다. 파일은 LLM 이 아니라 스크립트가 저장합니다 |
| **Claude** (macOS, Linux) | 한 번만 답하게 해서, 도구로 파일을 읽어도 내용이 LLM 에 돌아가지 않습니다. `.claude/settings.local.json` 의 거부 규칙도 적용됩니다 | ⚠️ 거부 규칙만 있어 **다 막지 못합니다** (아래) |
| **Codex** | 셸을 비롯한 도구를 끄고, `.env` 가 없는 빈 폴더에서 실행합니다 | 채팅처럼 도구를 끕니다. 파일은 LLM 이 아니라 스크립트가 저장합니다 |
| **Gemini** | 파일, 명령, 웹, MCP 도구를 모두 거부하고, `.env` 가 없는 빈 폴더에서 실행합니다 | 채팅처럼 도구를 거부합니다. 파일은 LLM 이 아니라 스크립트가 저장합니다 |

SQL DB 의 `npm run erd` 는 LLM 을 부르지 않습니다.

### 한계

- **macOS, Linux 의 Claude 에서 `npm run schema` 와 MongoDB 의 `npm run erd`**: Claude 가 셸로 파일을 저장하므로 셸이 켜져 있습니다. `cat .env` 같은 명령은 거부되지만, `grep -r` 처럼 `.env` 를 이름으로 적지 않는 명령이나 `node` 같은 프로그램으로는 읽힙니다. `node` 로는 고칠 수도 있습니다. 비밀번호가 있는 다른 파일(예: `docker/docker-compose.yml`, PostgreSQL 이 아닌 DB 에서 샘플 데이터를 골랐을 때의 `scripts/seed.sh`, MySQL 의 `.credentials`)은 거부 규칙에 없습니다. 스크립트가 그렇게 시키지는 않지만 막는 장치는 없습니다.
- **Claude 채팅의 `@파일`**: 질문에 `@docker/docker-compose.yml` 처럼 적으면 Claude Code 가 그 파일의 내용을 붙여 LLM 에 보냅니다. `@.env` 는 거부 규칙이 막지만, 비밀번호가 있는 위의 다른 파일은 막지 않습니다(Windows 에서는 `scripts/seed.sh` 대신 `scripts/seed.ts`).
- **macOS, Linux 의 Claude 사용자 설정**: `~/.claude/settings.json` 에서 `Bash` 를 허용해 두었으면 채팅에서도 LLM 이 `.env` 를 고치거나 다른 파일로 옮길 수 있습니다. 셸과 사용자 설정에 관한 두 가지는 2026-12-27 에 Windows 11, Claude Code 2.1.356 에서 macOS 와 같은 인자로 확인했습니다. macOS 와 Linux 에서는 실행해 보지 않았습니다.
- **직접 실행한 CLI**: 위의 방법은 프로젝트가 LLM 을 부를 때의 것입니다. 프로젝트 폴더에서 `claude`, `codex`, `agy` 를 직접 실행하면 `.env` 를 읽을 수 있습니다. `claude` 에는 거부 규칙이 적용되지만 위와 같이 다 막지 못합니다.
- **전에 만든 프로젝트**: Codex 와 Gemini 의 도구를 막는 것은 2026-12-26 에, Windows 의 Claude 는 2026-12-27 에 들어갔습니다. 그 전에 만든 프로젝트는 새로 만들어야 막힙니다.
- **CLI 버전**: Codex 는 0.178.0-alpha.5(Mac)와 0.180.0(Windows), Gemini 의 `agy` 는 1.6.4, Claude Code 는 2.1.356(Windows)에서 확인했습니다. 막는 옵션을 모르는 옛 버전은 실행되지 않습니다. `claude update`, `codex update`, `agy update` 로 업데이트하세요. `agy` 의 브라우저 도구가 막히는지는 확인하지 못했습니다.
- **Codex 의 사용자 설정**: `~/.codex/config.toml` 을 읽지 않으므로 거기에 둔 프록시와 모델 제공자 설정은 적용되지 않습니다. 로그인은 그대로 쓰입니다.

DB 계정은 조회 권한만 있는 것을 쓰는 편이 안전합니다.

### 같은 PC 의 다른 계정

파일 권한은 같은 PC 의 **다른 계정**이 `.env` 를 읽지 못하게 할 뿐입니다. LLM CLI 는 사용자와 같은 계정으로 실행되므로 파일 권한으로는 막히지 않습니다.

- **macOS, Linux**: 프로젝트를 만들 때 자동 실행을 고르면 `.env` 를 본인만 읽고 쓰게(`0600`) 만듭니다. 자동 실행을 고르지 않았으면 `.env` 를 만든 뒤 `chmod 600 .env` 를 실행하세요.
- **Windows**: 권한을 바꾸지 않습니다. 사용자 폴더(`C:\Users\<사용자>`) 밖에 만든 프로젝트의 `.env` 는 폴더에 따라 다른 계정이 읽고 고칠 수 있습니다. [Windows 환경설정 가이드](./WINDOWS_SETUP.ko.md#다른-계정이-env-를-읽지-못하게-하기)를 보세요.

`docker/docker-compose.yml` 처럼 비밀번호가 있는 다른 파일의 권한은 바꾸지 않습니다.

---

## 컬렉션 정보 설정

LLM이 어떤 컬렉션(테이블)을 어떤 키워드로 찾아야 하는지 알려주는 파일입니다.

### 자동 생성 (권장)

```bash
npm run schema
```

DB에 실제 접속해 컬렉션 목록·건수·필드를 추출한 뒤 LLM이 `index.md`와 `collection-mapping.md`를 자동으로 작성합니다. 스크립트는 DB 접속 정보를 LLM에 보내지 않습니다. LLM이 `.env`를 직접 읽지 못하게 막는 방법과 한계는 [보안](#보안)을 보세요.

### 수동 편집

자동 생성 후 내용을 직접 수정하거나, 아래 형식에 맞게 처음부터 작성할 수 있습니다.

생성된 프로젝트에서 `index.md`와 `collection-mapping.md`를 편집해 LLM이 어떤 컬렉션(테이블)을 어떤 키워드로 찾아야 하는지 알려줍니다.

**index.md** — 컬렉션 목록 요약 (UI 모달 + 시스템 프롬프트 삽입용)

```markdown
# 컬렉션 인덱스
> **database**: `mydb` — 3개 컬렉션
> 최종 업데이트: 2025-01-01

## 컬렉션 목록

| 컬렉션명 | 한글 설명 |
|---------|---------|
| `users` | 사용자 (1,200건) |
| `orders` | 주문 (45,000건) |
| `products` | 상품 (800건) |
```

**collection-mapping.md** — 자연어 키워드 매핑 (LLM이 컬렉션 선택에 활용)

```markdown
# 컬렉션 자연어 매핑

| 컬렉션명 | 자연어 키워드 | 주요 필드 | 설명 |
|---------|-------------|---------|------|
| `users` | 사용자, 유저, 회원 | `name`, `email`, `createdAt` | 가입 사용자 |
| `orders` | 주문, 구매, 결제 | `userId`, `amount`, `status` | 주문 내역 |
```

개별 필드 상세 정보가 필요하면 `collections/<컬렉션명>.md`를 추가하세요. LLM이 파일을 여는 것이 아니라 서버가 읽어 결과 표의 컬럼 이름에 쓰고, 필드 이름을 프롬프트에도 넣습니다.

---

## 로컬 DB 사용 시 (Docker)

프로젝트 생성 시 "Docker로 새 DB 생성" 을 선택하면 `docker/docker-compose.yml` 이 자동으로 만들어지고, 이후 `npm run seed` 로 샘플 데이터까지 한 번에 준비됩니다.

```bash
docker compose -f docker/docker-compose.yml up -d
npm run seed     # (선택) 샘플 데이터 마이그레이션
```

`.env` 가 있으면 seed 스크립트가 DB 이름을 채워줍니다(MySQL·Oracle 은 계정도). 나머지 접속 정보는 `docker/docker-compose.yml` 의 값을 넣으세요. 원격 DB 를 사용한다면 `.env` 만 직접 수정하고 seed 는 건너뛰면 됩니다.

---

## 레퍼런스 문서 구조

새 템플릿을 만들 때 참고하는 구성 요소 문서 폴더입니다.  
LLM 제공자와 데이터베이스 각각의 구현 방법을 분리해 정리해두고, 이를 조합해 `templates/mac/<llm>-<db>/` 와 `templates/windows/<llm>-<db>/` 를 완성합니다.

```
1. llm_provider/          ← LLM별 연동 방법 문서
├── claude/
├── gemini/
└── codex/

2. database/              ← DB별 연동 방법 문서
├── MongoDB/
├── MySQL/
├── PostgreSQL/
├── Oracle Database/
└── Microsoft SQL Server/
```

### 1. llm_provider/\<name\>/

각 LLM 제공자 폴더에는 해당 LLM을 서버에서 호출하는 방법을 기록합니다.

| 파일 | 내용 |
|------|------|
| `README.md` | 제공자 개요, 공식 문서 링크, 사전 설치 요건 |
| `spawn.md` | 서버에서 LLM을 subprocess로 실행하는 방법 (CLI 명령어, 인수, stream 수신 방식) |
| `system-prompt.md` | DB 조회 어시스턴트용 시스템 프롬프트 작성 가이드 |
| `env.md` | 필요한 환경변수 목록 및 설명 (모델명, CLI 경로 등) |
| `models.md` | 사용 가능한 모델 목록과 속도·비용·품질 비교 |

**예시 — `1. llm_provider/claude/spawn.md`**

```markdown
## Claude CLI spawn 방법

서버에서 claude CLI를 subprocess로 실행한다.

\`\`\`javascript
spawn('claude', [
  '-p', userMessage,
  '--allowedTools', '__none__',   // Mac: 미리 허용하는 도구 없음. Windows 는 '--tools', '', '--strict-mcp-config' (도구를 모두 끔)
  '--system-prompt', systemPrompt,
  '--output-format', 'stream-json',
  '--verbose',
  '--max-turns', '1',
  '--model', 'claude-haiku-4-5-20251001',
])
\`\`\`

출력: NDJSON 스트림. 각 줄을 JSON.parse해 type 필드로 분기 처리.
- `system` → 세션 시작
- `assistant` → LLM 응답
- `result` → 최종 응답. 서버가 여기서 쿼리 JSON 을 꺼내 실행
```

---

### 2. database/\<name\>/

각 데이터베이스 폴더에는 해당 DB에 연결하고 쿼리하는 방법을 기록합니다.

| 파일 | 내용 |
|------|------|
| `README.md` | DB 개요, 드라이버/라이브러리, 공식 문서 링크 |
| `connection.md` | 커넥션 풀 설정 방법 (URI 형식, 인증, 최대 연결 수) |
| `query.md` | 단순 조회 구현 방법 (필터, 정렬, 건수 제한) |
| `aggregate.md` | MongoDB 전용 — 집계 파이프라인 구현 방법 |
| `join-group.md` | SQL DB 전용 — 조인·집계 쿼리 작성 방법 |
| `instant-client.md` | Oracle 전용 — Instant Client 안내 |
| `docs_url.md` | 공식 문서 주소 |
| `type-conversion.md` | LLM이 전달하는 JSON 값을 DB 타입으로 변환하는 규칙 (ObjectId, Date, Decimal 등) |

**예시 — `2. database/MongoDB/connection.md`**

```markdown
## MongoDB 커넥션 풀

드라이버: `mongodb` (Node.js 공식 드라이버)

\`\`\`typescript
import { MongoClient } from 'mongodb';

const uri = `mongodb://${USER}:${PASS}@${HOST}:${PORT}/${DB}?authSource=admin`;
const client = new MongoClient(uri, { maxPoolSize: 5 });
await client.connect();
\`\`\`

- `maxPoolSize: 5` — 동시 요청 수에 맞게 조정
- 서버 종료 시 `client.close()` 호출 필요
- 쿼리 타임아웃: `maxTimeMS: 30000` 옵션으로 강제 설정
```

---

### 폴더 구조와 템플릿의 관계

```
1. llm_provider/claude/     ─┐
                             ├─ 조합 → templates/mac/claude-mongodb/
2. database/MongoDB/        ─┘
```

새 조합을 추가할 때는 각 폴더의 문서를 참고해 `server.ts`의 LLM 호출부와 DB 연동부를 작성합니다.

---

## 새 조합 템플릿 추가 (기여)

> clone 후 로컬 빌드 실행 방법은 상단 [빠른 시작 → 프로젝트 생성](#프로젝트-생성) 참고.

1. `1. llm_provider/<llm>/`과 `2. database/<db>/` 문서를 참고해 구현 방법을 파악합니다.
2. `templates/mac/<llm>-<db>/` 폴더를 생성하고 그 조합만의 파일(`server.ts` 등)을 작성합니다. 여러 조합이 똑같이 쓰는 파일은 `templates/shared/<OS>/<범위>/` 에 한 벌만 있고, 프로젝트를 만들 때 합쳐집니다. OS 는 `mac`, `windows`, `all`(둘 다)입니다. 범위는 `common`(모든 조합), `sql`(MongoDB 를 뺀 모두), DB 이름, LLM 이름입니다. 같은 경로의 파일을 양쪽에 두면 프로젝트가 만들어지지 않으므로, 한 조합만 달라져야 하면 공유 폴더에서 빼서 쓰던 템플릿마다 둡니다. (Windows 대응은 `templates/windows/<llm>-<db>/` — [Windows 플랫폼 스펙](./docs/windows-platform-spec.md) 참고).
3. `src/index.ts`의 `AVAILABLE_COMBOS`에 `'<llm>-<db>'`를 추가합니다. 새 LLM 이나 DB 이면 `src/compose-template.ts`에 화면에 보일 이름도 추가합니다.
4. `npm run build` 로 재빌드합니다 (빌드 스크립트가 `dist/index.js`에 자동으로 실행권한을 세팅합니다).
5. `node dist/index.js my-app`으로 스캐폴딩 → `npm run schema` → `npm start`까지 검증합니다.

```typescript
// src/index.ts
const AVAILABLE_COMBOS = new Set([
  'claude-mongodb',
  'claude-mysql',
  'claude-postgresql',
  'claude-oracle',
  'claude-mssql',
  'codex-mongodb',
  'codex-mysql',
  'codex-postgresql',
  'codex-mssql',
  'codex-oracle',
  'gemini-mongodb',
  'gemini-mysql',
  'gemini-postgresql',
  'gemini-oracle',
  'gemini-mssql',
]);
```

---

## 라이선스

MIT
