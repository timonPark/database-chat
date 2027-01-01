#!/usr/bin/env node
import * as p from '@clack/prompts';
import pc from 'picocolors';
import { cp, mkdir, rename, readFile, writeFile } from 'fs/promises';
import { existsSync, readFileSync, writeFileSync, chmodSync, copyFileSync } from 'fs';
import { execSync, spawnSync } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';
import { composeTemplate, TEMPLATES_DIR, type Platform } from './compose-template.js';
import { toCrlf, toLf, writeTemplateBatFiles } from './line-endings.js';
import { nextSteps } from './next-steps.js';
import { securityNotice } from './security-notice.js';
import { checkWindowsCli } from './windows-cli-check.js';
import { buildWindowsReadme } from './windows-readme.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DOCKER_DIR   = path.join(__dirname, '..', 'docker');
const SEEDS_DIR    = path.join(__dirname, '..', 'seeds');

/**
 * 템플릿 package.json 의 engines.node 하한을 읽는다 (">=X[.Y[.Z]]" 형태만 지원).
 * engines 가 없거나 다른 형태면 null → 검사를 건너뛴다.
 */
function readTemplateNodeFloor(templateDir: string): string | null {
  try {
    const pkg = JSON.parse(readFileSync(path.join(templateDir, 'package.json'), 'utf8')) as {
      engines?: { node?: string };
    };
    const m = /^>=\s*(\d+(?:\.\d+){0,2})$/.exec(pkg.engines?.node ?? '');
    return m ? m[1] : null;
  } catch {
    return null;
  }
}

/** 하한 이상이면 true. current/floor 모두 "X.Y.Z" (빠진 자리는 0). */
function nodeSatisfiesFloor(current: string, floor: string): boolean {
  const a = current.replace(/^v/, '').split('.').map((n) => parseInt(n, 10) || 0);
  const b = floor.split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) {
    const x = a[i] ?? 0;
    const y = b[i] ?? 0;
    if (x !== y) return x > y;
  }
  return true;
}

const IS_WINDOWS = process.platform === 'win32';
// 안내 문구용 .env 복사 명령 — `copy` 는 cmd.exe·PowerShell 양쪽에서 동작
const ENV_COPY_CMD = IS_WINDOWS ? 'copy .env.example .env' : 'cp .env.example .env';

/**
 * 크로스플랫폼 spawnSync.
 * Why: Windows 에서 npm/pnpm/yarn 등은 .cmd 래퍼라 shell 없이 실행하면
 * ENOENT/EINVAL 로 실패한다. 반대로 shell:true 에 args 배열을 넘기면 DEP0190 경고가 난다.
 * 그래서 Windows 에서는 명령 문자열을 직접 조립해 shell 로 실행한다.
 * (args 에 개행이 들어가는 긴 프롬프트에는 사용하지 말 것 — cmd.exe 인용 규칙상 깨진다)
 */
function run(
  cmd: string,
  args: string[],
  opts: Parameters<typeof spawnSync>[2] = {},
): ReturnType<typeof spawnSync> {
  if (!IS_WINDOWS) return spawnSync(cmd, args, opts);
  const quote = (a: string) => (/^[\w\-.\/\\:=@]+$/.test(a) ? a : `"${a.replace(/"/g, '""')}"`);
  return spawnSync([cmd, ...args].map(quote).join(' '), { ...opts, shell: true });
}

// ── 선택지 정의 ─────────────────────────────────────────────────────────────

const LLM_PROVIDERS: Array<{ value: string; label: string; hint: string }> = [
  { value: 'claude', label: 'Claude', hint: 'Anthropic — claude-haiku / sonnet' },
  { value: 'gemini', label: 'Gemini', hint: 'Google — coming soon' },
  { value: 'codex', label: 'Codex', hint: 'OpenAI — coming soon' },
];

const DATABASES: Array<{ value: string; label: string; hint: string }> = [
  { value: 'mongodb',    label: 'MongoDB',                hint: 'document' },
  { value: 'mysql',      label: 'MySQL',                  hint: 'coming soon' },
  { value: 'postgresql', label: 'PostgreSQL',             hint: 'coming soon' },
  { value: 'oracle',     label: 'Oracle Database',        hint: 'coming soon' },
  { value: 'mssql',      label: 'Microsoft SQL Server',   hint: 'coming soon' },
];

const PACKAGE_MANAGERS = ['npm', 'pnpm', 'yarn'] as const;
type PackageManager = (typeof PACKAGE_MANAGERS)[number];

// 실제 템플릿이 존재하는 조합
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

// ── 유틸 ─────────────────────────────────────────────────────────────────────

function cancel(msg = 'Cancelled'): never {
  p.cancel(msg);
  process.exit(0);
}

function isCancelled(v: unknown): v is symbol {
  return p.isCancel(v);
}

function detectPackageManager(): PackageManager {
  const ua = process.env.npm_config_user_agent ?? '';
  if (ua.startsWith('pnpm')) return 'pnpm';
  if (ua.startsWith('yarn')) return 'yarn';
  return 'npm';
}

async function updatePackageName(targetDir: string, name: string): Promise<void> {
  const pkgPath = path.join(targetDir, 'package.json');
  const raw = await readFile(pkgPath, 'utf-8');
  const pkg = JSON.parse(raw) as Record<string, unknown>;
  pkg.name = name;
  await writeFile(pkgPath, JSON.stringify(pkg, null, 2) + '\n');
}

async function generateDockerCompose(targetDir: string, database: string, projectName: string): Promise<void> {
  const src = path.join(DOCKER_DIR, database, 'docker-compose.yml');
  const raw = await readFile(src, 'utf-8');
  const rendered = raw.replaceAll('{{PROJECT_NAME}}', projectName);
  const destDir = path.join(targetDir, 'docker');
  await mkdir(destDir, { recursive: true });
  await writeFile(path.join(destDir, 'docker-compose.yml'), rendered);
}

async function generateSeedScript(targetDir: string, database: string, projectName: string): Promise<void> {
  const seedDir = path.join(SEEDS_DIR, database);

  // seed.sh 복사 및 플레이스홀더 치환
  const scriptSrc = path.join(seedDir, 'seed.sh');
  const scriptRaw = await readFile(scriptSrc, 'utf-8');
  const scriptsDir = path.join(targetDir, 'scripts');
  await mkdir(scriptsDir, { recursive: true });
  await writeFile(
    path.join(scriptsDir, 'seed.sh'),
    toLf(scriptRaw).replaceAll('{{PROJECT_NAME}}', projectName),
  );

  // MongoDB: index.md / collection-mapping.md 는 하드코딩된 시드를 두지 않는다.
  // `pnpm run schema` 실행 시 scripts/generate-index.ts 가 collections/*.md 를 스캔해
  // 실제 DB 상태를 반영한 두 파일을 deterministic 하게 생성한다. 시드 원본을 두면
  // 부분 업데이트 시 실제 상태와 어긋난 채로 UI 에 노출되는 사고가 발생한다.
}

/** Windows 앱의 seed 는 bash 없이 Node 로 돈다 (docs/windows-platform-spec.md §10). */
async function generateNodeSeedScript(targetDir: string, database: string, projectName: string): Promise<void> {
  const scriptsDir = path.join(targetDir, 'scripts');
  const script = await readFile(path.join(SEEDS_DIR, database, 'seed.ts'), 'utf-8');
  await writeFile(path.join(scriptsDir, 'seed.ts'), script.replaceAll('{{PROJECT_NAME}}', projectName));
  copyFileSync(path.join(SEEDS_DIR, 'shared', 'docker-seed.ts'), path.join(scriptsDir, 'docker-seed.ts'));
}

const DB_DOCS_URL: Record<string, string> = {
  mongodb:    'https://www.mongodb.com/ko-kr/docs/',
  mysql:      'https://dev.mysql.com/doc/',
  postgresql: 'https://www.postgresql.org/docs/',
  oracle:     'https://docs.oracle.com/en/database/oracle/index.html',
  mssql:      'https://learn.microsoft.com/ko-kr/sql/?view=sql-server-ver17',
};

const DB_QUERY_TIPS: Record<string, string[]> = {
  mongodb: [
    '$match를 파이프라인 초반에 배치해 스캔 도큐먼트 수를 줄이세요',
    'explain()으로 쿼리 실행 계획(IXSCAN vs COLLSCAN)을 확인하세요',
    '자주 조회하는 필드에 createIndex()로 인덱스를 추가하세요',
    'Covered Query(인덱스만으로 응답)를 활용하면 도큐먼트 패치를 생략할 수 있습니다',
  ],
  mysql: [
    'EXPLAIN으로 실행 계획을 확인하고 type=ALL(풀스캔)을 제거하세요',
    'SELECT *를 피하고 필요한 컬럼만 명시하세요',
    '자주 WHERE/JOIN에 사용되는 컬럼에 인덱스를 추가하세요',
    'Prepared Statement로 SQL Injection 방지 + 쿼리 캐시를 활용하세요',
  ],
  postgresql: [
    'EXPLAIN ANALYZE로 실제 실행 시간과 계획을 함께 확인하세요',
    'pg_stat_statements 확장으로 느린 쿼리를 추적하세요',
    '부분 인덱스(Partial Index)로 인덱스 크기와 유지 비용을 줄이세요',
    'pgBouncer 등 connection pool을 사용해 연결 수를 관리하세요',
  ],
  oracle: [
    'EXPLAIN PLAN FOR로 실행 계획을 확인하세요',
    'Bind Variable을 사용해 하드 파싱(Hard Parse)을 방지하세요',
    'SQL 힌트(/*+ INDEX(...) */)로 옵티마이저 동작을 제어할 수 있습니다',
    'V$SQL 뷰로 고비용 쿼리를 모니터링하세요',
  ],
  mssql: [
    '실행 계획(Execution Plan) 탭 또는 SET SHOWPLAN_ALL ON으로 분석하세요',
    'sp_executesql로 파라미터화 쿼리를 실행해 플랜 캐시를 재사용하세요',
    'Filtered Index로 특정 WHERE 조건에 최적화된 인덱스를 만드세요',
    'sys.dm_exec_query_stats 뷰로 CPU/IO 고비용 쿼리를 찾으세요',
  ],
};

const DB_DRIVER_DEPS: Record<string, Record<string, string>> = {
  mongodb:    { mongodb: '^6.0.0' },
  mysql:      { mysql2: '^3.0.0' },
  postgresql: { pg: '^8.0.0', '@types/pg': '^8.11.0' },
  oracle:     { oracledb: '^6.0.0' },
  mssql:      { mssql: '^11.0.0' },
};

const DB_ENV_EXAMPLE: Record<string, string> = {
  mongodb: [
    'PORT=3111',
    'DB_HOST=127.0.0.1',
    'DB_PORT=27017',
    'DB_DATABASE=',
    'DB_USER_NAME=',
    'DB_USER_PASSWORD=',
    'CLAUDE_MODEL=claude-haiku-4-5-20251001',
    'CLAUDE_MAX_TURNS=10',
  ].join('\n'),
  mysql: [
    'PORT=3111',
    'DB_HOST=127.0.0.1',
    'DB_PORT=3306',
    'DB_DATABASE=sakila',
    'DB_USER_NAME=dbuser',
    'DB_USER_PASSWORD=',
    'CLAUDE_MODEL=claude-haiku-4-5-20251001',
    'CLAUDE_MAX_TURNS=10',
  ].join('\n'),
  postgresql: [
    'PORT=3111',
    'DB_HOST=127.0.0.1',
    'DB_PORT=5432',
    'DB_DATABASE=',
    'DB_USER_NAME=',
    'DB_USER_PASSWORD=',
    'CLAUDE_MODEL=claude-haiku-4-5-20251001',
    'CLAUDE_MAX_TURNS=10',
  ].join('\n'),
  oracle: [
    'PORT=3111',
    'DB_HOST=127.0.0.1',
    'DB_PORT=1521',
    'DB_SERVICE_NAME=',
    'DB_USER_NAME=',
    'DB_USER_PASSWORD=',
    'CLAUDE_MODEL=claude-haiku-4-5-20251001',
    'CLAUDE_MAX_TURNS=10',
  ].join('\n'),
  mssql: [
    'PORT=3111',
    'DB_HOST=127.0.0.1',
    'DB_PORT=1433',
    'DB_DATABASE=',
    'DB_USER_NAME=',
    'DB_USER_PASSWORD=',
    'CLAUDE_MODEL=claude-haiku-4-5-20251001',
    'CLAUDE_MAX_TURNS=10',
  ].join('\n'),
};

async function generateMinimalPackageJson(
  targetDir: string,
  database: string,
  projectName: string,
): Promise<void> {
  const deps = {
    dotenv: '^16.0.0',
    tsx: '^4.0.0',
    ...(DB_DRIVER_DEPS[database] ?? {}),
  };
  const pkg = {
    name: projectName,
    version: '0.1.0',
    private: true,
    type: 'module',
    scripts: {
      seed:   'bash scripts/seed.sh',
      schema: 'bash scripts/generate-schema.sh',
      erd:    'npx --no-install tsx scripts/generate-erd.ts',
    },
    dependencies: deps,
  };
  await writeFile(path.join(targetDir, 'package.json'), JSON.stringify(pkg, null, 2) + '\n');
}

async function generateEnvExample(targetDir: string, database: string): Promise<void> {
  const content = DB_ENV_EXAMPLE[database] ?? '';
  await writeFile(path.join(targetDir, '.env.example'), content + '\n');
}

async function addSeedScript(targetDir: string, command: string): Promise<void> {
  const pkgPath = path.join(targetDir, 'package.json');
  const raw = await readFile(pkgPath, 'utf-8');
  const pkg = JSON.parse(raw) as { scripts?: Record<string, string> };
  pkg.scripts = { ...pkg.scripts, seed: command };
  await writeFile(pkgPath, JSON.stringify(pkg, null, 2) + '\n');
}

/**
 * 템플릿에 Node 기반 스키마 생성 스크립트(scripts/generate-schema.ts)가 포함돼 있는지 확인.
 * Why (docs/windows-platform-spec.md §5): Windows 템플릿은 bash 대신 generate-schema.ts 를 쓴다.
 * 이 파일이 있으면 generate-schema.sh 생성과 package.json schema 스크립트 덮어쓰기를 건너뛰어야 한다.
 * (건너뛰지 않으면 "schema": "bash scripts/generate-schema.sh" 로 덮여 Windows 에서 WSL bash 오류 발생)
 */
