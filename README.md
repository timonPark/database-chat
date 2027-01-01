# create-database-chat

> **Language**: **English** · [한국어](./README.ko.md)

A CLI scaffolding tool that generates natural-language database chat apps with a single command.

Pick an LLM provider (Claude / Gemini / Codex) and a database (MongoDB / MySQL / PostgreSQL / Oracle / MSSQL), and you get a ready-to-run project.

```
$ npx create-database-chat my-app
```

- Repo: <https://github.com/timonPark/database-chat>
- License: MIT

---

## How it works

```
User natural-language input
       ↓
  Express server  ── question + schema notes ──→  LLM (Claude, etc.)
       ↑                                             │
       └──────────── query JSON (text) ──────────────┘
       ↓  server parses, checks and runs the JSON
   Database
       ↓
  Results shown in the HTML chat UI
```

In chat, the LLM only writes the query; the server runs it. The LLM uses no tools or commands and outputs a single piece of JSON text containing the query. The server reads that text, queries the database, and sends the results straight to the browser. DB credentials (for the exceptions with Claude, see the limits in [Security](#security)) and the returned rows are never passed to the LLM, and the connection pool is server-managed.

---

## Quick start

### Requirements

- **OS: macOS, Windows 11, Linux**
  - 🪟 **Windows users**: follow [Getting started on Windows](#getting-started-on-windows) instead of the commands below.
- Node.js 22.13 or later (chat history uses Node's built-in `node:sqlite`, so there is no native module to compile and no upper Node version limit).
- **Provider CLI pre-logged in with a subscription plan** — Claude Code (Claude), `codex` (ChatGPT), or `agy` (Antigravity). Run `claude auth login` / `codex login` / `agy login` **once** in the same shell/user account before starting the server. The Node.js server `spawn`s the CLI, which uses the login session of that account — no API key, no per-request token. Pay-per-use API keys are not used.
- A database to connect to

### Create the project

```bash
npx create-database-chat my-app
```

> **⚠️ Not available from npm right now.** There is no `create-database-chat` package in the npm registry (checked 2026-12-23), so the command above fails. Until it is published ([#9](https://github.com/timonPark/database-chat/issues/9)), build from source:

```bash
git clone https://github.com/timonPark/database-chat.git
cd database-chat
npm install
npm run build             # produces an executable dist/index.js
node dist/index.js my-app
```

An interactive prompt lets you pick the LLM provider, database, DB connection mode ("connect to an existing DB" or "create a new DB with Docker"), and package manager. If you choose Docker, it also asks whether to load sample data.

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

### Run the project

```bash
cd my-app

# (optional) start a local DB with Docker
docker compose -f docker/docker-compose.yml up -d

cp .env.example .env    # fill in your DB connection info

# (optional) load sample data — if you chose sample data when creating the project
npm run seed

npm run schema
# Connects to the DB, extracts collection/table lists, counts, and fields,
# then the LLM generates index.md / (collection|table)-mapping.md automatically.

npm start
# → http://localhost:3111
```

> **How `npm run schema` works**
> 1. `scripts/extract-schema.ts` — reads `.env`, connects to the DB, and prints schema info to stdout (credentials never leave the server).
> 2. `scripts/generate-schema.sh` (`generate-schema.ts` on Windows) — injects the schema into a prompt and calls the LLM.
> 3. The LLM produces `index.md` / `collection-mapping.md` (or `table-mapping.md` for SQL DBs).

### Getting started on Windows

Windows 11 is supported. Windows 10 has not been checked.

**1. Install what you need.**

| Tool | Install |
|------|------|
| Node.js 22.13 or later | <https://nodejs.org/> |
| Git | <https://git-scm.com/downloads/win> |
| One LLM CLI | Run the command below in PowerShell |
| A database to connect to | One you already have, or [Docker Desktop](https://docs.docker.com/desktop/setup/install/windows-install/) |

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

Install only the LLM you will use and log in once. If the command is not found after installing, open a new PowerShell window.

**2. Create the project.** The package is not on npm yet, so build from source instead of using `npx`.

```powershell
git clone https://github.com/timonPark/database-chat.git
cd database-chat
npm.cmd install
npm.cmd run build
node dist/index.js my-app
```

Answer the prompts and the `my-app` folder is created with its packages installed. At the last question, which offers to run the setup automatically, answer "No" and go on to step 3. Run the `npm` commands shown on screen as `npm.cmd`. For the DB connection mode we recommend "기존 DB 연동" (connect to an existing DB). If you choose Docker, follow `README.md` in the `my-app` folder (in Korean) instead of step 3. It covers starting the DB and loading sample data.

**3. Configure and run.**

```powershell
cd my-app
copy .env.example .env    # skip this if .env already exists
notepad .env              # enter your DB connection info and save
npm.cmd run schema        # builds the schema index
npm.cmd start             # http://localhost:3111 (Ctrl+C to stop)
```

`npm.cmd run schema` asks for an AI model and then an update scope. Press Enter at both to use the defaults. It can take a few minutes, depending on the number of tables.

Instead of `npm.cmd run schema` and `npm.cmd start` you can double-click `schema.bat` and then `start.bat` in the `my-app` folder. In PowerShell, run them as `.\schema.bat`.

**Known limitations**

- PowerShell's default execution policy blocks `npm` and `npx`. Running `npm.cmd` as above works without changing the policy.
- The automatic setup does not look for the Claude and Codex CLIs in their standard install locations. If the CLI is not on PATH, the automatic setup stops (for Codex, you can set the `CODEX_CLI_PATH` environment variable instead). If you run the steps yourself as above, the app also finds the CLI there.
- In an app that uses Claude, `npm.cmd run schema` sometimes skips the document of some tables. If you see `⚠ … 가 생성되지 않았습니다` ("was not created"), run `npm.cmd run schema` again and choose 2 for the update scope. It creates only the missing ones. If an older document is still there and option 2 finds nothing to do, choose 3 and enter the table names.

If something goes wrong, see the [Windows Setup Guide](./WINDOWS_SETUP.md).

---

## Supported combinations

When creating a project you choose between **"Create a new DB with Docker"** and **"Connect to an existing DB"**. Validation status differs — see the tables below.

### Docker-new-DB mode (verified)

> The table below shows the results on Mac and Windows 11. On Windows 11, every combination was checked on 2027-01-01 from loading sample data and building the schema to asking two questions (#75).

> **Purpose**: quick trial. Sample data is loaded in one shot so you can see how the app works end-to-end without preparing your own database. Not intended for production use.

| | MongoDB | MySQL | PostgreSQL | Oracle | MSSQL |
|---|:---:|:---:|:---:|:---:|:---:|
| **Claude** | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Gemini** | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Codex**  | ✅ | ✅ | ✅ | ✅[^1] | ✅ |

[^1]: For Oracle with any LLM, the account in `docker-compose.yml` (`APP_USER` / `APP_USER_PASSWORD`) and `DB_SERVICE_NAME=FREEPDB1` are not filled into `.env` automatically. If you load sample data, `npm run seed` fills in the `hr` account; otherwise edit `.env` manually.

### Existing-DB mode (verified)

> **Purpose**: connect to your own database (local or remote). Real use case — supply your own credentials in `.env` and query production/staging data directly.

| | MongoDB | MySQL | PostgreSQL | Oracle | MSSQL |
|---|:---:|:---:|:---:|:---:|:---:|
| **Claude** | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Gemini** | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Codex**  | ✅ | ✅ | ✅ | ✅ | ✅ |

✅ verified end-to-end

### Sample data (`npm run seed`)

> On Windows you only need Node and Docker. In PowerShell, run it as `npm.cmd run seed`.

If you enable "sample data migration" during project creation, realistic example data is loaded automatically per DB.

| DB | Sample set | Source |
|---|---|---|
| **PostgreSQL** | `dvdrental` (15 tables) | postgresqltutorial |
| **MySQL** | Sakila (16 tables) | [MySQL official sample](https://dev.mysql.com/doc/sakila/en/) |
| **Oracle** | `HR` schema (7 tables) | [oracle/db-sample-schemas](https://github.com/oracle/db-sample-schemas) |
| **MongoDB** | Atlas Sample Datasets (merged into one `sample_data` DB) | MongoDB Atlas |
| **MSSQL** | `AdventureWorksLT2022` | [microsoft/sql-server-samples](https://github.com/microsoft/sql-server-samples) |

Sample data is downloaded when you run the script, so an internet connection is required.

Oracle uses `gvenzl/oracle-free:23-slim`, so it runs natively on Apple Silicon (arm64).

---

## Generated project structure (claude-mongodb on Mac)

```
my-app/
├── server.ts                  # Express server + LLM spawn logic
├── public/
│   └── index.html             # Chat UI (single file, no build step)
├── scripts/
│   ├── extract-schema.ts      # DB connection → schema extraction (credentials never reach the LLM)
│   ├── generate-schema-prompt.md  # Prompt sent to the LLM for index generation
│   ├── generate-schema.sh     # Orchestrator: schema extraction → LLM call → file generation
│   ├── generate-erd.ts        # ERD generation (npm run erd)
│   └── ...                    # Modules used by the server (column matching, chat history, etc.)
├── collections/               # Per-collection field schema in markdown
├── index.md                   # Collection index (auto-generated by npm run schema)
├── collection-mapping.md      # Natural-language ↔ collection-name mapping (auto-generated)
├── docker/
│   └── docker-compose.yml     # Local DB container
├── .env.example               # Environment-variable template
└── package.json
```

### Main API endpoints

| Endpoint | Description |
|---|---|
| `POST /chat` | Spawn the LLM, respond over an SSE stream |
| `POST /chat/cancel` | Cancel an in-flight LLM process |
| `POST /db-query` | Run a query directly (for testing; not called by the UI or the LLM) |
| `POST /db-aggregate` | Run an aggregate pipeline directly (MongoDB templates only) |
| `POST /db-export` | Full-result query for Excel export |
| `GET /meta` | Last-updated timestamp of the collection index |
| `GET /meta/table-info` | Collection list markdown (for the UI modal) |
| `GET /meta/erd` | ERD (for the UI modal) |
| `/sessions`, `/exports` | Stored chat sessions and Excel files |

---

## Environment variables (.env)

### Common

| Variable | Description | Default |
|---|---|---|
| `PORT` | Server port | `3111` |
| `DB_HOST` | DB host | `localhost` |
| `DB_USER_NAME` | DB user | — |
| `DB_USER_PASSWORD` | DB password | — |
| `DB_ALLOW_PUBLIC_KEY_RETRIEVAL` | MySQL only: set to `true` to reach MySQL 8 on another machine without TLS. The password can be intercepted, so use it only on a trusted network | — |
| `CLAUDE_MODEL` | Claude model (Claude provider only) | `claude-haiku-4-5-20251001` |
| `CLAUDE_MAX_TURNS` | Currently unused — still in `.env.example`, but the server always runs a single turn (Claude provider only) | `10` |
| `CLAUDE_CLI_PATH` | Claude CLI path when it is not found automatically (Claude provider on Windows only) | — |
| `CODEX_MODEL` | Codex model (Codex provider only) | `gpt-5.6-luna` |
| `CODEX_CLI_PATH` | Codex CLI binary path when not on `PATH` (Codex provider only) | — |
| `GEMINI_MODEL` | Gemini model (Gemini provider only) | `gemini-4-hydrogen-low` on Windows, `gemini-3.8-flash-medium` on macOS |
| `GEMINI_PRINT_TIMEOUT` | `agy --print-timeout` value (Gemini provider only) | `5m` |
| `AGY_CLI_PATH` | Antigravity CLI (`agy`) binary path when not on `PATH` (Gemini provider only) | — |

> `npm run schema` fetches supported models at runtime — Claude via `docs.anthropic.com` (current section), Gemini via `agy models`, Codex via `~/.codex/models_cache.json`. `*_MODEL` above is the model used by the chat server. With Gemini on Windows, `GEMINI_MODEL` is also the default choice in `npm run schema`.

### Per-DB differences

| DB | Port | Target-DB variable | Mapping-file variable |
|---|---|---|---|
| MongoDB | `27017` | `DB_DATABASE` | `COLLECTION_MAPPING_FILE=./collection-mapping.md` |
| MySQL | `3306` | `DB_DATABASE` | `TABLE_MAPPING_FILE=./table-mapping.md` |
| PostgreSQL | `5432` | `DB_DATABASE` | `TABLE_MAPPING_FILE=./table-mapping.md` |
| **Oracle** | `1521` | **`DB_SERVICE_NAME`** (PDB service name) | `TABLE_MAPPING_FILE=./table-mapping.md` |
| MSSQL | `1433` | `DB_DATABASE` | `TABLE_MAPPING_FILE=./table-mapping.md` |

> Oracle uses `DB_SERVICE_NAME` instead of `DB_DATABASE` (e.g. `FREEPDB1`).

---

## Security

`.env` holds your DB connection details. **You create and edit `.env` yourself.** Do not ask an LLM to read or change it.

The generated project does not put the DB host, user, or password in the text it sends to the LLM. It does include the database name and schema, which the LLM needs to write queries. When it calls the LLM, it does not pass the connection details read from `.env` as environment variables either.

### How the LLM is kept from reading or writing `.env`

| LLM | Chat | `npm run schema`, and `npm run erd` for MongoDB |
|---|---|---|
| **Claude** (Windows) | All tools are turned off, and MCP servers you registered are not used. The deny rules in `.claude/settings.local.json` also apply | Tools are turned off as in chat. The script saves the files, not the LLM |
| **Claude** (macOS, Linux) | The LLM gets a single turn, so even if a tool reads a file, the content never goes back to the LLM. The deny rules in `.claude/settings.local.json` also apply | ⚠️ Only the deny rules apply, and they **do not block everything** (see below) |
| **Codex** | The shell and other tools are turned off, and it runs in an empty folder without `.env` | Tools are turned off as in chat. The script saves the files, not the LLM |
| **Gemini** | File, command, web, and MCP tools are all denied, and it runs in an empty folder without `.env` | Tools are denied as in chat. The script saves the files, not the LLM |

`npm run erd` for SQL databases does not call the LLM.

### Limits

- **`npm run schema`, and `npm run erd` for MongoDB, with Claude on macOS and Linux**: Claude saves the files through the shell, so the shell stays on. Commands such as `cat .env` are denied, but commands that do not name `.env`, such as `grep -r`, and programs such as `node` can still read it. `node` can also change it. The deny rules do not cover the other files that hold passwords (for example `docker/docker-compose.yml`, `scripts/seed.sh` if you chose sample data for a database other than PostgreSQL, and `.credentials` for MySQL). The scripts never ask for this, but nothing prevents it.
- **`@file` in Claude chat**: if a question contains something like `@docker/docker-compose.yml`, Claude Code attaches the content of that file and sends it to the LLM. The deny rules block `@.env`, but not the other files above that hold passwords (on Windows, `scripts/seed.ts` instead of `scripts/seed.sh`).
- **Claude user settings on macOS and Linux**: if you allow `Bash` in `~/.claude/settings.json`, the LLM can change `.env` or copy it to another file from chat too. The two points about the shell and user settings were confirmed on 2026-12-27 with Windows 11 and Claude Code 2.1.356, using the same arguments as macOS. They were not run on macOS or Linux.
- **CLIs you run yourself**: the measures above are for when the project calls the LLM. If you run `claude`, `codex`, or `agy` yourself in the project folder, it can read `.env`. The deny rules apply to `claude`, but as described above they do not block everything.
- **Projects created earlier**: blocking the Codex and Gemini tools was added on 2026-12-26, and the Claude tools on Windows on 2026-12-27. Projects created before that must be created again to be protected.
- **CLI versions**: confirmed with Codex 0.178.0-alpha.5 (Mac) and 0.180.0 (Windows), with Gemini's `agy` 1.6.4, and with Claude Code 2.1.356 (Windows). Older versions that do not know the blocking options refuse to run. Update them with `claude update`, `codex update`, or `agy update`. Whether the browser tools of `agy` are blocked was not confirmed.
- **Codex user settings**: `~/.codex/config.toml` is not read, so proxy and model provider settings in it do not apply. Your login still works.

It is safer to use a DB account that only has read permission.

### Other accounts on the same PC

File permissions only keep **other accounts** on the same PC from reading `.env`. The LLM CLI runs under your own account, so file permissions do not block it.

- **macOS, Linux**: if you choose automatic setup when creating the project, `.env` is readable and writable only by you (`0600`). If you did not choose automatic setup, run `chmod 600 .env` after creating the file.
- **Windows**: permissions are not changed. Depending on the folder, other accounts can read and change the `.env` of a project created outside your user folder (`C:\Users\<user>`). See the [Windows setup guide](./WINDOWS_SETUP.md#keeping-other-accounts-from-reading-env).

The permissions of other files that hold passwords, such as `docker/docker-compose.yml`, are not changed.

---

## Collection info configuration

These files tell the LLM which collections (tables) to look for and by what keywords.

### Auto-generation (recommended)

```bash
npm run schema
```

Connects to the DB, extracts the collection list, row counts, and fields, and lets the LLM produce `index.md` and `collection-mapping.md`. The script does not send DB credentials to the LLM. See [Security](#security) for how the LLM is kept from reading `.env` directly, and the limits.

### Manual editing

You can tweak the auto-generated files or write them from scratch using the format below.

Edit `index.md` and `collection-mapping.md` in the generated project to tell the LLM which collections (tables) to look up for which keywords.

**index.md** — collection summary (used in the UI modal and injected into the system prompt)

```markdown
# Collection index
> **database**: `mydb` — 3 collections
> Last updated: 2025-01-01

## Collections

| Collection | Description |
|---|---|
| `users` | Users (1,200 rows) |
| `orders` | Orders (45,000 rows) |
| `products` | Products (800 rows) |
```

**collection-mapping.md** — natural-language keyword mapping (used by the LLM to pick the right collection)

```markdown
# Collection natural-language mapping

| Collection | Keywords | Key fields | Description |
|---|---|---|---|
| `users` | user, member, account | `name`, `email`, `createdAt` | Registered users |
| `orders` | order, purchase, payment | `userId`, `amount`, `status` | Order history |
```

If you need per-field detail, add `collections/<collection-name>.md`. The LLM does not open the file: the server reads it for the column names in the result table and also puts the field names into the prompt.

---

## Using a local DB (Docker)

If you pick "Create a new DB with Docker" during project creation, `docker/docker-compose.yml` is generated and `npm run seed` sets up sample data in one shot.

```bash
docker compose -f docker/docker-compose.yml up -d
npm run seed     # (optional) load sample data
```

If `.env` exists, the seed script fills in the DB name (and the account for MySQL and Oracle). Take the remaining connection info from `docker/docker-compose.yml`. For a remote DB, edit `.env` manually and skip the seed step.

---

## Reference documentation layout

Folders that contain the building-block documentation used when writing a new template.  
LLM providers and databases are documented separately, then combined into `templates/mac/<llm>-<db>/` and `templates/windows/<llm>-<db>/`.

```
1. llm_provider/          ← Per-LLM integration docs
├── claude/
├── gemini/
└── codex/

2. database/              ← Per-DB integration docs
├── MongoDB/
├── MySQL/
├── PostgreSQL/
├── Oracle Database/
└── Microsoft SQL Server/
```

### 1. llm_provider/\<name\>/

Each LLM-provider folder documents how the server invokes that LLM.

| File | Contents |
|---|---|
| `README.md` | Provider overview, official docs link, prerequisites |
| `spawn.md` | How to run the LLM as a subprocess from the server (CLI command, args, stream handling) |
| `system-prompt.md` | Guide for writing the system prompt for a DB-query assistant |
| `env.md` | Required environment variables (model name, CLI path, etc.) |
| `models.md` | Available models and speed/cost/quality comparison |

**Example — `1. llm_provider/claude/spawn.md`**

```markdown
## Spawning the Claude CLI

Run the claude CLI as a subprocess from the server.

\`\`\`javascript
spawn('claude', [
  '-p', userMessage,
  '--allowedTools', '__none__',   // Mac: no tool is pre-approved. Windows uses '--tools', '', '--strict-mcp-config' (all tools off)
  '--system-prompt', systemPrompt,
  '--output-format', 'stream-json',
  '--verbose',
  '--max-turns', '1',
  '--model', 'claude-haiku-4-5-20251001',
])
\`\`\`

Output: an NDJSON stream. Parse each line and switch on the `type` field.
- `system` → session start
- `assistant` → LLM response
- `result` → final response; the server extracts the query JSON from it and runs it
```

---

### 2. database/\<name\>/

Each database folder documents how to connect and query that DB.

| File | Contents |
|---|---|
| `README.md` | DB overview, driver/library, official docs link |
| `connection.md` | Connection pool setup (URI format, auth, max connections) |
| `query.md` | Implementing simple queries (filters, sorts, row limits) |
| `aggregate.md` | MongoDB only — implementing aggregation pipelines |
| `join-group.md` | SQL DBs only — writing join and aggregation queries |
| `instant-client.md` | Oracle only — Instant Client notes |
| `docs_url.md` | Official documentation URLs |
| `type-conversion.md` | Rules for converting LLM-supplied JSON values to DB types (ObjectId, Date, Decimal, etc.) |

**Example — `2. database/MongoDB/connection.md`**

```markdown
## MongoDB connection pool

Driver: `mongodb` (official Node.js driver)

\`\`\`typescript
import { MongoClient } from 'mongodb';

const uri = `mongodb://${USER}:${PASS}@${HOST}:${PORT}/${DB}?authSource=admin`;
const client = new MongoClient(uri, { maxPoolSize: 5 });
await client.connect();
\`\`\`

- `maxPoolSize: 5` — tune to expected concurrency
- Call `client.close()` when the server shuts down
- Query timeout: enforce with the `maxTimeMS: 30000` option
```

---

### How the folders map to templates

```
1. llm_provider/claude/     ─┐
                             ├─ combined into templates/mac/claude-mongodb/
2. database/MongoDB/        ─┘
```

When adding a new combination, use the docs in each folder as reference for the LLM-invocation and DB-integration parts of `server.ts`.

---

## Adding a new combination template (contributing)

> For running a local clone build, see [Quick start → Create the project](#create-the-project).

1. Consult `1. llm_provider/<llm>/` and `2. database/<db>/` to learn the integration.
2. Create `templates/mac/<llm>-<db>/` and add the files specific to that combination (`server.ts` and so on). Files that several combinations use unchanged live once under `templates/shared/<OS>/<scope>/` and are merged in when a project is created. OS is `mac`, `windows` or `all` (both). The scope is `common` (every combination), `sql` (everything except MongoDB), a database name, or an LLM name. If both places contain the same path, no project is created, so when one combination must differ, move the file out of the shared folder into each template that uses it. (The Windows counterpart goes under `templates/windows/<llm>-<db>/` — see the [Windows platform spec](./docs/windows-platform-spec.md)).
3. Add `'<llm>-<db>'` to `AVAILABLE_COMBOS` in `src/index.ts`. For a new LLM or database, also add its on-screen name in `src/compose-template.ts`.
4. Rebuild with `npm run build` (the build script sets the executable bit on `dist/index.js` automatically).
5. Verify end-to-end: `node dist/index.js my-app` → `npm run schema` → `npm start`.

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

## License

MIT