/**
 * seeds 의 공용 스크립트를 프로젝트로 복사. keepExisting 이면 템플릿이 이미 제공한 파일은 보존한다.
 * Why: Windows template 은 find-cli.ts·stdin 프롬프트 전달 등 Windows 대응이 들어간
 * 자체 버전(generate-erd.ts, generate-index.ts 등)을 갖고 있다. seeds 의 Mac 버전으로 덮어쓰면
 * `spawnSync claude ENOENT` 가 재발한다 (windows-platform-spec §1·§2).
 */
async function copySeedFile(src: string, dest: string, keepExisting: boolean): Promise<void> {
  if (keepExisting && existsSync(dest)) return;
  await cp(src, dest);
}

/**
 * seeds 의 provider 전용 스크립트 경로. `<name>.<provider>.ts` 가 있으면 그것을, 없으면 `<name>.ts` (Claude) 를 쓴다.
 * Why (#176): mongodb generate-index · generate-erd 는 LLM CLI 를 직접 호출하므로 provider 마다 구현이 다르다.
 */
function seedFileForProvider(database: string, name: string, provider: string): string {
  const specific = path.join(SEEDS_DIR, database, `${name}.${provider}.ts`);
  return existsSync(specific) ? specific : path.join(SEEDS_DIR, database, `${name}.ts`);
}

function hasNodeSchemaScript(targetDir: string): boolean {
  return existsSync(path.join(targetDir, 'scripts', 'generate-schema.ts'));
}

async function generateSchemaScript(
  targetDir: string,
  database: string,
  provider: string,
  opts: { skipBash?: boolean; keepExisting?: boolean } = {},
): Promise<void> {
  const promptSrc    = path.join(SEEDS_DIR, database, `generate-schema-prompt.${provider}.md`);
  const extractSrc   = path.join(SEEDS_DIR, database, 'extract-schema.ts');
  if (!existsSync(promptSrc) || !existsSync(extractSrc)) return;

  const scriptsDir = path.join(targetDir, 'scripts');
  await mkdir(scriptsDir, { recursive: true });
  const keep = !!opts.keepExisting;
  await copySeedFile(promptSrc,  path.join(scriptsDir, 'generate-schema-prompt.md'), keep);
  await copySeedFile(extractSrc, path.join(scriptsDir, 'extract-schema.ts'), keep);

  // MongoDB: index.md / collection-mapping.md 를 deterministic 하게 조립하는 스크립트
  if (database === 'mongodb') {
    const indexGenSrc = seedFileForProvider(database, 'generate-index', provider);
    if (existsSync(indexGenSrc)) {
      await copySeedFile(indexGenSrc, path.join(scriptsDir, 'generate-index.ts'), keep);
    }
  }

  if (opts.skipBash) return;
  const sh = buildGenerateSchemaSh(database, provider);
  await writeFile(path.join(scriptsDir, 'generate-schema.sh'), sh, { mode: 0o755 });
}

interface EntityConfig {
  database: string;
  isMongo: boolean;
  mappingFile: string;      // collection-mapping.md / table-mapping.md
  dbEnvKey: string;         // DB_DATABASE / DB_SERVICE_NAME
  entityTag: string;        // COLLECTION / TABLE
  entityLabel: string;      // 컬렉션 / 테이블
  entityDir: string;        // collections / tables
  entityKey: string;        // JSON key for gemini/codex 응답
  dbDisplayName: string;    // MongoDB / MySQL / PostgreSQL / Oracle / MSSQL
  fieldLabel: string;       // 필드 / 컬럼
  relatedLabel: string;     // 관련 컬렉션 / 관련 테이블
  idFieldExample: string;   // 마크다운 예시 로우
}

function getEntityConfig(database: string): EntityConfig {
  const isMongo = database === 'mongodb';
  const dbDisplayNames: Record<string, string> = {
    mongodb: 'MongoDB', mysql: 'MySQL', postgresql: 'PostgreSQL',
    oracle: 'Oracle', mssql: 'MSSQL',
  };
  return {
    database,
    isMongo,
    mappingFile:   isMongo ? 'collection-mapping.md' : 'table-mapping.md',
    dbEnvKey:      database === 'oracle' ? 'DB_SERVICE_NAME' : 'DB_DATABASE',
    entityTag:     isMongo ? 'COLLECTION' : 'TABLE',
    entityLabel:   isMongo ? '컬렉션' : '테이블',
    entityDir:     isMongo ? 'collections' : 'tables',
    entityKey:     isMongo ? 'collections' : 'tables',
    dbDisplayName: dbDisplayNames[database] ?? database,
    fieldLabel:    isMongo ? '필드' : '컬럼',
    relatedLabel:  isMongo ? '관련 컬렉션' : '관련 테이블',
    // 백틱은 heredoc(비인용) 안에서 command substitution 으로 해석되므로 반드시 \` 로 이스케이프.
    idFieldExample: isMongo
      ? '| \\`_id\\` | ObjectId | 고유 식별자 |'
      : '| \\`id\\`  | int      | 고유 식별자 |',
  };
}

// #87: provider별 default 모델. 모델 목록은 스크립트 실행 시점에 CLI 로 조회하고
// 조회 실패 시 이 default 하나만 후보로 노출한다 (하드코딩 방지).
const PROVIDER_DEFAULT_MODEL: Record<string, string> = {
  claude: 'claude-haiku-4-5-20251001',
  gemini: 'gemini-3.8-flash-medium',
  codex:  'gpt-5.6-luna',
};

const PROVIDER_MODEL_ENV: Record<string, string> = {
  claude: 'CLAUDE_MODEL',
  gemini: 'GEMINI_MODEL',
  codex:  'CODEX_MODEL',
};

function buildGenerateSchemaSh(database: string, provider: string): string {
  const cfg = getEntityConfig(database);
  const { mappingFile, dbEnvKey, entityTag, entityLabel, entityDir, entityKey,
          dbDisplayName, fieldLabel, relatedLabel, idFieldExample } = cfg;

  const defaultModel = PROVIDER_DEFAULT_MODEL[provider] ?? '';
  const modelEnvKey = PROVIDER_MODEL_ENV[provider] ?? 'MODEL';

  // ── 헤더 ────────────────────────────────────────────────────────────────────
  const header = `#!/usr/bin/env bash
set -euo pipefail

# nvm 자동 활성화 (Node.js 18+ 필요)
export NVM_DIR="\${NVM_DIR:-\$HOME/.nvm}"
if [ -s "\$NVM_DIR/nvm.sh" ]; then
  # yarn 은 자식 프로세스에 PREFIX / npm_config_prefix 를 주입하는데
  # nvm 이 이를 감지해 즉시 실패 (nvm-sh/nvm#3421). npm · pnpm 은 이 변수를 세팅하지 않음.
  unset PREFIX npm_config_prefix
  # shellcheck source=/dev/null
  source "\$NVM_DIR/nvm.sh"
fi

_node_major() {
  node -e "process.stdout.write(process.version.split('.')[0].slice(1))" 2>/dev/null || echo "0"
}
NODE_MAJOR=\$(_node_major)
# yarn 이 스폰한 bash 는 nvm 의 shim PATH 를 물려받지 못해 시스템 Node (구버전) 를 잡을 수 있음.
# nvm.sh 는 source 만으로 버전을 바꾸지 않으므로, 여기서 명시적으로 승격 시도.
if [ "\$NODE_MAJOR" -lt 18 ] 2>/dev/null && command -v nvm >/dev/null 2>&1; then
  # 시도 순서: LTS alias → 설치된 최신 (nvm 의 built-in 'node' alias) → default alias
  # 'node' 는 nvm 이 설치된 버전 중 가장 높은 것으로 항상 resolve 되므로 사용자가 v22 를 깔았다면 확실히 잡힘
  nvm use --lts >/dev/null 2>&1 \
    || nvm use node >/dev/null 2>&1 \
    || nvm use default >/dev/null 2>&1 \
    || true
  NODE_MAJOR=\$(_node_major)
fi
if [ "\$NODE_MAJOR" -lt 18 ] 2>/dev/null; then
  echo "⚠  Node.js 18+ 필요 (현재: \$(node --version 2>/dev/null || echo '없음'))"
  echo "   nvm use --lts 를 실행하거나 Node.js 버전을 업그레이드하세요."
  exit 1
fi

TODAY=$(date +%Y-%m-%d)
DB_NAME=$(grep -v '^#' .env | grep ${dbEnvKey} | cut -d= -f2 | tr -d ' \\r')
`;

  // ── provider별 CLI 감지 (스크립트 상단에서 1회 실행) ────────────────────────
  const providerCliDetect = provider === 'claude'
    ? `# Claude CLI 는 PATH 기반. 별도 감지 없음.\n`
    : provider === 'gemini'
    ? `AGY_BIN="\${AGY_CLI_PATH:-}"
if [ -z "\$AGY_BIN" ]; then
  if command -v agy >/dev/null 2>&1; then
    AGY_BIN="agy"
  elif [ -x "/opt/homebrew/bin/agy" ]; then
    AGY_BIN="/opt/homebrew/bin/agy"
  fi
fi
if [ -z "\$AGY_BIN" ]; then
  echo "오류: Antigravity CLI(agy)를 찾을 수 없습니다."
  echo "      brew install --cask antigravity-cli 로 설치하거나 AGY_CLI_PATH를 설정하세요."
  exit 1
fi
GEMINI_PRINT_TIMEOUT_VALUE="\${GEMINI_PRINT_TIMEOUT:-5m}"
# LLM 이 .env 를 읽거나 쓰지 못하게 도구를 모두 거부한다. scripts/cli-guard.ts 의 AGY_GUARD_ARGS 와 같다.
AGY_GUARD=(--sandbox --settings '{"permissions":{"deny":["read_file(*)","write_file(*)","command(*)","read_url(*)","execute_url(*)","download_url(*)","mcp(*)"]}}')
llm_failed() {
  echo "오류: agy 실행 실패"
  tail -n 20 /tmp/_schema_gemini.log
  echo "모르는 옵션이라는 오류면 agy update 로 Antigravity CLI 를 업데이트한 뒤 다시 시도하세요."
  echo "지운 스키마 문서가 있으면 npm run schema 를 다시 돌려야 만들어집니다."
  rm -rf "\$BATCH_DIR"
  exit 1
}
`
    : `CODEX_BIN="\${CODEX_CLI_PATH:-}"
if [ -z "\$CODEX_BIN" ]; then
  if command -v codex >/dev/null 2>&1; then
    CODEX_BIN="codex"
  elif [ -x "/Applications/ChatGPT.app/Contents/Resources/codex" ]; then
    CODEX_BIN="/Applications/ChatGPT.app/Contents/Resources/codex"
  fi
fi
if [ -z "\$CODEX_BIN" ]; then
  echo "오류: Codex CLI를 찾을 수 없습니다."
  echo "      npm install -g @openai/codex 로 설치하거나 CODEX_CLI_PATH를 설정하세요."
  exit 1
fi
# LLM 이 .env 를 읽거나 쓰지 못하게 도구를 끈다. scripts/cli-guard.ts 의 CODEX_GUARD_ARGS 와 같다.
CODEX_GUARD=(--sandbox read-only --ignore-user-config)
for _feature in shell_tool view_image apps plugins multi_agent browser_use computer_use image_generation in_app_browser tool_suggest hooks goals; do
  CODEX_GUARD+=(--disable "\$_feature")
done
CODEX_GUARD+=(-c 'web_search="disabled"')
llm_failed() {
  echo "오류: Codex CLI 실행 실패"
  tail -n 20 /tmp/_schema_codex.log
  echo "모르는 옵션이나 기능이라는 오류면 codex update 로 Codex CLI 를 업데이트한 뒤 다시 시도하세요."
  echo "지운 스키마 문서가 있으면 npm run schema 를 다시 돌려야 만들어집니다."
  rm -rf "\$BATCH_DIR"
  exit 1
}
`;

  // ── #87 · #94 · #95: AI 모델 선택 — provider별 최적 소스로 런타임 조회 + fallback
  // gemini: `agy models` 서브커맨드 파싱.
  // codex: 별도 list-models 서브커맨드 없음. ~/.codex/models_cache.json (codex CLI 가 자체 유지) 에서 slug 추출.
  // claude: 안정적인 list-models 경로 없음. Anthropic docs 페이지 크롤 (오프라인 시 alias fallback).
  let modelQuery: string;
  if (provider === 'gemini') {
    modelQuery = `echo "  (agy models 로 지원 모델 조회 중...)"
while IFS= read -r _line; do
  _model=\$(echo "\$_line" | awk '{print \$1}' | tr -d ' \\t\\r')
  case "\$_model" in
    gemini-*) _MODELS+=("\$_model") ;;
  esac
done < <("\$AGY_BIN" models 2>/dev/null || true)`;
  } else if (provider === 'codex') {
    modelQuery = `_CODEX_CACHE="\$HOME/.codex/models_cache.json"
if [ -r "\$_CODEX_CACHE" ] && command -v python3 >/dev/null 2>&1; then
  echo "  (~/.codex/models_cache.json 에서 지원 모델 조회 중...)"
  while IFS= read -r _model; do
    [ -n "\$_model" ] && _MODELS+=("\$_model")
  done < <(python3 -c "
import json, sys
try:
    with open('\$_CODEX_CACHE') as f: data = json.load(f)
    for m in data.get('models', []):
        slug = m.get('slug')
        if slug: print(slug)
except Exception: pass
" 2>/dev/null)
fi`;
  } else {
    // claude: Anthropic docs 페이지 (platform.claude.com 으로 리다이렉트) 에서 현재 지원 모델 크롤.
    // 페이지에 있는 slug 를 그대로 뽑으면 "Legacy models" 섹션까지 포함돼 subscription 이 접근 못하는
    // claude-haiku-3-5 등이 섞이므로, Legacy 섹션 이전 (=현재 지원) 만 대상.
    // 현재 섹션은 slug 대신 "Haiku 4.5" / "Sonnet 5.5" / "Opus 5.5" 형태로 표기돼 slug 로 변환한다.
    // 오프라인·타임아웃·페이지 구조 변경 시 alias 3개 fallback (CLI 가 alias 항상 지원).
    modelQuery = `_DOCS_URL="https://docs.anthropic.com/en/docs/about-claude/models"
echo "  (Anthropic docs 에서 모델 목록 조회 중...)"
_HTML=\$(curl -sL --max-time 5 "\$_DOCS_URL" 2>/dev/null || true)
if [ -n "\$_HTML" ]; then
  # "Legacy models" 이전 섹션만 사용 (해당 문자열이 없으면 전체 HTML)
  _CUR=\$(printf '%s' "\$_HTML" | awk 'BEGIN{RS="Legacy models"} NR==1{print}')
  while IFS= read -r _model; do
    [ -n "\$_model" ] && _MODELS+=("\$_model")
  done < <(printf '%s' "\$_CUR" \\
    | grep -oE '(Haiku|Sonnet|Opus) [0-9]+\\.[0-9]+' \\
    | awk '{tier=tolower(\$1); ver=\$2; gsub(/\\./, "-", ver); print "claude-" tier "-" ver}' \\
    | sort -u -r)
fi

# 크롤 실패 시 default + alias 3개 (CLI 가 alias 를 latest 로 항상 resolve)
if [ \${#_MODELS[@]} -eq 0 ]; then
  _MODELS=("haiku" "sonnet" "opus")
fi`;
  }

  const modelSelection = `
# ── AI 모델 선택 (#87) — 런타임 CLI 조회 + fallback ─────────────────────────
_DEFAULT_MODEL="${defaultModel}"
_MODELS=()

${modelQuery}

# 기본 모델을 항상 1번에 두고 나머지에서 중복을 뺀다 — Enter(default=1) 가 (default) 표시된 모델을 고르도록 (#177).
# 조회 결과가 없으면 default 하나만 후보가 된다. (set -u: 빈 배열 전개는 \${arr[@]+...} 로 감싼다)
_ORDERED=("\$_DEFAULT_MODEL")
for _m in \${_MODELS[@]+"\${_MODELS[@]}"}; do
  if [ "\$_m" != "\$_DEFAULT_MODEL" ]; then _ORDERED+=("\$_m"); fi
done
_MODELS=("\${_ORDERED[@]}")

echo "사용할 AI 모델을 선택하세요:"
_idx=0
for _M in "\${_MODELS[@]}"; do
  _idx=\$((_idx + 1))
  _marker=""
  [ "\$_M" = "\$_DEFAULT_MODEL" ] && _marker=" (default)"
  echo "  \$_idx) \$_M\$_marker"
done
_MAX=\$((_idx + 1))
echo "  \$_MAX) 직접 입력"

read -rp "선택 [1-\$_MAX, default=1]: " MODEL_CHOICE
MODEL_CHOICE=\${MODEL_CHOICE:-1}
if ! [[ "\$MODEL_CHOICE" =~ ^[0-9]+\$ ]] || [ "\$MODEL_CHOICE" -lt 1 ] || [ "\$MODEL_CHOICE" -gt "\$_MAX" ]; then
  echo "잘못된 선택: \$MODEL_CHOICE"; exit 1
fi
if [ "\$MODEL_CHOICE" = "\$_MAX" ]; then
  read -rp "모델명: " MODEL_VALUE
  if [ -z "\$MODEL_VALUE" ]; then echo "모델명이 비어있습니다. 종료."; exit 1; fi
else
  MODEL_VALUE="\${_MODELS[\$((MODEL_CHOICE - 1))]}"
fi
export ${modelEnvKey}="\$MODEL_VALUE"
echo "  선택된 모델: \$MODEL_VALUE"
echo ""
`;

  // ── #83: 업데이트 범위 선택 ──────────────────────────────────────────────────
  const modeSelection = `
# ── 업데이트 범위 선택 (#83) ──────────────────────────────────────────────────
echo "업데이트 범위를 선택하세요:"
echo "  1) 전체 업데이트 — 모든 ${entityLabel} 재생성 + index.md/${mappingFile} 갱신"
echo "  2) 부분 업데이트 — ${entityDir}/ 폴더에 아직 .md 없는 ${entityLabel}만"
echo "  3) 부분 업데이트 — 직접 지정한 ${entityLabel}만"
read -rp "선택 [1-3, default=1]: " MODE_CHOICE
MODE_CHOICE=\${MODE_CHOICE:-1}

CUSTOM_NAMES=""
case "\$MODE_CHOICE" in
  1) MODE="full" ;;
  2) MODE="partial-missing" ;;
  3)
    MODE="partial-custom"
    read -rp "${entityLabel}명 입력 (공백 또는 쉼표 구분): " CUSTOM_NAMES
    CUSTOM_NAMES=\$(echo "\$CUSTOM_NAMES" | tr ',' ' ' | tr -s ' ')
    if [ -z "\$(echo "\$CUSTOM_NAMES" | tr -d ' ')" ]; then
      echo "입력이 비어있습니다. 종료."; exit 1
    fi
    ;;
  *) echo "잘못된 선택: \$MODE_CHOICE"; exit 1 ;;
esac
echo "  선택된 모드: \$MODE"
echo ""
`;

  // ── 스키마 추출 + 모드 필터링 + 재생성 대상 삭제 + 10개 배치 분할 ─────────
  const extractAndBatch = `
# ── [1/3] 스키마 추출 ────────────────────────────────────────────────────────
echo "[1/3] DB 스키마 추출 중..."
SCHEMA=\$(npx --no-install tsx scripts/extract-schema.ts)
_EXTRACTED_COUNT=\$(echo "\$SCHEMA" | grep -c "^\\[${entityTag}\\]" || true)
echo "      ${entityLabel} \${_EXTRACTED_COUNT}개 추출 완료"

if [ "\$MODE" != "full" ]; then
  SCHEMA=\$(python3 - "\$SCHEMA" "\$MODE" "\$CUSTOM_NAMES" "${entityDir}" "${entityTag}" <<'PYEOF'
import os, sys
schema, mode, custom, entity_dir, tag = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4], sys.argv[5]
custom_set = set(n for n in custom.split() if n)
blocks, current = [], []
tag_prefix = f'[{tag}]'
for line in schema.split('\\n'):
    if line.startswith(tag_prefix):
        if current:
            blocks.append(current)
        current = [line]
    elif current:
        current.append(line)
if current:
    blocks.append(current)

def name_of(block):
    header = block[0]
    after = header.split(']', 1)[1].strip()
    return after.split('|', 1)[0].strip()

kept = []
for b in blocks:
    n = name_of(b)
    if mode == 'partial-missing':
        if not os.path.exists(f'{entity_dir}/{n}.md'):
            kept.append(b)
    elif mode == 'partial-custom':
        if n in custom_set:
            kept.append(b)
print('\\n'.join('\\n'.join(b) for b in kept), end='')
PYEOF
)
  ENTITY_COUNT=\$(echo "\$SCHEMA" | grep -c "^\\[${entityTag}\\]" || true)
  echo "      필터링 후 대상 \${ENTITY_COUNT}개 (\${MODE})"
  if [ "\$ENTITY_COUNT" -eq 0 ]; then
    echo "      대상 ${entityLabel}이 없습니다. 종료."; exit 0
  fi
else
  ENTITY_COUNT=\$_EXTRACTED_COUNT
fi
echo ""

# ── 기존 .md 삭제 (재생성 대상만) ────────────────────────────────────────────
mkdir -p ${entityDir}
_REGEN_COUNT=0
while IFS= read -r _NAME; do
  [ -z "\$_NAME" ] && continue
  if [ -f "${entityDir}/\${_NAME}.md" ]; then
    rm -f "${entityDir}/\${_NAME}.md"
    _REGEN_COUNT=\$((_REGEN_COUNT + 1))
  fi
done < <(echo "\$SCHEMA" | grep "^\\[${entityTag}\\]" | sed 's/^\\[${entityTag}\\] //' | awk -F'|' '{gsub(/ /, "", \$1); print \$1}')
echo "      기존 .md 재생성 대상 \${_REGEN_COUNT}개 삭제"

# ── [2/3] 10개 배치로 분할 ───────────────────────────────────────────────────
BATCH_SIZE=10
BATCH_DIR=\$(mktemp -d /tmp/_schema_batches.XXXXXX)
python3 - "\$SCHEMA" "\$BATCH_DIR" "\$BATCH_SIZE" "${entityTag}" <<'PYEOF'
import os, sys
schema, out_dir, batch_size, tag = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4]
blocks, current = [], []
tag_prefix = f'[{tag}]'
for line in schema.split('\\n'):
    if line.startswith(tag_prefix):
        if current:
            blocks.append('\\n'.join(current))
        current = [line]
    elif current:
        current.append(line)
if current:
    blocks.append('\\n'.join(current))
for i in range(0, len(blocks), batch_size):
    batch = blocks[i:i+batch_size]
    idx = i // batch_size + 1
    with open(os.path.join(out_dir, f'batch_{idx:03d}.txt'), 'w') as f:
        f.write('\\n'.join(batch))
PYEOF
BATCH_COUNT=\$(ls "\$BATCH_DIR" | wc -l | tr -d ' ')
echo "[2/3] 배치 분할: 전체 \${BATCH_COUNT}개 (배치당 최대 \${BATCH_SIZE}개)"
echo ""
`;

  // ── 공통: 배치별 markdown 형식 안내 문자열 ─────────────────────────────────
  const perEntityMdFormat = `# <${entityLabel}명>

> **database**: \\\`\${DB_NAME}\\\` | **건수**: N건

## ${fieldLabel} 목록

| ${fieldLabel}명 | 타입 | 설명 |
|--------|------|------|
${idFieldExample}
| \\\`<${fieldLabel}명>\\\` | <타입> | 한글 설명 |

## ${relatedLabel}

- 관련 참조 관계 서술`;

  const finalMdFormats = `## index.md 형식
\\\`\\\`\\\`
# DB ${entityLabel} 인덱스
> **database**: \\\`\${DB_NAME}\\\` — N개 ${entityLabel} / M건
> 최종 업데이트: \${TODAY}

## ${entityLabel} 목록

### 카테고리명
| ${entityLabel}명 | 한글 설명 |
|---------|---------|
| \\\`${entityLabel}명\\\` | 설명 (N건) |
\\\`\\\`\\\`

## ${mappingFile} 형식
\\\`\\\`\\\`
# ${entityLabel} 자연어 매핑 정의서

> **database**: \\\`\${DB_NAME}\\\`

## 카테고리명
| ${entityLabel}명 | 자연어 키워드 | 주요 ${fieldLabel} | 설명 |
|---------|-------------|---------|------|
| \\\`${entityLabel}명\\\` | 키워드1, 키워드2 | \\\`col1\\\`, \\\`col2\\\` | 설명 (N건) |
\\\`\\\`\\\``;

  // ── provider별 배치 호출 블록 ───────────────────────────────────────────────
  let batchCall: string;
  if (provider === 'claude') {
    batchCall = `  _BATCH_FILES=\$(echo "\$_BATCH_NAMES" | sed '/^$/d; s|^|- ${entityDir}/|; s|$|.md|')
  cat > /tmp/_schema_batch_prompt.txt <<PROMPT_EOF
아래는 ${dbDisplayName} 데이터베이스 \\\`\${DB_NAME}\\\`의 ${entityLabel} 정보 일부입니다:

\\\`\\\`\\\`
\${_BATCH_SCHEMA}
\\\`\\\`\\\`

위 ${entityLabel}들 각각에 대해 \\\`${entityDir}/<이름>.md\\\` 파일을 bash heredoc으로 현재 디렉토리에 작성하세요.
index.md 와 ${mappingFile} 는 생성하지 마세요 (이후 별도 단계에서 처리합니다).

## 작성할 파일 (경로 그대로 — 스키마 접두사 등 이름을 줄이거나 바꾸지 마세요)

\${_BATCH_FILES}

## ${entityDir}/<이름>.md 형식

\\\`\\\`\\\`
${perEntityMdFormat}
\\\`\\\`\\\`

## 작성 지침
- 각 ${fieldLabel}의 한글 설명은 이름과 타입을 참고해 자연스럽게 작성하세요
- 반드시 mkdir -p ${entityDir} 후 각 ${entityLabel}마다 heredoc으로 파일 생성
- 파일은 Bash 의 cat heredoc 으로만 작성하세요 (Write · Edit 도구는 사용할 수 없습니다)
PROMPT_EOF

  claude -p "\$(cat /tmp/_schema_batch_prompt.txt)" \\
    --allowedTools Bash \\
    --model "\$MODEL_VALUE" </dev/null > /tmp/_schema_claude.log 2>&1 &
  _CLAUDE_PID=\$!

  _SEEN=""
  while kill -0 "\$_CLAUDE_PID" 2>/dev/null; do
    sleep 0.3
    while IFS= read -r _NAME; do
      [ -z "\$_NAME" ] && continue
      [ -f "${entityDir}/\${_NAME}.md" ] || continue
      case "\$_SEEN" in *"|\$_NAME|"*) continue ;; esac
      _SEEN="\$_SEEN|\$_NAME|"
      _TOTAL_DONE=\$((_TOTAL_DONE + 1))
      printf "      [%d/%s] %s 완료\\n" "\$_TOTAL_DONE" "\$ENTITY_COUNT" "\$_NAME"
    done <<< "\$_BATCH_NAMES"
  done
  wait "\$_CLAUDE_PID" || { echo ""; echo "배치 \${_BATCH_IDX} 오류:"; cat /tmp/_schema_claude.log; exit 1; }

  # LLM 이 파일 이름에서 스키마 접두사를 빼고 쓴 경우 (SalesLT.Product → Product.md) 추출된 이름으로 되돌린다.
  # 같은 배치에 짧은 이름이 겹치는 ${entityLabel}이 있으면 어느 쪽인지 알 수 없으므로 건드리지 않는다.
  while IFS= read -r _NAME; do
    [ -z "\$_NAME" ] && continue
    case "\$_SEEN" in *"|\$_NAME|"*) continue ;; esac
    _SHORT="\${_NAME##*.}"
    if [ ! -f "${entityDir}/\${_NAME}.md" ] && [ "\$_SHORT" != "\$_NAME" ] && [ -f "${entityDir}/\${_SHORT}.md" ] \\
      && [ "\$(echo "\$_BATCH_NAMES" | awk -F. -v s="\$_SHORT" '\$NF == s' | wc -l | tr -d ' ')" = "1" ]; then
      awk -v n="\$_NAME" -v s="\$_SHORT" 'NR == 1 && \$0 == "# " s { print "# " n; next } { print }' \\
        "${entityDir}/\${_SHORT}.md" > "${entityDir}/\${_NAME}.md"
      rm -f "${entityDir}/\${_SHORT}.md"
    fi
    if [ -f "${entityDir}/\${_NAME}.md" ]; then
      _SEEN="\$_SEEN|\$_NAME|"
      _TOTAL_DONE=\$((_TOTAL_DONE + 1))
      printf "      [%d/%s] %s 완료\\n" "\$_TOTAL_DONE" "\$ENTITY_COUNT" "\$_NAME"
    else
      echo "      ⚠ ${entityDir}/\${_NAME}.md 가 생성되지 않았습니다"
    fi
  done <<< "\$_BATCH_NAMES"`;
  } else if (provider === 'gemini') {
    batchCall = `  cat > /tmp/_schema_batch_prompt.txt <<PROMPT_EOF
아래는 ${dbDisplayName} 데이터베이스 \\\`\${DB_NAME}\\\`의 ${entityLabel} 정보 일부입니다:

\\\`\\\`\\\`
\${_BATCH_SCHEMA}
\\\`\\\`\\\`

위 ${entityLabel}들에 대해 다음 JSON 만 반환하세요 (다른 텍스트 없이):
{
  "${entityKey}": {
    "<${entityLabel}명>": "<${entityLabel}명>.md 파일의 전체 markdown 내용",
    ...
  }
}

각 markdown 은 다음 형식:
${perEntityMdFormat}

index / mapping 등 다른 키는 넣지 마세요. ${entityKey} 만.
PROMPT_EOF

  "\$AGY_BIN" -p "\$(cat /tmp/_schema_batch_prompt.txt)" \\
    "\${AGY_GUARD[@]}" \\
    --output-format text \\
    --model "\$MODEL_VALUE" \\
    --print-timeout "\$GEMINI_PRINT_TIMEOUT_VALUE" > /tmp/_schema_gemini.out 2> /tmp/_schema_gemini.log || llm_failed

  python3 - "\$_TOTAL_DONE" "\$ENTITY_COUNT" "${entityDir}" "${entityKey}" "${entityLabel}" "\$_BATCH_NAMES" <<'PYEOF'
import json, re, sys, os
prev_done, entity_count, entity_dir, entity_key, entity_label = (
    int(sys.argv[1]), int(sys.argv[2]), sys.argv[3], sys.argv[4], sys.argv[5]
)
batch_names = sys.argv[6].split()
try:
    with open('/tmp/_schema_gemini.out') as f:
        text = f.read()
except FileNotFoundError:
    with open('/tmp/_schema_gemini.log') as f:
        text = f.read()
match = re.search(r'\\{[\\s\\S]*\\}', text)
if not match:
    print('오류: JSON 응답 파싱 실패', file=sys.stderr)
    print(text, file=sys.stderr)
    sys.exit(1)
result = json.loads(match.group())
entities = result.get(entity_key, {})
if not isinstance(entities, dict):
    print(f'오류: {entity_key} 응답 형식이 올바르지 않습니다.', file=sys.stderr)
    sys.exit(1)
os.makedirs(entity_dir, exist_ok=True)
new_done = prev_done
for name, content in entities.items():
    if not isinstance(name, str) or not isinstance(content, str):
        print(f'오류: {entity_label} 상세 정보 형식이 올바르지 않습니다.', file=sys.stderr)
        sys.exit(1)
    if name.endswith('.md') and name not in batch_names:  # 이름 대신 파일 이름을 키로 답할 때가 있다
        name = name[:-3]
    if not name or '/' in name or chr(92) in name or name in {'.', '..'}:
        print(f'오류: 허용되지 않는 {entity_label}명입니다: {name}', file=sys.stderr)
        sys.exit(1)
    with open(os.path.join(entity_dir, f'{name}.md'), 'w') as f:
        f.write(content)
    new_done += 1
    print(f'      [{new_done}/{entity_count}] {name} 완료', flush=True)
with open('/tmp/_batch_done_count', 'w') as f:
    f.write(str(new_done))
PYEOF
  _TOTAL_DONE=\$(cat /tmp/_batch_done_count)`;
  } else {
    batchCall = `  cat > /tmp/_schema_batch_prompt.txt <<PROMPT_EOF
아래는 ${dbDisplayName} 데이터베이스 \\\`\${DB_NAME}\\\`의 ${entityLabel} 정보 일부입니다:

\\\`\\\`\\\`
\${_BATCH_SCHEMA}
\\\`\\\`\\\`

위 ${entityLabel}들에 대해 다음 JSON 만 반환하세요 (다른 텍스트 없이):
{
  "${entityKey}": {
    "<${entityLabel}명>": "<${entityLabel}명>.md 파일의 전체 markdown 내용",
    ...
  }
}

각 markdown 은 다음 형식:
${perEntityMdFormat}

index / mapping 등 다른 키는 넣지 마세요. ${entityKey} 만.
PROMPT_EOF

  "\$CODEX_BIN" exec \\
    --skip-git-repo-check \\
    "\${CODEX_GUARD[@]}" \\
    --output-last-message /tmp/_schema_codex.out \\
    --model "\$MODEL_VALUE" \\
    "\$(cat /tmp/_schema_batch_prompt.txt)" > /tmp/_schema_codex.log 2>&1 || llm_failed

  python3 - "\$_TOTAL_DONE" "\$ENTITY_COUNT" "${entityDir}" "${entityKey}" "${entityLabel}" "\$_BATCH_NAMES" <<'PYEOF'
import json, re, sys, os
prev_done, entity_count, entity_dir, entity_key, entity_label = (
    int(sys.argv[1]), int(sys.argv[2]), sys.argv[3], sys.argv[4], sys.argv[5]
)
batch_names = sys.argv[6].split()
try:
    with open('/tmp/_schema_codex.out') as f:
        text = f.read()
except FileNotFoundError:
    with open('/tmp/_schema_codex.log') as f:
        text = f.read()
match = re.search(r'\\{[\\s\\S]*\\}', text)
if not match:
    print('오류: JSON 응답 파싱 실패', file=sys.stderr)
    print(text, file=sys.stderr)
    sys.exit(1)
result = json.loads(match.group())
entities = result.get(entity_key, {})
if not isinstance(entities, dict):
    print(f'오류: {entity_key} 응답 형식이 올바르지 않습니다.', file=sys.stderr)
    sys.exit(1)
os.makedirs(entity_dir, exist_ok=True)
new_done = prev_done
for name, content in entities.items():
    if not isinstance(name, str) or not isinstance(content, str):
        print(f'오류: {entity_label} 상세 정보 형식이 올바르지 않습니다.', file=sys.stderr)
        sys.exit(1)
    if name.endswith('.md') and name not in batch_names:  # 이름 대신 파일 이름을 키로 답할 때가 있다
        name = name[:-3]
    if not name or '/' in name or chr(92) in name or name in {'.', '..'}:
        print(f'오류: 허용되지 않는 {entity_label}명입니다: {name}', file=sys.stderr)
        sys.exit(1)
    with open(os.path.join(entity_dir, f'{name}.md'), 'w') as f:
        f.write(content)
    new_done += 1
    print(f'      [{new_done}/{entity_count}] {name} 완료', flush=True)
with open('/tmp/_batch_done_count', 'w') as f:
    f.write(str(new_done))
PYEOF
  _TOTAL_DONE=\$(cat /tmp/_batch_done_count)`;
  }

  const batchLoop = `
# ── [3/3] 배치별 LLM 호출 ────────────────────────────────────────────────────
echo "[3/3] LLM 호출 시작 (모델: \$MODEL_VALUE)"

_TOTAL_DONE=0
_BATCH_IDX=0
for _BATCH_FILE in "\$BATCH_DIR"/batch_*.txt; do
  _BATCH_IDX=\$((_BATCH_IDX + 1))
  _BATCH_SCHEMA=\$(cat "\$_BATCH_FILE")
  _BATCH_NAMES=\$(echo "\$_BATCH_SCHEMA" | grep "^\\[${entityTag}\\]" | sed 's/^\\[${entityTag}\\] //' | awk -F'|' '{gsub(/ /, "", \$1); print \$1}')
  _BATCH_N=\$(echo "\$_BATCH_NAMES" | grep -c . || true)
  echo "  ── 배치 \${_BATCH_IDX}/\${BATCH_COUNT} (\${_BATCH_N}개 ${entityLabel}) ──"

${batchCall}
done

echo ""

if [ "\$MODE" != "full" ]; then
  echo "  ✔ ${entityDir}/ 부분 갱신 완료 (\${_TOTAL_DONE}개)"
${cfg.isMongo ? `  # MongoDB: index.md / ${mappingFile} 를 collections/*.md 스캔으로 항상 재생성
  npx --no-install tsx scripts/generate-index.ts
` : `  echo "  ℹ  부분 업데이트 모드 — index.md · ${mappingFile} 는 건드리지 않았습니다."
`}  rm -rf "\$BATCH_DIR" /tmp/_schema_batch_prompt.txt /tmp/_batch_done_count /tmp/_schema_*.log /tmp/_schema_*.out 2>/dev/null || true
  exit 0
fi
`;

  // ── provider별 최종 aggregation 블록 ────────────────────────────────────────
  let finalCall: string;
  if (provider === 'claude') {
    finalCall = `cat > /tmp/_schema_final_prompt.txt <<FINAL_EOF
아래는 ${dbDisplayName} 데이터베이스 \\\`\${DB_NAME}\\\`의 전체 ${entityLabel} 정보입니다:

\\\`\\\`\\\`
\${SCHEMA}
\\\`\\\`\\\`

${entityDir}/ 디렉토리에는 이미 각 ${entityLabel}별 상세 .md 파일이 생성돼있습니다.
지금은 아래 2개 파일만 bash heredoc으로 현재 디렉토리에 작성하세요.

1. \\\`index.md\\\` — 전체 ${entityLabel} 인덱스
2. \\\`${mappingFile}\\\` — 자연어 키워드 매핑

${finalMdFormats}

## 작성 지침
- ${entityLabel}을 도메인별로 카테고리화하세요
- 한국어 키워드는 자연어 채팅 검색에 적합하게 작성하세요
- 건수 기준 내림차순으로 정렬하세요
- 파일은 Bash 의 cat heredoc 으로만 작성하세요 (Write · Edit 도구는 사용할 수 없습니다)
FINAL_EOF

# yarn 은 자식 프로세스의 stdin 을 pipe 로 열어 상속시켜 Claude CLI 가 대기 상태에 빠질 수 있음.
# < /dev/null 로 명시적 close. 또한 기존 placeholder 가 있으면 LLM 이 '이미 있으니 스킵' 으로 판단할 수 있어 사전 삭제.
rm -f "index.md" "${mappingFile}"

# claude 가 Bash 대신 Write 도구를 고르면 권한 요청 문구만 남기고 exit 0 으로 끝나 파일이 없을 수 있다 → 확인 후 1회 재시도
_final_ok() { [ -s "index.md" ] && [ -s "${mappingFile}" ]; }
for _TRY in 1 2; do
  claude -p "\$(cat /tmp/_schema_final_prompt.txt)" \\
    --allowedTools Bash \\
    --model "\$MODEL_VALUE" </dev/null > /tmp/_schema_claude.log 2>&1 || { echo "최종 단계 오류:"; cat /tmp/_schema_claude.log; exit 1; }
  _final_ok && break
  [ "\$_TRY" = 1 ] && echo "  ⚠ index.md · ${mappingFile} 가 생성되지 않아 1회 재시도합니다"
done
_final_ok || { echo "최종 단계 오류: index.md · ${mappingFile} 가 생성되지 않았습니다. Claude 응답:"; cat /tmp/_schema_claude.log; exit 1; }`;
  } else if (provider === 'gemini') {
    finalCall = `cat > /tmp/_schema_final_prompt.txt <<FINAL_EOF
아래는 ${dbDisplayName} 데이터베이스 \\\`\${DB_NAME}\\\`의 전체 ${entityLabel} 정보입니다:

\\\`\\\`\\\`
\${SCHEMA}
\\\`\\\`\\\`

아래 JSON 만 반환하세요 (다른 텍스트 없이):
{
  "index": "index.md 파일의 전체 markdown 내용",
  "mapping": "${mappingFile} 파일의 전체 markdown 내용"
}

${finalMdFormats}

## 작성 지침
- ${entityLabel}을 도메인별로 카테고리화하세요
- 한국어 키워드는 자연어 채팅 검색에 적합하게 작성하세요
- 건수 기준 내림차순으로 정렬하세요
FINAL_EOF

"\$AGY_BIN" -p "\$(cat /tmp/_schema_final_prompt.txt)" \\
  "\${AGY_GUARD[@]}" \\
  --output-format text \\
  --model "\$MODEL_VALUE" \\
  --print-timeout "\$GEMINI_PRINT_TIMEOUT_VALUE" > /tmp/_schema_gemini.out 2> /tmp/_schema_gemini.log || llm_failed

python3 - "${mappingFile}" <<'PYEOF'
import json, re, sys
mapping_file = sys.argv[1]
try:
    with open('/tmp/_schema_gemini.out') as f:
        text = f.read()
except FileNotFoundError:
    with open('/tmp/_schema_gemini.log') as f:
        text = f.read()
match = re.search(r'\\{[\\s\\S]*\\}', text)
if not match:
    print('오류: JSON 응답 파싱 실패', file=sys.stderr); print(text, file=sys.stderr); sys.exit(1)
result = json.loads(match.group())
with open('index.md', 'w') as f: f.write(result.get('index', ''))
with open(mapping_file, 'w') as f: f.write(result.get('mapping', ''))
PYEOF`;
  } else {
    finalCall = `cat > /tmp/_schema_final_prompt.txt <<FINAL_EOF
아래는 ${dbDisplayName} 데이터베이스 \\\`\${DB_NAME}\\\`의 전체 ${entityLabel} 정보입니다:

\\\`\\\`\\\`
\${SCHEMA}
\\\`\\\`\\\`

아래 JSON 만 반환하세요 (다른 텍스트 없이):
{
  "index": "index.md 파일의 전체 markdown 내용",
  "mapping": "${mappingFile} 파일의 전체 markdown 내용"
}

${finalMdFormats}

## 작성 지침
- ${entityLabel}을 도메인별로 카테고리화하세요
- 한국어 키워드는 자연어 채팅 검색에 적합하게 작성하세요
- 건수 기준 내림차순으로 정렬하세요
FINAL_EOF

"\$CODEX_BIN" exec \\
  --skip-git-repo-check \\
  "\${CODEX_GUARD[@]}" \\
  --output-last-message /tmp/_schema_codex.out \\
  --model "\$MODEL_VALUE" \\
  "\$(cat /tmp/_schema_final_prompt.txt)" > /tmp/_schema_codex.log 2>&1 || llm_failed

python3 - "${mappingFile}" <<'PYEOF'
import json, re, sys
mapping_file = sys.argv[1]
try:
    with open('/tmp/_schema_codex.out') as f:
        text = f.read()
except FileNotFoundError:
    with open('/tmp/_schema_codex.log') as f:
        text = f.read()
match = re.search(r'\\{[\\s\\S]*\\}', text)
if not match:
    print('오류: JSON 응답 파싱 실패', file=sys.stderr); print(text, file=sys.stderr); sys.exit(1)
result = json.loads(match.group())
with open('index.md', 'w') as f: f.write(result.get('index', ''))
with open(mapping_file, 'w') as f: f.write(result.get('mapping', ''))
PYEOF`;
  }

  // MongoDB: 최종 aggregation 을 LLM 없이 deterministic 스크립트로 대체.
  // collections/*.md 를 스캔해 index.md / collection-mapping.md 를 조립한다.
  // 부분 업데이트 모드에서도 같은 스크립트가 호출되므로 실제 DB 상태와 항상 일치한다.
  const finalCallEffective: string = cfg.isMongo
    ? `npx --no-install tsx scripts/generate-index.ts`
    : finalCall;

  const finalAggregation = `
# ── 최종 aggregation (전체 모드에서만) ───────────────────────────────────────
echo "  ── 최종 단계: index.md · ${mappingFile} 생성 ──"

${finalCallEffective}

echo ""
[ -f "index.md" ]       && echo "  ✔ index.md 생성 완료"
[ -f "${mappingFile}" ] && echo "  ✔ ${mappingFile} 생성 완료"
[ -d "${entityDir}" ]   && echo "  ✔ ${entityDir}/ 생성 완료 (\${_TOTAL_DONE}개)"

rm -rf "\$BATCH_DIR" /tmp/_schema_batch_prompt.txt /tmp/_schema_final_prompt.txt /tmp/_batch_done_count /tmp/_schema_*.log /tmp/_schema_*.out 2>/dev/null || true
`;

  return header + providerCliDetect + modelSelection + modeSelection + extractAndBatch + batchLoop + finalAggregation;
}

async function addSchemaToPackageScripts(targetDir: string): Promise<void> {
  const pkgPath = path.join(targetDir, 'package.json');
  const raw = await readFile(pkgPath, 'utf-8');
  const pkg = JSON.parse(raw) as { scripts?: Record<string, string> };
  pkg.scripts = { ...pkg.scripts, schema: 'bash scripts/generate-schema.sh' };
  await writeFile(pkgPath, JSON.stringify(pkg, null, 2) + '\n');
}

async function generateErdScript(
  targetDir: string,
  database: string,
  provider: string,
  opts: { keepExisting?: boolean } = {},
): Promise<void> {
  const erdSrc = seedFileForProvider(database, 'generate-erd', provider);
  if (!existsSync(erdSrc)) return;
  const scriptsDir = path.join(targetDir, 'scripts');
  await mkdir(scriptsDir, { recursive: true });
  await copySeedFile(erdSrc, path.join(scriptsDir, 'generate-erd.ts'), !!opts.keepExisting);
}

async function addErdToPackageScripts(targetDir: string): Promise<void> {
  const pkgPath = path.join(targetDir, 'package.json');
  const raw = await readFile(pkgPath, 'utf-8');
  const pkg = JSON.parse(raw) as { scripts?: Record<string, string> };
  pkg.scripts = { ...pkg.scripts, erd: 'npx --no-install tsx scripts/generate-erd.ts' };
  await writeFile(pkgPath, JSON.stringify(pkg, null, 2) + '\n');
}

function buildReadme(
  projectName: string,
  provider: string,
  database: string,
  dbMode: 'existing' | 'docker',
  withSeed: boolean,
  pm: PackageManager | null,
  isSupported: boolean,
): string {
  const dbPort: Record<string, string> = {
    mongodb: '27017', mysql: '3306', postgresql: '5432', oracle: '1521', mssql: '1433',
  };
  const providerLabel: Record<string, string> = { claude: 'Claude', gemini: 'Gemini', codex: 'Codex' };
  const dbLabel: Record<string, string> = {
    mongodb: 'MongoDB', mysql: 'MySQL', postgresql: 'PostgreSQL', oracle: 'Oracle', mssql: 'MSSQL',
  };
  const mappingFile = database === 'mongodb' ? 'collection-mapping.md' : 'table-mapping.md';
  const entityDir   = database === 'mongodb' ? 'collections/' : 'tables/';
  const entityType  = database === 'mongodb' ? '컬렉션' : '테이블';
  const port        = dbPort[database] ?? '?';
  const pLabel      = providerLabel[provider] ?? provider;
  const dLabel      = dbLabel[database] ?? database;

  if (!isSupported) {
    const pmCmd = pm ?? 'npm';
    return `# ${projectName}

> **${pLabel} + ${dLabel}** — 서버 템플릿 준비 중 (스키마 생성 사용 가능)

## 생성된 파일

\`\`\`
${projectName}/
├── docker/
│   └── docker-compose.yml
├── scripts/
│   ├── seed.sh
│   ├── extract-schema.ts
│   ├── generate-schema-prompt.md
│   └── generate-schema.sh
├── .env.example
└── package.json
\`\`\`

## 빠른 시작

\`\`\`bash
# 1. DB 기동
docker compose -f docker/docker-compose.yml up -d

# 2. 샘플 데이터 마이그레이션
${pmCmd} run seed

# 3. 환경변수 설정
cp .env.example .env
# .credentials 파일의 비밀번호를 .env의 DB_USER_PASSWORD에 입력

# 4. 스키마 인덱스 자동 생성
${pmCmd} run schema
# → index.md / ${mappingFile} / ${entityDir} 생성
\`\`\`

## 환경변수 (.env)

| 변수명 | 설명 | 기본값 |
|--------|------|--------|
| \`DB_HOST\` | DB 호스트 | \`127.0.0.1\` |
| \`DB_PORT\` | DB 포트 | \`${port}\` |
| \`DB_DATABASE\` | 데이터베이스명 | — |
| \`DB_USER_NAME\` | DB 계정 | — |
| \`DB_USER_PASSWORD\` | DB 비밀번호 | — |
| \`CLAUDE_MODEL\` | Claude 모델 | \`claude-haiku-4-5-20251001\` |
`;
  }

  // 환경변수 테이블
  const envRows: [string, string, string][] = [
    ['PORT',           '서버 포트',         '3111'],
    ['DB_HOST',        'DB 호스트',         'localhost'],
    ['DB_PORT',        'DB 포트',           port],
    ['DB_DATABASE',    '데이터베이스명',     '—'],
    ...(database === 'oracle' ? [['DB_SERVICE_NAME', 'Oracle 서비스명', '—'] as [string, string, string]] : []),
    ['DB_USER_NAME',   'DB 계정',           '—'],
    ['DB_USER_PASSWORD', 'DB 비밀번호',     '—'],
    ...(database === 'mysql' ? [
      ['DB_ALLOW_PUBLIC_KEY_RETRIEVAL', '다른 컴퓨터의 MySQL 8 에 TLS 없이 접속하려면 true. 비밀번호가 샐 수 있으니 믿을 수 있는 네트워크에서만', '(선택)'],
    ] as [string, string, string][] : []),
    ...(provider === 'claude' ? [
      ['CLAUDE_MODEL',     'Claude 모델',    'claude-haiku-4-5-20251001'],
      ['CLAUDE_MAX_TURNS', '최대 턴 수',     '10'],
    ] as [string, string, string][] : []),
    ...(provider === 'gemini' ? [
      ['GEMINI_MODEL', 'Gemini 모델', 'gemini-3.8-flash-medium'],
      ['GEMINI_PRINT_TIMEOUT', 'agy 응답 제한 시간', '5m'],
      ['AGY_CLI_PATH', 'agy CLI 경로 (PATH 로 못 찾을 때만)', '(선택)'],
    ] as [string, string, string][] : []),
    ...(provider === 'codex' ? [
      ['CODEX_MODEL', 'Codex 모델', 'gpt-5.6-luna'],
      ['CODEX_CLI_PATH', 'Codex CLI 경로 (PATH 로 못 찾을 때만)', '(선택)'],
    ] as [string, string, string][] : []),
  ];
  const envTable = envRows.map(([k, d, v]) => `| \`${k}\` | ${d} | \`${v}\` |`).join('\n');

  const runSteps = [
    'cp .env.example .env',
    '# .env에 DB 접속 정보 입력',
    ...(dbMode === 'docker' ? ['', 'docker compose -f docker/docker-compose.yml up -d'] : []),
    ...(withSeed ? ['', `${pm} run seed`] : []),
    '',
    `${pm} run schema   # index.md / ${mappingFile} 자동 생성`,
    `${pm} start        # → http://localhost:3111`,
  ].join('\n');

  const troubleshooting = provider === 'codex' ? `
## 문제 해결

- LLM 이 \`.env\` 를 읽지 못하게 Codex 의 사용자 설정을 쓰지 않습니다. \`~/.codex/config.toml\` 에 둔 프록시와 모델 제공자 설정은 이 앱에 적용되지 않습니다. 로그인은 그대로 쓰입니다.
` : '';

  return `# ${projectName}

> **${pLabel} + ${dLabel}** 자연어 데이터베이스 채팅 앱

## 빠른 시작

\`\`\`bash
${runSteps}
\`\`\`

## 환경변수 (.env)

| 변수명 | 설명 | 기본값 |
|--------|------|--------|
${envTable}

## 스키마 인덱스

\`${pm} run schema\` 로 DB ${entityType} 목록·건수·필드를 추출하고 LLM이 아래 파일을 자동 생성합니다.

\`\`\`
index.md                  # ${entityType} 인덱스 (목록 + 파일 트리)
${mappingFile.padEnd(25)} # 자연어 키워드 매핑
${entityDir.padEnd(25)}   # ${entityType}별 컬럼 상세 명세
\`\`\`

## API 엔드포인트

| 엔드포인트 | 설명 |
|-----------|------|
| \`POST /chat\` | LLM 스트리밍 응답 (SSE) |
| \`POST /chat/cancel\` | LLM 프로세스 중단 |
| \`POST /db-query\` | 단순 조회 |
| \`POST /db-aggregate\` | 집계·조인 쿼리 |
| \`POST /db-export\` | 엑셀 내보내기 |
| \`GET /meta\` | 인덱스 최종 업데이트 시각 |
| \`GET /meta/table-info\` | ${entityType} 목록 마크다운 (UI 모달용) |

## 프로젝트 구조

\`\`\`
${projectName}/
├── server.ts
├── public/
│   └── index.html
├── scripts/
│   ├── extract-schema.ts
│   ├── generate-schema-prompt.md
│   └── generate-schema.sh
├── ${entityDir}
├── index.md
├── ${mappingFile}
├── .env.example
└── package.json
\`\`\`
${troubleshooting}`;
}

async function generateReadme(
  targetDir: string,
  projectName: string,
  provider: string,
  database: string,
  dbMode: 'existing' | 'docker',
  withSeed: boolean,
  pm: PackageManager | null,
  isSupported: boolean,
): Promise<void> {
  const content = buildReadme(projectName, provider, database, dbMode, withSeed, pm, isSupported);
  await writeFile(path.join(targetDir, 'README.md'), content);
}

// 찾는 순서와 방법(--version 이 성공하는 첫 후보)은 서버의 resolveAgyCli() 와 같다.
// install.sh 는 set -euo pipefail 이라 .env 가 없을 때의 grep 실패를 || true 로 넘긴다.
function buildAgyCheckSh(): string {
  return `echo ""
echo "  [2/5] Antigravity CLI(agy) 확인..."
AGY_ENV_PATH=$(grep '^ *AGY_CLI_PATH=' .env 2>/dev/null | cut -d= -f2- | tr -d '\\r"' || true)
for AGY_BIN in "\$AGY_ENV_PATH" agy /opt/homebrew/bin/agy; do
  if AGY_VER=$("\$AGY_BIN" --version 2>/dev/null); then break; fi
  AGY_VER=""
done
if [ -z "\$AGY_VER" ]; then
  echo -e "\${YELLOW}[!] Antigravity CLI(agy)가 설치되어 있지 않습니다.\${NC}"
  echo "      brew install --cask antigravity-cli 로 설치하거나"
  echo "      https://antigravity.google/docs/cli/install 을 참고하세요."
  echo "      설치한 뒤 agy login 으로 구독 계정 로그인을 완료하세요."
else
  echo -e "\${GREEN}[✔] Antigravity CLI(agy) \${AGY_VER}\${NC}"
fi`;
}

function buildInstallSh(
  projectName: string,
  provider: string,
  database: string,
  dbMode: 'existing' | 'docker',
): string {
  const dbPort: Record<string, string> = {
    mongodb: '27017', mysql: '3306', postgresql: '5432', oracle: '1521', mssql: '1433',
  };
  const providerLabel: Record<string, string> = { claude: 'Claude (Anthropic)', gemini: 'Gemini (Google)', codex: 'Codex (OpenAI)' };
  const dbLabel: Record<string, string> = {
    mongodb: 'MongoDB', mysql: 'MySQL', postgresql: 'PostgreSQL', oracle: 'Oracle Database', mssql: 'Microsoft SQL Server',
  };
  const dbEnvKey = database === 'oracle' ? 'DB_SERVICE_NAME' : 'DB_DATABASE';
  const docsUrl  = DB_DOCS_URL[database] ?? '';
  const tips     = (DB_QUERY_TIPS[database] ?? []).map(t => `#   - ${t}`).join('\n');
  const port     = dbPort[database] ?? '?';

  // LLM provider 확인 블록
  const providerCheck = provider === 'claude'
    ? `echo ""
echo "  [2/5] Claude CLI 확인..."
if ! command -v claude &>/dev/null; then
  echo -e "\${YELLOW}[!] Claude CLI가 설치되어 있지 않습니다.\${NC}"
  echo "      npm install -g @anthropic-ai/claude-code 로 설치하거나"
  echo "      https://docs.anthropic.com/claude-code 를 참고하세요."
else
  CLAUDE_VER=$(claude --version 2>/dev/null | head -1 || echo "확인 불가")
  echo -e "\${GREEN}[✔] Claude CLI \${CLAUDE_VER}\${NC}"
fi`
    : provider === 'gemini'
    ? buildAgyCheckSh()
    : `echo ""
echo "  [2/5] Codex CLI 확인..."
if ! command -v codex &>/dev/null; then
  echo -e "\${YELLOW}[!] Codex CLI가 설치되어 있지 않습니다.\${NC}"
  echo "      npm install -g @openai/codex 로 설치하거나"
  echo "      codex login 으로 구독 계정 로그인을 완료하세요."
else
  CODEX_VER=$(codex --version 2>/dev/null | head -1 || echo "확인 불가")
  echo -e "\${GREEN}[✔] Codex CLI \${CODEX_VER}\${NC}"
fi`;

  // .env에 추가할 provider 환경변수 안내
  const providerEnvHint = provider === 'codex' ? '  CODEX_MODEL=gpt-5.6-luna' : '';

  // DB 환경변수 안내
  const dbEnvHint = database === 'oracle'
    ? `  DB_SERVICE_NAME=<Oracle 서비스명>`
    : `  DB_DATABASE=<데이터베이스명>`;

  // Docker 블록
  const dockerBlock = dbMode === 'docker'
    ? `echo ""
echo "  [4/5] Docker 컨테이너 확인..."
if ! command -v docker &>/dev/null; then
  echo -e "\${YELLOW}[!] Docker가 설치되어 있지 않습니다.\${NC}"
  echo "      https://docs.docker.com/get-docker/ 에서 설치하세요."
else
  if docker compose -f docker/docker-compose.yml ps --quiet 2>/dev/null | grep -q .; then
    echo -e "\${GREEN}[✔] Docker 컨테이너 실행 중\${NC}"
  else
    echo "      Docker 컨테이너를 시작합니다..."
    docker compose -f docker/docker-compose.yml up -d
    echo -e "\${GREEN}[✔] Docker 컨테이너 시작 완료\${NC}"
  fi
fi`
    : `echo ""
echo "  [4/5] DB 접속 정보를 .env 파일에서 확인하세요 (HOST: \${DB_HOST:-?} PORT: ${port})"`;

  return `#!/usr/bin/env bash
# ================================================================
#  ${projectName} — Install & Start Script (macOS / Linux)
#  LLM Provider : ${providerLabel[provider] ?? provider}
#  Database     : ${dbLabel[database] ?? database}  (port: ${port})
#  DB Docs      : ${docsUrl}
# ================================================================
#
# [DB 조회 최적화 팁] — 자세한 내용: ${docsUrl}
${tips}
#
# ================================================================

set -euo pipefail
GREEN='\\033[0;32m'; YELLOW='\\033[1;33m'; RED='\\033[0;31m'; BOLD='\\033[1m'; NC='\\033[0m'

echo ""
echo -e "\${BOLD}================================================================\${NC}"
echo -e "\${BOLD}  ${projectName} 설치 스크립트\${NC}"
echo -e "  LLM Provider : ${providerLabel[provider] ?? provider}"
echo -e "  Database     : ${dbLabel[database] ?? database}  (port: ${port})"
echo -e "  DB Docs      : ${docsUrl}"
echo -e "\${BOLD}================================================================\${NC}"
echo ""

# ── 1/5. Node.js 확인 ──────────────────────────────────────────
echo "  [1/5] Node.js 확인..."
if ! command -v node &>/dev/null; then
  echo -e "\${RED}[오류] Node.js가 설치되어 있지 않습니다.\${NC}"
  echo "      https://nodejs.org 에서 Node.js 18 이상을 설치하세요."
  exit 1
fi
NODE_MAJOR=$(node -e "console.log(parseInt(process.versions.node))")
if [ "\$NODE_MAJOR" -lt 18 ]; then
  echo -e "\${YELLOW}[!] Node.js 18 이상을 권장합니다. 현재: $(node --version)\${NC}"
else
  echo -e "\${GREEN}[✔] Node.js $(node --version)\${NC}"
fi

# ── 2/5. LLM Provider 확인 ─────────────────────────────────────
${providerCheck}

# ── 3/5. 의존성 설치 ───────────────────────────────────────────
echo ""
echo "  [3/5] 의존성 설치 중 (npm install)..."
npm install
echo -e "\${GREEN}[✔] 의존성 설치 완료\${NC}"

# ── 4/5. Docker / DB 확인 ──────────────────────────────────────
${dockerBlock}

# ── 5/5. 환경변수 설정 ─────────────────────────────────────────
echo ""
echo "  [5/5] 환경변수 설정..."
if [ ! -f .env ]; then
  cp .env.example .env
  echo -e "\${YELLOW}[!] .env 파일이 생성됐습니다. 아래 항목을 입력하세요:\${NC}"
  echo ""
  echo "      DB_HOST=127.0.0.1"
  echo "      DB_PORT=${port}"
  echo "      ${dbEnvHint}"
  echo "      DB_USER_NAME=<DB 계정>"
  echo "      DB_USER_PASSWORD=<DB 비밀번호>"
${providerEnvHint ? `  echo "      ${providerEnvHint}"` : ''}
  echo ""
  echo -e "  .env 파일 편집 후 Enter를 누르면 서버가 시작됩니다."
  read -r
else
  echo -e "\${GREEN}[✔] .env 파일 확인\${NC}"
fi

# ── 서버 시작 ──────────────────────────────────────────────────
echo ""
echo -e "\${BOLD}================================================================\${NC}"
if [ -f "server.ts" ]; then
  echo -e "\${GREEN}  서버 시작: http://localhost:\${PORT:-3111}\${NC}"
  echo -e "\${BOLD}================================================================\${NC}"
  echo ""
  npm start
else
  echo -e "\${YELLOW}  server.ts가 없습니다 — 환경 설정 완료 (서버 템플릿 준비 중)\${NC}"
  echo -e "\${BOLD}================================================================\${NC}"
fi
`;
}

// rem 은 cmd 가 이어진 한글 줄을 잘못 읽지 않게 한다 (docs/windows-platform-spec.md 12절).
// %%AGY_BIN%% 은 for 가 띄우는 cmd 가 펼친다. 여기서 펼치면 값에 남은 따옴표가 괄호 블록의 문법을 깬다.
function buildAgyCheckBat(): string {
  return `echo   [2/5] Antigravity CLI ^(agy^) 확인...
set "AGY_BIN="
for /f "tokens=1,* delims==" %%a in ('findstr /r /c:"^ *AGY_CLI_PATH=" .env 2^>nul') do (
  call "%%~b" --version >nul 2>&1 && set "AGY_BIN=%%~b"
)
if not defined AGY_BIN call agy --version >nul 2>&1 && set "AGY_BIN=agy"
if not defined AGY_BIN (
  echo [!] Antigravity CLI ^(agy^) 가 설치되어 있지 않습니다.
  rem
  echo     https://antigravity.google/docs/cli/install 을 참고해 설치한 뒤
  rem
  echo     agy login 으로 구독 계정 로그인을 완료하세요.
) else (
  for /f "tokens=*" %%v in ('call "%%AGY_BIN%%" --version 2^>nul') do echo [v] Antigravity CLI ^(agy^) %%v
)`;
}

function buildInstallBat(
  projectName: string,
  provider: string,
  database: string,
  dbMode: 'existing' | 'docker',
): string {
  const dbPort: Record<string, string> = {
    mongodb: '27017', mysql: '3306', postgresql: '5432', oracle: '1521', mssql: '1433',
  };
  const providerLabel: Record<string, string> = { claude: 'Claude (Anthropic)', gemini: 'Gemini (Google)', codex: 'Codex (OpenAI)' };
  const dbLabel: Record<string, string> = {
    mongodb: 'MongoDB', mysql: 'MySQL', postgresql: 'PostgreSQL', oracle: 'Oracle Database', mssql: 'Microsoft SQL Server',
  };
  const dbEnvKey = database === 'oracle' ? 'DB_SERVICE_NAME' : 'DB_DATABASE';
  const docsUrl  = DB_DOCS_URL[database] ?? '';
  const tips     = (DB_QUERY_TIPS[database] ?? []).map(t => `::   - ${t}`).join('\r\n');
  const port     = dbPort[database] ?? '?';

  const providerCheck = provider === 'claude'
    ? `echo   [2/5] Claude CLI 확인...
where claude >nul 2>&1
if %ERRORLEVEL% neq 0 (
  echo [!] Claude CLI 가 설치되어 있지 않습니다.
  echo     npm install -g @anthropic-ai/claude-code 로 설치하거나
  echo     https://docs.anthropic.com/claude-code 를 참고하세요.
) else (
  for /f "tokens=*" %%v in ('claude --version 2^>nul') do echo [v] Claude CLI %%v
)`
    : provider === 'gemini'
    ? buildAgyCheckBat()
    : `echo   [2/5] Codex CLI 확인...
where codex >nul 2>&1
if %ERRORLEVEL% neq 0 (
  echo [!] Codex CLI 가 설치되어 있지 않습니다.
  echo     npm install -g @openai/codex 로 설치하거나
  echo     codex login 으로 구독 계정 로그인을 완료하세요.
) else (
  for /f "tokens=*" %%v in ('codex --version 2^>nul') do echo [v] Codex CLI %%v
)`;

  const providerEnvHint = provider === 'codex' ? `  echo   CODEX_MODEL=gpt-5.6-luna` : '';

  const dbEnvHint = database === 'oracle'
    ? `  echo   DB_SERVICE_NAME=^<Oracle 서비스명^>`
    : `  echo   DB_DATABASE=^<데이터베이스명^>`;

  const dockerBlock = dbMode === 'docker'
    ? `echo   [4/5] Docker 컨테이너 확인...
where docker >nul 2>&1
if %ERRORLEVEL% neq 0 (
  echo [!] Docker 가 설치되어 있지 않습니다.
  echo     https://docs.docker.com/get-docker/ 에서 설치하세요.
) else (
  docker compose -f docker\\docker-compose.yml ps -q 2>nul | findstr /r "." >nul 2>&1
  if %ERRORLEVEL% neq 0 (
    echo     Docker 컨테이너를 시작합니다...
    docker compose -f docker\\docker-compose.yml up -d
    echo [v] Docker 컨테이너 시작 완료
  ) else (
    echo [v] Docker 컨테이너 실행 중
  )
)`
    : `echo   [4/5] DB 접속 정보를 .env 파일에서 확인하세요 (PORT: ${port})`;

  return `@echo off
chcp 65001 >nul 2>&1
:: ================================================================
::  ${projectName} — Install ^& Start Script (Windows)
::  LLM Provider : ${providerLabel[provider] ?? provider}
::  Database     : ${dbLabel[database] ?? database}  (port: ${port})
::  DB Docs      : ${docsUrl}
:: ================================================================
::
:: [DB 조회 최적화 팁] — 자세한 내용: ${docsUrl}
${tips}
::
:: ================================================================

echo.
echo ================================================================
echo   ${projectName} 설치 스크립트  ^(Windows^)
echo   LLM Provider : ${providerLabel[provider] ?? provider}
echo   Database     : ${dbLabel[database] ?? database}  ^(port: ${port}^)
echo   DB Docs      : ${docsUrl}
echo ================================================================
echo.

:: ── 1/5. Node.js 확인 ──────────────────────────────────────────
echo   [1/5] Node.js 확인...
where node >nul 2>&1
if %ERRORLEVEL% neq 0 (
  echo [오류] Node.js 가 설치되어 있지 않습니다.
  echo   https://nodejs.org 에서 Node.js 18 이상을 설치하세요.
  pause
  exit /b 1
)
for /f "tokens=*" %%v in ('node --version') do echo [v] Node.js %%v

:: ── 2/5. LLM Provider 확인 ─────────────────────────────────────
echo.
${providerCheck}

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
${dockerBlock}

:: ── 5/5. 환경변수 설정 ─────────────────────────────────────────
echo.
echo   [5/5] 환경변수 설정...
if not exist .env (
  copy .env.example .env >nul
  echo [!] .env 파일이 생성됐습니다. 아래 항목을 입력하세요:
  echo.
  echo   DB_HOST=127.0.0.1
  echo   DB_PORT=${port}
${dbEnvHint}
  echo   DB_USER_NAME=^<DB 계정^>
  echo   DB_USER_PASSWORD=^<DB 비밀번호^>
${providerEnvHint}
  echo.
  echo .env 파일 편집 후 아무 키나 누르면 서버가 시작됩니다.
  pause
) else (
  echo [v] .env 파일 확인
)

:: ── 서버 시작 ──────────────────────────────────────────────────
echo.
echo ================================================================
if exist server.ts (
  echo   서버 시작: http://localhost:3111
  echo ================================================================
  echo.
  call npm start
) else (
  echo   server.ts 없음 — 환경 설정 완료 ^(서버 템플릿 준비 중^)
  echo ================================================================
)
pause
`;
}

async function generateInstallScripts(
  targetDir: string,
  projectName: string,
  provider: string,
  database: string,
  dbMode: 'existing' | 'docker',
): Promise<void> {
  const sh  = buildInstallSh(projectName, provider, database, dbMode);
  const bat = buildInstallBat(projectName, provider, database, dbMode);
  await writeFile(path.join(targetDir, 'install.sh'),  sh,  { mode: 0o755 });
  await writeFile(path.join(targetDir, 'install.bat'), toCrlf(bat));
}

function buildStartSh(projectName: string): string {
  return `#!/usr/bin/env bash
# ${projectName} — 서버 시작
cd "$(dirname "$0")"

if [ ! -d node_modules ]; then
  echo "[!] node_modules 가 없습니다. install.sh 를 먼저 실행하세요."
  exit 1
fi
if [ ! -f .env ]; then
  echo "[!] .env 파일이 없습니다. install.sh 를 먼저 실행하세요."
  exit 1
fi

npm start
`;
}

function buildStartBat(projectName: string): string {
  return `@echo off
chcp 65001 >nul 2>&1
cd /d "%~dp0"
:: ${projectName} — 서버 시작

if not exist node_modules (
  echo [!] node_modules 가 없습니다. install.bat 를 먼저 실행하세요.
  pause
  exit /b 1
)
if not exist .env (
  echo [!] .env 파일이 없습니다. install.bat 를 먼저 실행하세요.
  pause
  exit /b 1
)

call npm start
pause
`;
}

async function generateStartScripts(targetDir: string, projectName: string): Promise<void> {
  await writeFile(path.join(targetDir, 'start.sh'),  buildStartSh(projectName),  { mode: 0o755 });
  await writeFile(path.join(targetDir, 'start.bat'), toCrlf(buildStartBat(projectName)));
}

function buildDockerSeedPrompt(withSeed: boolean, pm: PackageManager = 'npm'): string {
  const seedLine = withSeed ? '\n  bash scripts/seed.sh   # 샘플 데이터 마이그레이션' : '';
  return `현재 디렉토리에서 아래 단계를 순서대로 Bash 명령으로 실행하세요.

단계:
  docker compose -f docker/docker-compose.yml up -d${seedLine}
  cp .env.example .env
  ${pm} run schema
  ${pm} run erd   # 실패해도 무시하고 계속 진행

세부 지침:
1. docker compose up 실행 후 DB 포트가 열릴 때까지 최대 30초 대기하세요.
2. seed 완료 후 생성된 .credentials 파일에서 DB 접속 정보를 읽어 .env의 해당 항목에 채워주세요.
3. .env 설정 완료 후 \`${pm} run schema\` 를 실행하면 index.md / table-mapping.md(collection-mapping.md) / tables/(collections/) 가 생성됩니다.
4. \`${pm} run erd\` 는 erd.mmd 를 생성합니다. 실패 시 warning 만 출력하고 다음 단계 계속 진행하세요.
5. 오류가 발생하면 원인을 파악해 해결한 후 계속 진행하세요.`;
}

function buildAutoSetupPrompt(
  steps: string[],
  pm: PackageManager,
  dbMode: 'existing' | 'docker',
  database: string,
): string {
  const mappingFile = database === 'mongodb' ? 'collection-mapping.md' : 'table-mapping.md';
  const stepsBlock  = steps.map(s => `  ${s}`).join('\n');
  const envHint     = dbMode === 'docker'
    ? 'docker/docker-compose.yml 파일에서 DB 접속 정보(호스트, 포트, 유저, 비밀번호, DB명)를 읽어 .env에 채워주세요.'
    : '.env 파일을 직접 편집해 실제 DB 접속 정보를 채워주세요.';

  return `현재 디렉토리에서 아래 단계를 순서대로 Bash 명령으로 실행하세요.

단계:
${stepsBlock}

세부 지침:
1. \`cp .env.example .env\` 실행 후 → ${envHint}
2. Docker 컨테이너가 완전히 기동될 때까지 최대 30초 대기 후 seed를 실행하세요.
3. \`${pm} run schema\` 는 DB가 준비된 상태에서 실행하세요. ${mappingFile} 과 index.md 가 생성됩니다.
4. 오류가 발생하면 원인을 파악해 해결한 후 계속 진행하세요.
5. 마지막으로 \`${pm} start\` 가 정상 기동되면 작업이 완료됩니다.`;
}

async function runAutoSetup(
  targetDir: string,
  provider: string,
  pm: PackageManager,
  dbMode: 'existing' | 'docker',
  database: string,
  withSeed: boolean,
): Promise<void> {
  const spinner = p.spinner();

  type Step = { label: string; fn: () => void; stream?: boolean; nonFatal?: boolean };
  const steps: Step[] = [];

  if (dbMode === 'docker') {
    steps.push({
      label: 'Docker 컨테이너 기동',
      fn: () => {
        const result = run('docker', ['compose', '-f', 'docker/docker-compose.yml', 'up', '-d'],
          { cwd: targetDir, stdio: 'inherit' });
        if (result.status !== 0) {
          throw new Error('Docker 컨테이너 기동 실패');
        }
      },
      stream: true,
    });
  }

  if (provider === 'claude' || provider === 'codex') {
    steps.push({
      label: `${provider === 'claude' ? 'Claude' : 'Codex'} CLI 확인`,
      fn: () => {
        if (IS_WINDOWS) return checkWindowsCli(targetDir, provider);
        const command = provider === 'claude'
          ? 'claude'
          : process.env.CODEX_CLI_PATH
            ?? (existsSync('/Applications/ChatGPT.app/Contents/Resources/codex')
              ? '/Applications/ChatGPT.app/Contents/Resources/codex'
              : 'codex');
        const result = run(command, ['--version'], { cwd: targetDir, stdio: ['ignore', 'inherit', 'inherit'] });
        if (result.status !== 0) {
          throw new Error(`${provider === 'claude' ? 'Claude' : 'Codex'} CLI를 찾을 수 없습니다.`);
        }
      },
      stream: true,
    });
  }

  steps.push({
    label: '.env 파일 생성',
    fn: () => {
      const envPath = path.join(targetDir, '.env');
      if (!existsSync(envPath)) {
        // 셸 명령(cp) 대신 Node API 사용 — Windows cmd.exe 에는 cp 가 없어 실패했음
        copyFileSync(path.join(targetDir, '.env.example'), envPath);
      }
      // docker-compose.yml에서 실제 DB 접속 정보를 읽어 .env에 반영
      if (dbMode === 'docker') {
        const composePath = path.join(targetDir, 'docker', 'docker-compose.yml');
        if (existsSync(composePath)) {
          const compose = readFileSync(composePath, 'utf-8');
          let env = readFileSync(envPath, 'utf-8');

          const patterns: Array<[RegExp, RegExp, string]> = [
            // [compose 패턴, .env 패턴, .env 키]
            [/MONGO_INITDB_ROOT_USERNAME:\s*(\S+)/, /^DB_USER_NAME=.*/m, 'DB_USER_NAME'],
            [/MONGO_INITDB_ROOT_PASSWORD:\s*(\S+)/, /^DB_USER_PASSWORD=.*/m, 'DB_USER_PASSWORD'],
            [/MONGO_INITDB_DATABASE:\s*(\S+)/, /^DB_DATABASE=.*/m, 'DB_DATABASE'],
            [/MYSQL_ROOT_PASSWORD:\s*(\S+)|MYSQL_PASSWORD:\s*(\S+)/, /^DB_USER_PASSWORD=.*/m, 'DB_USER_PASSWORD'],
            [/MYSQL_USER:\s*(\S+)/, /^DB_USER_NAME=.*/m, 'DB_USER_NAME'],
            [/MYSQL_DATABASE:\s*(\S+)/, /^DB_DATABASE=.*/m, 'DB_DATABASE'],
            [/POSTGRES_PASSWORD:\s*(\S+)/, /^DB_USER_PASSWORD=.*/m, 'DB_USER_PASSWORD'],
            [/POSTGRES_USER:\s*(\S+)/, /^DB_USER_NAME=.*/m, 'DB_USER_NAME'],
            [/POSTGRES_DB:\s*(\S+)/, /^DB_DATABASE=.*/m, 'DB_DATABASE'],
            [/MSSQL_SA_PASSWORD:\s*["']?([^"'\s]+)["']?/, /^DB_USER_PASSWORD=.*/m, 'DB_USER_PASSWORD'],
          ];

          for (const [composeRe, envRe, key] of patterns) {
            const m = compose.match(composeRe);
            const val = m?.[1] ?? m?.[2];
            if (val && envRe.test(env)) {
              env = env.replace(envRe, `${key}=${val}`);
            }
          }
          // MSSQL SA 계정은 username이 항상 'SA'로 고정
          if (/MSSQL_SA_PASSWORD/.test(compose) && /^DB_USER_NAME=.*/m.test(env)) {
            env = env.replace(/^DB_USER_NAME=.*/m, 'DB_USER_NAME=SA');
          }
          writeFileSync(envPath, env);
        }
      }
      // .env 는 소유자만 읽기/쓰기 가능하도록 제한 (Unix)
      // Why: 같은 PC 의 다른 계정이 읽지 못하게 한다. 같은 계정으로 도는 LLM CLI 는 막지 못한다
      if (process.platform !== 'win32') {
        try { chmodSync(envPath, 0o600); } catch { /* 권한 부여 실패해도 스캐폴딩은 계속 */ }
      }
    },
  });

  // Existing DB 모드에서는 seed·schema를 자동 실행하지 않는다. .env가 방금 .env.example에서
  // 복사된 플레이스홀더 상태라 DB 접속이 반드시 실패하기 때문. 사용자가 .env에 실제 접속 정보를
  // 입력한 뒤 프로젝트에 포함된 scripts/generate-schema.sh를 직접 실행하도록 안내한다.
  if (dbMode === 'docker') {
    if (withSeed) {
      steps.push({
        label: '샘플 데이터 마이그레이션 (seed)',
        fn: () => {
          const result = run(pm, ['run', 'seed'], { cwd: targetDir, stdio: 'inherit' });
          if (result.status !== 0) {
            throw new Error('샘플 데이터 마이그레이션 실패');
          }
        },
        stream: true,
      });
    }

    steps.push({
      label: 'DB 스키마 인덱스 생성 (schema)',
      fn: () => {
        const result = run(pm, ['run', 'schema'], { cwd: targetDir, stdio: 'inherit' });
        if (result.status !== 0) {
          throw new Error('DB 스키마 인덱스 생성 실패');
        }
      },
      stream: true,
    });

    // ERD 는 실패해도 앱 동작에 지장 없으므로 warning 후 계속 진행
    steps.push({
      label: 'ERD 다이어그램 생성 (erd)',
      fn: () => {
        const result = run(pm, ['run', 'erd'], { cwd: targetDir, stdio: 'inherit' });
        if (result.status !== 0) {
          throw new Error('ERD 생성 실패 (스키마 문서/카탈로그 조회 문제 가능성)');
        }
      },
      stream: true,
      nonFatal: true,
    });
  }

  const total = steps.length;

  for (let i = 0; i < steps.length; i++) {
    const { label, fn, stream, nonFatal } = steps[i];
    const prefix = `[${i + 1}/${total}]`;

    if (stream) {
      console.log(pc.dim(`\n  ${prefix} ${label}...`));
      try {
        fn();
      } catch (err) {
        if (nonFatal) {
          console.log(pc.yellow(`  ${prefix} ${label} 실패 (건너뜀): ${(err as Error).message}`));
          continue;
        }
        console.log(pc.red(`  ${prefix} ${label} 실패`));
        console.log(pc.yellow(`  ${(err as Error).message}`));
        console.log('');
        console.log(pc.yellow('  자동 설정을 중단합니다. 위 오류를 해결한 뒤 Next steps를 다시 실행하세요.'));
        return;
      }
    } else {
      spinner.start(`${prefix} ${label}...`);
      try {
        fn();
        spinner.stop(`  ${prefix} ${label} 완료`);
      } catch (err) {
        if (nonFatal) {
          spinner.stop(pc.yellow(`  ${prefix} ${label} 실패 (건너뜀): ${(err as Error).message}`));
          continue;
        }
        spinner.stop(pc.red(`  ${prefix} ${label} 실패`));
        console.log(pc.yellow(`  ${(err as Error).message}`));
        console.log('');
        console.log(pc.yellow('  자동 설정을 중단합니다. 위 오류를 해결한 뒤 Next steps를 다시 실행하세요.'));
        return;
      }
    }
  }

  if (dbMode === 'existing') {
    console.log('');
    console.log(pc.yellow('  .env 파일에 DB 접속 정보를 입력한 뒤:'));
    console.log(`    ${pc.cyan(`${pm} run schema   # 스키마 인덱스 생성`)}`);
    console.log(`    ${pc.cyan(`${pm} run erd      # ERD 다이어그램 생성 (선택)`)}`);
    console.log(`    ${pc.cyan(`${pm} start`)}`);
  } else {
    console.log('');
    console.log(pc.green('  설정이 완료됐습니다!'));
    console.log(`  서버 시작: ${pc.cyan(`${pm} start`)}`);
  }
  console.log('');
}

// ── 메인 ─────────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  console.log('');
  p.intro(pc.bgCyan(pc.black(' create-database-chat ')));

  // 1. 프로젝트 이름
  let projectName = process.argv[2]?.trim() ?? '';
  if (!projectName) {
    const result = await p.text({
      message: 'Project name:',
      placeholder: 'my-database-chat',
      validate(v) {
        if (!v.trim()) return 'Project name is required.';
        if (!/^[a-z0-9][a-z0-9\-_]*$/.test(v)) return 'Use lowercase letters, numbers, hyphens, or underscores.';
        if (existsSync(path.resolve(v))) return `"${v}" already exists.`;
      },
    });
    if (isCancelled(result)) cancel();
    projectName = result;
  }

  // 2. LLM 제공자
  const providerResult = await p.select({
    message: 'LLM provider:',
    options: LLM_PROVIDERS.map(({ value, label, hint }) => ({ value, label, hint })),
  });
  if (isCancelled(providerResult)) cancel();
  const provider = providerResult as string;

  // 3. 데이터베이스
  const dbResult = await p.select({
    message: 'Database:',
    options: DATABASES.map(({ value, label, hint }) => ({ value, label, hint })),
  });
  if (isCancelled(dbResult)) cancel();
  const database = dbResult as string;

  // 4. DB 연동 방식
  const dbModeResult = await p.select({
    message: 'DB 연동 방식:',
    options: [
      { value: 'existing', label: '기존 DB 연동', hint: '.env에 접속 정보를 직접 입력' },
      { value: 'docker',   label: 'Docker로 새 DB 생성', hint: 'docker-compose.yml 자동 생성' },
    ],
  });
  if (isCancelled(dbModeResult)) cancel();
  const dbMode = dbModeResult as 'existing' | 'docker';

  // 5. 샘플 데이터 마이그레이션 (Docker 모드일 때만)
  let withSeed = false;
  if (dbMode === 'docker') {
    const seedResult = await p.confirm({
      message: '샘플 데이터를 마이그레이션하시겠어요?',
      initialValue: true,
    });
    if (isCancelled(seedResult)) cancel();
    withSeed = seedResult;
  }

  const combo = `${provider}-${database}`;

  // 아직 미지원 조합 — Docker 모드라면 docker-compose + seed 스크립트만 생성 후 안내
  if (!AVAILABLE_COMBOS.has(combo)) {
    const spinner = p.spinner();
    const targetDir = path.resolve(projectName);

    if (dbMode === 'docker') {
      spinner.start('프로젝트 파일 생성 중...');
      await generateDockerCompose(targetDir, database, projectName);
      if (withSeed) await generateSeedScript(targetDir, database, projectName);
      await generateMinimalPackageJson(targetDir, database, projectName);
      await generateEnvExample(targetDir, database);
      await generateSchemaScript(targetDir, database, provider);
      await generateErdScript(targetDir, database, provider);
      await generateReadme(targetDir, projectName, provider, database, dbMode, withSeed, 'npm', false);
      await generateInstallScripts(targetDir, projectName, provider, database, dbMode);
      await generateStartScripts(targetDir, projectName);
      spinner.stop('프로젝트 파일 생성 완료.');

      spinner.start('npm install 중...');
      try {
        execSync('npm install', { cwd: targetDir, stdio: 'ignore' });
        spinner.stop('의존성 설치 완료.');
      } catch {
        spinner.stop(pc.yellow('⚠  npm install 실패. 직접 실행하세요.'));
      }

      console.log(pc.yellow(`\n  ⚠  ${pc.bold(combo)} 템플릿은 아직 준비 중입니다.`));
      console.log(`  docker/docker-compose.yml${withSeed ? ' 및 scripts/seed.sh' : ''} 이 ${pc.cyan(projectName + '/')} 에 생성됐습니다.`);
      console.log(`  사용 가능한 조합: ${[...AVAILABLE_COMBOS].join(', ')}\n`);

      const dockerSteps: string[] = [
        'docker compose -f docker/docker-compose.yml up -d',
        ...(withSeed ? ['bash scripts/seed.sh   # 샘플 데이터 마이그레이션 (DB 기동 후 실행)'] : []),
      ];
      const cdCmd2 = path.resolve('.') !== targetDir ? `cd ${projectName}` : null;
      console.log(pc.dim('  Next steps:'));
      for (const step of [...(cdCmd2 ? [cdCmd2] : []), ...dockerSteps]) {
        console.log(`    ${pc.cyan(step)}`);
      }
      console.log('');

      const autoDockerResult = await p.confirm({
        message: `${provider.charAt(0).toUpperCase() + provider.slice(1)}가 Docker 기동${withSeed ? ' · 샘플 데이터 · ' : ' · '}스키마 인덱스 생성까지 자동으로 실행할까요?`,
        initialValue: true,
      });
      if (!isCancelled(autoDockerResult) && autoDockerResult) {
        console.log('');
        console.log(pc.dim(`  ${provider}이(가) Docker 기동부터 스키마 인덱스 생성까지 자동 실행합니다...`));
        console.log('');
        const prompt = buildDockerSeedPrompt(withSeed, 'npm');
        if (provider === 'claude') {
          const model = process.env.CLAUDE_MODEL ?? 'claude-haiku-4-5-20251001';
          const result = spawnSync(
            'claude',
            ['-p', prompt, '--allowedTools', 'Bash', '--model', model, '--max-turns', '20'],
            { cwd: targetDir, stdio: 'inherit' },
          );
          if (result.status !== 0) {
            console.log(pc.yellow('\n⚠  Auto-setup에 문제가 발생했습니다. 위 출력 내용을 확인하세요.'));
          }
        } else if (provider === 'codex') {
          const codexBin = process.env.CODEX_CLI_PATH
            ?? (existsSync('/Applications/ChatGPT.app/Contents/Resources/codex')
              ? '/Applications/ChatGPT.app/Contents/Resources/codex'
              : 'codex');
          const model = process.env.CODEX_MODEL?.trim() || 'gpt-5.6-luna';
          const result = spawnSync(
            codexBin,
            [
              'exec',
              '--skip-git-repo-check',
              '--sandbox', 'danger-full-access',
              '--model', model,
              prompt,
            ],
            { cwd: targetDir, stdio: 'inherit' },
          );
          if (result.status !== 0) {
            console.log(pc.yellow('\n⚠  Auto-setup에 문제가 발생했습니다. 위 출력 내용을 확인하세요.'));
          }
        } else {
          console.log(pc.yellow(`\n⚠  ${provider} auto-setup은 아직 지원되지 않습니다. Next steps를 직접 실행해주세요.`));
        }
      }
      p.outro(pc.green('완료!'));
    } else {
      p.outro(
        pc.yellow(`⚠  ${pc.bold(combo)} 템플릿은 아직 준비 중입니다.\n`) +
        `   사용 가능한 조합: ${[...AVAILABLE_COMBOS].join(', ')}`
      );
    }
    process.exit(0);
  }

  // 5. 패키지 매니저
  const defaultPm = detectPackageManager();
  const pmResult = await p.select({
    message: 'Package manager:',
    options: PACKAGE_MANAGERS.map((v) => ({
      value: v,
      label: v,
      hint: v === defaultPm ? 'detected' : undefined,
    })),
    initialValue: defaultPm,
  });
  if (isCancelled(pmResult)) cancel();
  const pm = pmResult as PackageManager;

  // ── 프로젝트 생성 ──────────────────────────────────────────────────────────

  const targetDir = path.resolve(projectName);
  // 플랫폼 감지 (#140): Windows 는 `templates/windows/{combo}/`, 나머지는 `templates/mac/{combo}/`.
  // Windows 에서 해당 combo 의 windows template 이 아직 없으면 mac fallback + 경고 (Epic #138 진행 중).
  let platform: Platform = process.platform === 'win32' ? 'windows' : 'mac';
  let templateDir = path.join(TEMPLATES_DIR, platform, combo);
  if (!existsSync(templateDir)) {
    if (platform === 'windows') {
      const macFallback = path.join(TEMPLATES_DIR, 'mac', combo);
      if (existsSync(macFallback)) {
        console.warn(pc.yellow(`⚠  Windows 전용 template (\`templates/windows/${combo}/\`) 이 아직 없어 mac template 을 fallback 사용합니다.`));
        console.warn(pc.yellow(`   mac 전용 스크립트 (bash · .sh · homebrew 경로) 가 포함돼 있어 Windows 에서는 정상 동작하지 않을 수 있습니다.`));
        console.warn(pc.yellow(`   진행 중인 Windows 지원은 https://github.com/timonPark/database-chat/issues/138 참조.`));
        platform = 'mac';
        templateDir = macFallback;
      } else {
        console.error(pc.red(`오류: template 을 찾을 수 없습니다 (${templateDir}, ${macFallback}).`));
        process.exit(1);
      }
    } else {
      console.error(pc.red(`오류: template 을 찾을 수 없습니다 (${templateDir}).`));
      process.exit(1);
    }
  }

  // Node 버전 사전 검사 — 템플릿이 요구하는 하한(engines.node) 미만이면 생성 전에 중단한다.
  // 상한은 두지 않는다 (네이티브 의존성이 없어 새 Node 에서도 동작해야 함).
  const nodeFloor = readTemplateNodeFloor(templateDir);
  if (nodeFloor && !nodeSatisfiesFloor(process.version, nodeFloor)) {
    console.error(pc.red(`오류: 이 템플릿(${combo})은 Node.js ${nodeFloor} 이상이 필요합니다. (현재: ${process.version})`));
    console.error(pc.dim('  채팅 히스토리가 Node 내장 SQLite(node:sqlite)를 사용하기 때문입니다.'));
    console.error(pc.dim(`  Node.js 를 ${nodeFloor} 이상으로 올린 뒤 다시 실행하세요. 프로젝트는 생성하지 않았습니다.`));
    process.exit(1);
  }

  const spinner = p.spinner();

  // 파일 복사
  spinner.start('Copying template files...');
  await composeTemplate(platform, provider, database, targetDir);

  await writeTemplateBatFiles(templateDir, targetDir);

  // _gitignore → .gitignore (git이 template 내 .gitignore를 무시하는 문제 회피)
  const gitignoreSrc = path.join(targetDir, '_gitignore');
  if (existsSync(gitignoreSrc)) {
    await rename(gitignoreSrc, path.join(targetDir, '.gitignore'));
  }

  // package.json의 name 필드를 프로젝트명으로 교체
  await updatePackageName(targetDir, projectName);

  // Windows 전용 template 은 Windows 실기 검증을 거친 완성본이다. 템플릿이 이미 제공하는 파일
  // (install.bat · start.bat · scripts/*.ts) 을 스캐폴더가 Mac 기준 결과물로 덮어쓰면
  // 검증된 Windows 대응이 사라진다 → Windows template 사용 시 템플릿 파일은 보존한다.
  // (mac fallback 으로 떨어진 경우와 Mac 은 기존 동작 유지)
  const isWindowsTemplate = platform === 'windows';
  const templateHas = (file: string) => isWindowsTemplate && existsSync(path.join(targetDir, file));

  // Docker 모드: DB에 맞는 docker-compose.yml 생성 (템플릿 파일 덮어쓰기)
  if (dbMode === 'docker') {
    await generateDockerCompose(targetDir, database, projectName);
  }

  // 샘플 데이터: seed 스크립트 복사 + package.json에 seed 스크립트 추가
  if (withSeed && isWindowsTemplate) {
    await generateNodeSeedScript(targetDir, database, projectName);
    await addSeedScript(targetDir, 'tsx scripts/seed.ts');
  } else if (withSeed) {
    await generateSeedScript(targetDir, database, projectName);
    await addSeedScript(targetDir, 'bash scripts/seed.sh');
  }

  // 스키마 생성 스크립트 — extract-schema.ts / generate-index.ts 등 공용 파일은 항상 복사.
  // 템플릿에 generate-schema.ts(Node 구현)가 있으면 bash 기반 generate-schema.sh 생성과
  // package.json schema 덮어쓰기는 건너뛴다 (windows-platform-spec §5)
  const useNodeSchema = hasNodeSchemaScript(targetDir);
  await generateSchemaScript(targetDir, database, provider, { skipBash: useNodeSchema, keepExisting: isWindowsTemplate });
  if (!useNodeSchema) {
    await addSchemaToPackageScripts(targetDir);
  }

  // generate-erd.ts 복사 + package.json에 erd 스크립트 추가
  await generateErdScript(targetDir, database, provider, { keepExisting: isWindowsTemplate });
  await addErdToPackageScripts(targetDir);

  // README.md 생성
  if (isWindowsTemplate) {
    await writeFile(path.join(targetDir, 'README.md'), buildWindowsReadme({ projectName, provider, database, dbMode, withSeed }));
  } else {
    await generateReadme(targetDir, projectName, provider, database, dbMode, withSeed, pm, true);
  }

  // install 스크립트 생성 (install.sh / install.bat)
  if (!templateHas('install.bat')) {
    await generateInstallScripts(targetDir, projectName, provider, database, dbMode);
  }

  // start 스크립트 생성 (start.sh / start.bat)
  if (!templateHas('start.bat')) {
    await generateStartScripts(targetDir, projectName);
  }

  spinner.stop('Template files copied.');

  // 의존성 설치
  const installCmd: Record<PackageManager, string> = {
    npm: 'npm install',
    pnpm: 'pnpm install',
    yarn: 'yarn',
  };
  // pnpm 은 의존성(esbuild 등)의 빌드 스크립트를 승인 없이 막고 ERR_PNPM_IGNORED_BUILDS 로 종료한다.
  // package.json 의 pnpm.onlyBuiltDependencies 는 pnpm 12 에서 더 이상 읽지 않으므로 pnpm-workspace.yaml 로 허용한다.
  if (pm === 'pnpm') {
    writeFileSync(path.join(targetDir, 'pnpm-workspace.yaml'), 'allowBuilds:\n  esbuild: true\n');
  }
  spinner.start(`Installing dependencies via ${pm}...`);
  // 출력은 캡처해서 실패 시 핵심 오류와 로그 파일 위치를 보여준다 (이전엔 stdio:'ignore' 로 원인이 사라졌음).
  const installRes = spawnSync(installCmd[pm], {
    cwd: targetDir,
    shell: true,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  const installOk = installRes.status === 0 && !installRes.error;
  let installLogPath: string | null = null;
  if (installOk) {
    spinner.stop('Dependencies installed.');
  } else {
    spinner.stop(pc.red('✖  Dependency install failed.'));
    const output = `${installRes.stdout ?? ''}\n${installRes.stderr ?? ''}${installRes.error ? `\n${installRes.error.message}` : ''}`;
    installLogPath = path.join(targetDir, 'install-error.log');
    try {
      writeFileSync(installLogPath, `$ ${installCmd[pm]}  (node ${process.version}, ${process.platform}/${process.arch})\n\n${output}`);
    } catch {
      installLogPath = null;
    }
    const keyLines = output
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => /\berror\b|ERR!|failed|not found/i.test(l))
      .slice(-5);
    console.log('');
    console.log(pc.dim(`  환경: Node ${process.version} · ${process.platform}/${process.arch} · ${pm}`));
    if (keyLines.length > 0) {
      console.log(pc.dim('  핵심 오류:'));
      for (const l of keyLines) console.log(pc.dim(`    ${l}`));
    }
    if (installLogPath) console.log(pc.dim(`  전체 로그: ${installLogPath}`));
    console.log('');
  }

  // ── 완료 메시지 ────────────────────────────────────────────────────────────

  if (installOk) {
    p.outro(pc.green(`✔  Project ${pc.bold(projectName)} is ready!`));
  } else {
    // 의존성이 없으면 서버를 띄울 수 없다 — "ready" 로 표시하지 않는다.
    p.outro(pc.yellow(`⚠  Project ${pc.bold(projectName)} files were created, but dependencies are NOT installed — not ready to run.`));
  }

  // cd 명령은 LLM이 이미 targetDir에서 실행하므로 자동 실행 프롬프트에선 제외
  const cdCmd = path.resolve('.') !== targetDir ? `cd ${projectName}` : null;
  const setupSteps = nextSteps({
    failedInstallCommand: installOk ? null : installCmd[pm],
    envCopyCommand: ENV_COPY_CMD,
    packageManager: pm,
    dbMode,
    database,
    withSeed,
  });

  // 화면 표시용 (cd 포함)
  const displaySteps = [...(cdCmd ? [cdCmd] : []), ...setupSteps];
  console.log(pc.dim('  Next steps:'));
  for (const step of displaySteps) {
    console.log(`    ${pc.cyan(step)}`);
  }
  console.log('');

  console.log(pc.dim('  Security:'));
  for (const line of securityNotice(provider)) console.log(pc.dim(`    ${line}`));
  console.log('');

  // 의존성 설치가 실패했으면 자동 실행(서버 기동까지 포함)을 제안하지 않고 여기서 끝낸다.
  if (!installOk) {
    console.log(pc.yellow('  의존성 설치가 끝나지 않아 자동 실행을 건너뜁니다. 위 Next steps 의 첫 단계부터 진행하세요.'));
    console.log('');
    return;
  }

  // Auto-setup 여부 확인
  const autoResult = await p.confirm({
    message: `${provider.charAt(0).toUpperCase() + provider.slice(1)}가 위 과정을 자동으로 실행할까요?`,
    initialValue: true,
  });
  if (!isCancelled(autoResult) && autoResult) {
    console.log('');
    console.log(pc.dim(`  ${provider}이(가) 설정을 자동 실행합니다...`));
    console.log('');
    await runAutoSetup(targetDir, provider, pm, dbMode, database, withSeed);
  }
  console.log('');
}

main().catch((err: unknown) => {
  console.error(pc.red('Error:'), err instanceof Error ? err.message : String(err));
  process.exit(1);
});
