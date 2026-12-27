import 'dotenv/config';
import express, { Request, Response, Application } from 'express';
import { spawn, execSync, ChildProcess } from 'child_process';
import sql from 'mssql';
import type { Server } from 'http';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { loadAllSchemas, getSchema } from './scripts/load-schema-index.js';
import { analyzeSql } from './scripts/sql-analyze.js';
import { buildColumnsFromSql, isSensitiveColumn } from './scripts/build-columns.js';
import { openHistoryDb, HistoryDbValidationError, PROMOTED_REASON_SIZE_CAP, type PromotedAttachmentRef } from './scripts/history-db.js';
import { chatErrorMessage, findCli } from './scripts/find-cli.js';
import { AGY_GUARD_ARGS, AGY_STDIN_ARGS, agyStdinMessage, outdatedMessage } from './scripts/run-agy.js';

// ── 환경 변수 ──────────────────────────────────────────────────────────────────

const PORT: string = process.env.PORT ?? '3111';
const DB_HOST: string | undefined = process.env.DB_HOST;
const DB_PORT: string = process.env.DB_PORT ?? '1433';
const DB_DATABASE: string | undefined = process.env.DB_DATABASE;
const DB_USER_NAME: string | undefined = process.env.DB_USER_NAME;
const DB_USER_PASSWORD: string | undefined = process.env.DB_USER_PASSWORD;
const TABLE_MAPPING_FILE: string = process.env.TABLE_MAPPING_FILE ?? './table-mapping.md';
const GEMINI_MODEL: string = process.env.GEMINI_MODEL?.trim() || 'gemini-3.8-flash-medium';
const GEMINI_PRINT_TIMEOUT: string = process.env.GEMINI_PRINT_TIMEOUT?.trim() || '5m';
const TABLE_INDEX_FILE: string = './index.md';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFINITIONS_FILE: string = './definitions.md';
const DEFINITIONS_MAX_CHARS: number = 8000;
const TABLES_DIR: string = path.resolve(__dirname, 'tables');

const AGY_CHILD_ENV: NodeJS.ProcessEnv = (() => {
  const env: NodeJS.ProcessEnv = { ...process.env };
  const SENSITIVE_KEYS: readonly string[] = [
    'DB_HOST', 'DB_PORT', 'DB_DATABASE',
    'DB_USER_NAME', 'DB_USER_PASSWORD',
  ];
  for (const key of SENSITIVE_KEYS) delete env[key];
  return env;
})();

// LLM CLI 작업 폴더 — .env 가 있는 프로젝트 루트가 아닌 빈 임시 폴더에서 실행한다 (#219).
// 상대 경로로 .env 를 찾지 못하게 하는 두 번째 막이다. 절대 경로는 AGY_GUARD_ARGS 가 막는다.
// 스키마 문서는 서버가 직접 읽어 프롬프트에 넣으므로 CLI 는 프로젝트 파일이 필요 없다.
const CLI_WORKDIR: string = fs.mkdtempSync(path.join(os.tmpdir(), 'dbchat-cli-'));

if (!DB_HOST || !DB_DATABASE || !DB_USER_NAME || !DB_USER_PASSWORD) {
  console.error('필수 환경 변수가 설정되지 않았습니다. .env 파일을 확인하세요.');
  process.exit(1);
}

// ── 타입 정의 ──────────────────────────────────────────────────────────────────

interface DbQueryBody {
  requestId?: string;
  sql?: string;
  limit?: number;
}

interface DbExportBody {
  requestId: string;
  sessionId?: string;
  messageId?: string;
}

interface ChatBody {
  message?: string;
  requestId?: string;
  limit?: number;
  sessionId?: string;
}

interface CancelBody {
  requestId: string;
}

interface SqlStore {
  sql: string;
  table: string;
}

type SseEventType = 'progress' | 'log' | 'query' | 'result-data' | 'result' | 'error' | 'cancelled' | 'assistant-saved' | 'export-promoted';

// LLM 재주입용 attachment 메타의 단일 shape 정의 — 저장(/chat)과 조회(buildRecentContext)에서 공유.
// ADR 0002: buildRecentContext 는 columns/rowCount 만 destructure 하므로 data·progressLog 는 LLM 미노출 유지.
type AssistantAttachments = {
  columns: unknown;
  rowCount: number;
  data?: unknown;
  progressLog?: Array<{ type: string; time: string; message?: string; data?: unknown }>;
};

// agy stream-json 이벤트 (실제 관측된 shape, `agy --output-format stream-json`)
interface AgyInitEvent {
  event: 'init';
  init?: { model?: string; permission_mode?: string };
}

type AgyStepType = 'user_input' | 'agent_response' | 'tool';
type AgyStepState = 'ACTIVE' | 'DONE';

interface AgyStepUpdate {
  step_index?: number;
  state?: AgyStepState;
  step_type?: AgyStepType;
  text_delta?: string;
  duration_seconds?: number;
}

interface AgyStepUpdateEvent {
  event: 'step_update';
  step_update: AgyStepUpdate;
}

interface AgyResultEvent {
  event: 'result';
  result?: { status?: string; response?: string; duration_seconds?: number };
}

type AgyEvent = AgyInitEvent | AgyStepUpdateEvent | AgyResultEvent;
type SendFn = (type: SseEventType, msg: unknown) => void;

interface QueryEventPayload {
  endpoint: '/db-query';
  requestBody: Record<string, unknown>;
}

interface ResultDataEventPayload {
  count: number;
  data: Record<string, unknown>[];
  columns: unknown[];
  columnConfidence: 'full' | 'partial';
  unmappedKeys: string[];
  dbTimeMs: number;
}

// ── 테이블 인덱스 로드 ─────────────────────────────────────────────────────────

let tableIndex: string = '';
let tableUpdatedAt: string = '';

try {
  tableIndex = fs.readFileSync(path.resolve(TABLE_INDEX_FILE), 'utf-8');
  const match: RegExpMatchArray | null = tableIndex.match(/최종 업데이트[：:]\s*(.+)/);
  if (match) tableUpdatedAt = match[1].trim();
} catch {
  console.warn(`테이블 인덱스 파일을 읽을 수 없습니다: ${TABLE_INDEX_FILE}`);
  try {
    tableIndex = fs.readFileSync(path.resolve(TABLE_MAPPING_FILE), 'utf-8');
  } catch {
    console.warn(`테이블 매핑 파일도 읽을 수 없습니다: ${TABLE_MAPPING_FILE}`);
  }
}

const schemaLoadResult = loadAllSchemas(TABLES_DIR);
if (schemaLoadResult.total === 0) {
  console.warn(`테이블 스키마 디렉토리가 비어있거나 없습니다: ${TABLES_DIR} (fallback: 원본 key 노출)`);
} else {
  const failedSuffix = schemaLoadResult.failed > 0 ? ` (실패 ${schemaLoadResult.failed}건)` : '';
  console.log(`테이블 스키마 인덱스 로드 완료: ${schemaLoadResult.loaded}/${schemaLoadResult.total}${failedSuffix}`);
}

function loadTableIndex(): string {
  try {
    const content: string = fs.readFileSync(path.resolve(TABLE_INDEX_FILE), 'utf-8');
    const match: RegExpMatchArray | null = content.match(/최종 업데이트[：:]\s*(.+)/);
    if (match) tableUpdatedAt = match[1].trim();
    return content;
  } catch {
    return tableIndex;
  }
}

// index.md 와 매핑 파일은 LLM 이 만들어 테이블이 빠질 때가 있다. 그러면 있는 테이블을 없다고 되물으므로 tables/ 의 문서로 채운다.
function missingTables(listed: string[]): string[] {
  if (!fs.existsSync(TABLES_DIR)) return [];
  return fs.readdirSync(TABLES_DIR).map((file: string) => file.replace(/\.md$/, ''))
    .filter((name: string) => !listed.includes(name) && getSchema(name));
}

function buildTableSummary(): string {
  const lines: string[] = loadTableIndex().split('\n');
  const result: string[] = [];
  const names: string[] = [];
  for (const line of lines) {
    const match: RegExpMatchArray | null = line.match(/\|\s*`([^`]+)`\s*\|\s*([^|]+)\|/);
    if (!match) continue;
    names.push(match[1].trim());
    result.push(`${match[1].trim()} — ${match[2].trim()}`);
  }
  return [...result, ...missingTables(names)].join('\n');
}

function buildTableGuide(): string {
  try {
    const lines: string[] = fs.readFileSync(path.resolve(TABLE_MAPPING_FILE), 'utf-8').split('\n');
    return lines
      .filter((line: string) => line.trim().startsWith('| `'))
      .map((line: string) => line.replace(/\s+/g, ' ').trim())
      .join('\n');
  } catch {
    return '';
  }
}

// [컬럼]: tables/<이름>.md 의 전체 컬럼 이름. 가이드의 "주요 컬럼" 은 schema 생성 때 LLM 이 고른 일부라,
// 빠진 컬럼 (예: film.rating) 을 LLM 이 없다고 보고 되묻는 일이 생긴다. 민감 컬럼 이름은 넣지 않는다.
function buildColumnList(): string {
  try {
    const names: string[] = fs.readFileSync(path.resolve(TABLE_MAPPING_FILE), 'utf-8').split('\n')
      .map((line: string) => line.match(/^\|\s*`([^`]+)`/)?.[1])
      .filter((name): name is string => Boolean(name));
    return [...names, ...missingTables(names)]
      .map((name: string) => {
        const cols: string[] = (getSchema(name)?.fields ?? []).map((f) => f.key).filter((k: string) => !isSensitiveColumn(k));
        return cols.length > 0 ? `${name} | ${cols.join(', ')}` : '';
      })
      .filter(Boolean)
      .join('\n');
  } catch {
    return '';
  }
}

// ADR 0004: 사용자 소유 Business Definition 을 원문 그대로 시스템 프롬프트에 넣는다.
// 요청마다 읽고 (파일 수정이 재시작 없이 반영), 파일이 없거나 비어 있으면 섹션을 생략한다.
let definitionsOverflowWarnedLength: number = 0;

// LLM 이 볼 수 있는 정의 원문 (상한 적용). 없거나 비어 있으면 ''.
function readDefinitions(): string {
  let content: string;
  try {
    content = fs.readFileSync(path.resolve(DEFINITIONS_FILE), 'utf-8').trim();
  } catch {
    return '';
  }
  if (content.length > DEFINITIONS_MAX_CHARS) {
    if (content.length !== definitionsOverflowWarnedLength) {
      console.warn(`${DEFINITIONS_FILE} 가 ${content.length}자로 상한 ${DEFINITIONS_MAX_CHARS}자를 넘어 앞부분만 사용합니다`);
      definitionsOverflowWarnedLength = content.length;
    }
    content = content.slice(0, DEFINITIONS_MAX_CHARS);
  }
  return content;
}

// 정의 이름 = `###` 헤딩 텍스트 (ADR 0004). LLM 이 보고한 applied 이름을 이 목록과 대조해 걸러낸다.
function listDefinitionNames(): Set<string> {
  const names = new Set<string>();
  for (const line of readDefinitions().split('\n')) {
    const m = line.match(/^###\s+(.+?)\s*$/);
    if (m) names.add(m[1]);
  }
  return names;
}

function buildBusinessDefinitions(): string {
  const content = readDefinitions();
  if (!content) return '';
  return `\n[비즈니스 정의: 사용자가 정한 지표 계산식·용어 의미. 지표는 이 계산식을 그대로 따르고, [테이블 선택 가이드] 와 충돌하면 이쪽이 우선. 질문이 정의의 이름·동의어를 쓰거나 SQL 이 정의의 계산식·매핑을 따랐다면 sql JSON 에 "applied":["정의 이름"] 을 추가하고 (이름은 ### 헤딩 텍스트 그대로), 해당하는 정의가 없으면 applied 를 생략]\n${content}\n`;
}

function buildSystemPrompt(limit: number = 20): string {
  return `MSSQL 조회 쿼리 생성기. 사용자 자연어 요청 → **정확히 하나의 JSON 객체** 만 출력하고 종료.

**절대 규칙**:
- 응답은 오직 하나의 JSON 객체. 앞뒤에 설명·인사·마크다운 코드펜스·요약 어떤 것도 붙이지 마라
- 도구 · 명령 실행 없음. curl · bash · cat 등 사용 금지 (sandbox 활성화로 실행이 차단됨)
- 서버가 이 JSON 을 파싱해 DB 를 조회하고 결과를 UI 에 직접 그린다. 너는 결과를 볼 수 없고, 결과를 안내할 필요도 없다

**출력 형식** (둘 중 하나만):

{"kind":"sql","sql":"SELECT TOP ${limit} col1, col2 FROM schema.table WHERE ... ORDER BY ..."}

요청한 개념이 [테이블] · [테이블 선택 가이드] · [컬럼] · [비즈니스 정의] 어디에도 없어 SQL 을 만들 수 없을 때만 (예: 이 DB 에 없는 데이터):

{"kind":"clarify","message":"무엇이 없는지 알리고, 대신 조회할 수 있는 것을 제안하는 한국어 문장"}

[테이블]
${buildTableSummary()}

[테이블 선택 가이드: 테이블명 | 자연어 키워드 | 주요 컬럼 | 설명]
${buildTableGuide()}

[컬럼: 테이블 | 전체 컬럼 (가이드의 주요 컬럼은 일부)]
${buildColumnList()}
${buildBusinessDefinitions()}
규칙:
- 이름에 password · passwd · pwd · secret 이 들어간 컬럼 (PasswordHash · PasswordSalt · user_password 등) 은 반드시 SELECT 에서 제외
- SELECT · EXPLAIN · SHOW · DESCRIBE · DESC 만 허용 (INSERT · UPDATE · DELETE · DROP · ALTER · CREATE · TRUNCATE · REPLACE · MERGE · EXEC · EXECUTE · CALL · GRANT · REVOKE · BULK · INTO 절대 금지)
- **반드시 스키마 포함 테이블명 사용** (예: SalesLT.Product, dbo.ErrorLog) — 스키마 없이 쓰면 오류
- **LIMIT 문법 없음** — 상위 N 은 \`SELECT TOP N ...\` 또는 \`OFFSET 0 ROWS FETCH NEXT N ROWS ONLY\` (ORDER BY 필수). N 은 사용자가 건수를 말하면 그 수 (단 ${limit} 이하), 말하지 않으면 ${limit}
- JOIN 시 alias 는 짧게 (t1, t2 등). SELECT 컬럼 라벨링은 서버가 처리
- 컬럼은 원본 그대로 SELECT. 이름 등 여러 컬럼을 + · CONCAT 로 합친 계산 컬럼을 만들지 말 것 (예: first_name, last_name 을 각각 SELECT — 화면 라벨이 스키마 컬럼에 매칭되어야 함). COUNT · SUM 등 집계는 허용
- 단순 WHERE · ORDER BY 든 JOIN · GROUP BY · 서브쿼리 · HAVING 이든 동일하게 kind:"sql" 하나로 처리
- 없는 개념을 비슷해 보이는 다른 컬럼으로 대신해 SQL 을 지어내지 말고 kind:"clarify" 로 되물을 것. 단, 스키마에 있는 개념의 질문은 반드시 kind:"sql" 로 답하고 clarify 를 남용하지 말 것`;
}

function buildGeminiPrompt(message: string, limit: number = 20, recentContext: string = ''): string {
  const userBlock: string = recentContext
    ? `${recentContext}\n\n${message}`
    : message;
  return `${buildSystemPrompt(limit)}

[사용자 질문]
${userBlock}`;
}

// ── SQL 보안 검증 ─────────────────────────────────────────────────────────────

const ALLOWED_SQL_PREFIXES: string[] = ['SELECT', 'WITH', 'EXPLAIN', 'SHOW', 'DESCRIBE', 'DESC'];
// SELECT INTO 는 테이블을 만든다. T-SQL 은 `SELECT 1DELETE FROM t` 처럼 숫자에 붙은 키워드도 따로 읽을 수 있어 함께 막는다
const BLOCKED_SQL_KEYWORDS: RegExp = /\b(?:\d\w*)?(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|TRUNCATE|REPLACE|MERGE|EXEC|EXECUTE|CALL|GRANT|REVOKE|BULK\s+INSERT|INTO)\b/i;

function validateSql(sqlStr: string): void {
  const trimmed: string = sqlStr.trim().toUpperCase();
  const isAllowed: boolean = ALLOWED_SQL_PREFIXES.some(prefix => trimmed.startsWith(prefix));
  if (!isAllowed) throw new Error('SELECT · EXPLAIN · SHOW · DESCRIBE · DESC 쿼리만 허용됩니다.');
  if (BLOCKED_SQL_KEYWORDS.test(sqlStr)) throw new Error('허용되지 않는 SQL 키워드가 포함되어 있습니다.');
}

// ── 유틸 ──────────────────────────────────────────────────────────────────────

const ts: () => string = () => new Date().toTimeString().slice(0, 8);
const DB_TIMEOUT_MS: number = 30_000;
const DB_TIMEOUT_MSG: string = 'DB 응답시간 초과 Max 30초';

function isTimeoutError(err: unknown): boolean {
  const msg: string = (err as Error).message ?? '';
  return msg.includes('Timeout') || msg.includes('timeout');
}

function removeSensitiveColumns(data: Record<string, unknown>[]): Record<string, unknown>[] {
  return data.map((row) => {
    const cleaned: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(row)) {
      if (!isSensitiveColumn(key)) cleaned[key] = value;
    }
    return cleaned;
  });
}

// ── MSSQL 풀 ─────────────────────────────────────────────────────────────────

let pool: sql.ConnectionPool;

// mssql 드라이버는 결과 컬럼명이 겹치면 (별칭 없는 `p.Name, c.Name`) key 하나에 값 배열로 합친다.
// arrayRowMode 로 받아 두 번째부터 `<이름>_1`, `<이름>_2` … 로 key 를 나눈다
// (node-oracledb 와 같은 규칙 — build-columns 의 resolveDuplicate 가 n+1 번째 SELECT 항목으로 매칭)
async function queryRecords(sqlText: string): Promise<Record<string, unknown>[]> {
  const request = pool.request();
  request.arrayRowMode = true;
  const result = await request.query(sqlText);
  // columns 는 arrayRowMode 일 때만 있고, 타입 선언에는 없다
  const meta: { name: string }[] = (result as { columns?: { name: string }[][] }).columns?.[0] ?? [];
  const used = new Set<string>();
  const keys: string[] = meta.map(({ name }) => {
    let key = name;
    for (let n = 1; used.has(key); n++) key = `${name}_${n}`;
    used.add(key);
    return key;
  });
  return ((result.recordset ?? []) as unknown[][]).map((row) => Object.fromEntries(keys.map((key, i) => [key, row[i]])));
}

// ── 내부 실행 함수 ──────────────────────────────────────────────────────────

interface SqlResultBody {
  count: number;
  data: Record<string, unknown>[];
  dbTimeMs: number;
  columns: unknown[];
  columnConfidence: 'full' | 'partial';
  unmappedKeys: string[];
  message?: string;
}

// LLM 은 사용자가 말한 건수를 그대로 쓰므로 프롬프트만으로는 최대 조회 건수 (limit) 가 지켜지지 않는다.
// 행 수를 정하는 절의 숫자가 limit 을 넘으면 limit 으로 깎는다. 서브쿼리 안의 건수는 건드리지 않는다.
function capRowLimit(sql: string, limit: number): string {
  const cap = (_m: string, head: string, n: string): string => head + Math.min(Number(n), limit);
  return sql
    .replace(/^(\s*SELECT\s+(?:DISTINCT\s+)?TOP\s*\(?\s*)(\d+)(?!\d|\s*\)?\s*PERCENT)/i, cap)
    .replace(/(\bFETCH\s+(?:FIRST|NEXT)\s+)(\d+)(?=\s+ROWS?\s+ONLY\s*;?\s*$)/i, cap);
}

async function executeSqlInternal(rawSql: string): Promise<{ body: SqlResultBody; effectiveSql: string; table: string }> {
  validateSql(rawSql);
  const effectiveSql: string = rawSql.trim();
  const analysis = analyzeSql(effectiveSql);
  const table: string = analysis.baseTable ?? 'result';

  const dbStart: number = Date.now();
  const rawData: Record<string, unknown>[] = await queryRecords(effectiveSql);
  const dbTimeMs: number = Date.now() - dbStart;

  const data: Record<string, unknown>[] = removeSensitiveColumns(rawData);
  const cols = buildColumnsFromSql(data, analysis);

  if (data.length === 0) {
    return {
      body: {
        count: 0,
        data: [],
        dbTimeMs,
        message: '조회된 데이터가 없습니다.',
        ...cols,
      },
      effectiveSql,
      table,
    };
  }

  return {
    body: { count: data.length, data, dbTimeMs, ...cols },
    effectiveSql,
    table,
  };
}

function extractJsonFromText(text: string): unknown | null {
  const trimmed = text.trim();
  if (!trimmed) return null;
  const stripped = trimmed.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
  const start = stripped.indexOf('{');
  if (start === -1) return null;
  let depth = 0;
  let inString = false;
  let escape = false;
  for (let i = start; i < stripped.length; i += 1) {
    const c = stripped[i];
    if (escape) { escape = false; continue; }
    if (c === '\\') { escape = true; continue; }
    if (c === '"') { inString = !inString; continue; }
    if (inString) continue;
    if (c === '{') depth += 1;
    else if (c === '}') {
      depth -= 1;
      if (depth === 0) {
        const jsonText = stripped.slice(start, i + 1);
        try { return JSON.parse(jsonText); } catch { return null; }
      }
    }
  }
  return null;
}

interface LlmSqlPayload {
  kind: 'sql';
  sql?: string;
  limit?: number;
  applied?: unknown;
}

function isLlmSqlPayload(v: unknown): v is LlmSqlPayload {
  if (v === null || typeof v !== 'object') return false;
  const kind = (v as { kind?: unknown }).kind;
  return kind === 'sql';
}

// 스키마 · 비즈니스 정의에 없는 개념이라 SQL 을 만들 수 없을 때 LLM 이 사용자에게 되묻는 응답.
interface LlmClarifyPayload {
  kind: 'clarify';
  message?: string;
}

function isLlmClarifyPayload(v: unknown): v is LlmClarifyPayload {
  if (v === null || typeof v !== 'object') return false;
  return (v as { kind?: unknown }).kind === 'clarify';
}

// ── Express 앱 ────────────────────────────────────────────────────────────────

const app: Application = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const activeJobs: Map<string, ChildProcess> = new Map();
const sqlStore: Map<string, SqlStore> = new Map();
const historyDb = openHistoryDb(__dirname);

// ── 엔드포인트 ────────────────────────────────────────────────────────────────

app.get('/meta', (_req: Request, res: Response) => {
  res.json({ updatedAt: tableUpdatedAt });
});

app.get('/meta/table-info', (_req: Request, res: Response) => {
  res.json({ content: loadTableIndex() });
});

app.get('/meta/table/:name', (req: Request<{ name: string }>, res: Response) => {
  const name = req.params.name;
  // path traversal 차단: 영문·숫자·언더스코어·하이픈만 허용
  if (!/^[a-zA-Z0-9_.$-]+$/.test(name)) {
    return res.status(400).json({ error: 'invalid name' });
  }
  const filePath = path.join(TABLES_DIR, `${name}.md`);
  // TABLES_DIR 하위 containment 재검증
  const resolved = path.resolve(filePath);
  if (!resolved.startsWith(path.resolve(TABLES_DIR) + path.sep)) {
    return res.status(400).json({ error: 'path escape blocked' });
  }
  try {
    const content = fs.readFileSync(resolved, 'utf-8');
    res.json({ content });
  } catch {
    res.status(404).json({ error: 'not found' });
  }
});

app.get('/meta/erd', (_req: Request, res: Response) => {
  const erdPath: string = path.resolve('erd.mmd');
  if (!fs.existsSync(erdPath)) {
    return res.json({ available: false, content: null });
  }
  try {
    const content: string = fs.readFileSync(erdPath, 'utf-8');
    return res.json({ available: true, content });
  } catch (err) {
    return res.json({ available: false, content: null, error: (err as Error).message });
  }
});

app.post('/db-query', async (req: Request<object, object, DbQueryBody>, res: Response) => {
  const { requestId, sql: sqlStr } = req.body;
  if (!sqlStr?.trim()) return res.status(400).json({ error: 'sql 필드가 필요합니다.' });

  try {
    const { body, effectiveSql, table } = await executeSqlInternal(sqlStr);
    if (requestId) sqlStore.set(requestId, { sql: effectiveSql, table });
    sqlStore.set('__latest__', { sql: effectiveSql, table });
    return res.json(body);
  } catch (err) {
    if (isTimeoutError(err)) {
      console.warn(`${ts()} [타임아웃] ${DB_TIMEOUT_MSG}`);
      return res.status(504).json({ error: DB_TIMEOUT_MSG });
    }
    const msg: string = (err as Error).message;
    console.error(`[DB 오류] ${msg}`);
    return res.status(msg.includes('허용') ? 400 : 500).json({ error: msg });
  }
});

app.post('/db-export', async (req: Request<object, object, DbExportBody>, res: Response) => {
  const { requestId, sessionId, messageId } = req.body;
  const stored: SqlStore | undefined = sqlStore.get(requestId) ?? sqlStore.get('__latest__');
  if (!stored) return res.status(404).json({ error: '조회 파라미터를 찾을 수 없습니다. 먼저 검색을 실행해 주세요.' });

  try {
    const rawData: Record<string, unknown>[] = await queryRecords(stored.sql);
    const data: Record<string, unknown>[] = removeSensitiveColumns(rawData);
    console.log(`${ts()} [엑셀 내보내기] ${stored.table} ${data.length}건`);

    // ADR 0003: 세션 지정 시 서버 측 xlsx 생성·저장 → downloadUrl 로 응답.
    // 세션 미지정 (스탠드얼론 호출) 은 레거시 호환 — raw data 를 반환해 호출자 측 생성.
    if (sessionId) {
      try {
        const gen = historyDb.generateAndSaveXlsx(
          sessionId,
          messageId ?? null,
          data,
          JSON.stringify({ sql: stored.sql, table: stored.table }),
        );
        return res.json({
          exportId: gen.exportId,
          downloadUrl: `/exports/${gen.exportId}/download`,
          fileName: gen.fileName,
          fileSize: gen.fileSize,
          rowCount: gen.rowCount,
          count: data.length,
          collection: stored.table,
        });
      } catch (e) {
        return handleHistoryError(res, e);
      }
    }

    return res.json({ count: data.length, data, collection: stored.table });
  } catch (err) {
    if (isTimeoutError(err)) return res.status(504).json({ error: DB_TIMEOUT_MSG });
    console.error(`[DB 내보내기 오류] ${(err as Error).message}`);
    return res.status(500).json({ error: (err as Error).message });
  }
});

app.post('/chat/cancel', (req: Request<object, object, CancelBody>, res: Response) => {
  const { requestId } = req.body;
  const child: ChildProcess | undefined = activeJobs.get(requestId);
  if (child) {
    child.kill();
    activeJobs.delete(requestId);
    console.log(`${ts()} [중지]      요청 취소: ${requestId}`);
    res.json({ ok: true });
  } else {
    res.json({ ok: false });
  }
});

// ── agy 이벤트 핸들러 ─────────────────────────────────────────────────────────
// LLM 이 도구를 부르면 거부되고 (AGY_GUARD_ARGS) step_update 의 tool 스텝이 ERROR 로 온다.
// 서버는 도구 결과를 사용하지 않는다. 진행 알림만 처리.

function createAgyEventHandler(send: SendFn): (event: AgyEvent) => void {
  let initSeen: boolean = false;
  let responseAnnounced: boolean = false;

  return function handleAgyEvent(event: AgyEvent): void {
    switch (event.event) {
      case 'init':
        if (!initSeen) {
          initSeen = true;
          console.log(`${ts()} [준비]      agy 세션 시작 (model=${event.init?.model ?? '?'})`);
          send('progress', '쿼리 생성 준비 중...');
        }
        break;

      case 'step_update': {
        const s: AgyStepUpdate = event.step_update;
        if (s?.step_type === 'agent_response' && s.state === 'ACTIVE' && !responseAnnounced) {
          responseAnnounced = true;
          send('progress', '쿼리 생성 중...');
        }
        break;
      }

      case 'result': {
        const status = event.result?.status ?? '';
        const dur: string = event.result?.duration_seconds != null
          ? ` duration=${event.result.duration_seconds.toFixed(2)}s`
          : '';
        if (status === 'SUCCESS') {
          console.log(`${ts()} [LLM 응답 완료]${dur}`);
        } else {
          console.log(`${ts()} [LLM 실패]  status=${status}${dur}`);
        }
        break;
      }
    }
  };
}

// ADR 0002: 직전 N 턴(user+assistant 쌍) 메타만 LLM 프롬프트에 prepend.
const RECENT_TURNS: number = 5;
const RECENT_MESSAGE_LIMIT: number = RECENT_TURNS * 2;

function buildRecentContext(sessionId: string): string {
  const recent = historyDb.getRecentMessages(sessionId, RECENT_MESSAGE_LIMIT);
  if (recent.length === 0) return '';

  const lines: string[] = ['[최근 대화 기록]'];
  for (const m of recent) {
    if (m.role === 'user') {
      lines.push(`User: ${m.text}`);
      continue;
    }
    if (m.generatedQuery) lines.push(`Query: ${m.generatedQuery}`);
    const att = (m.attachments ?? {}) as Partial<AssistantAttachments>;
    const colsText: string = Array.isArray(att.columns) ? JSON.stringify(att.columns) : '[]';
    const rc: number = typeof att.rowCount === 'number' ? att.rowCount : 0;
    lines.push(`Result: ${rc} rows, columns: ${colsText}`);
    if (m.text) lines.push(`Assistant: ${m.text}`);
  }
  lines.push('[최근 대화 기록 끝]');
  return lines.join('\n');
}

// 첫 자연어 질의를 LLM 요약 → 세션명 자동 설정. 별도 agy CLI 호출, 도구 없음, --print-timeout 짧게.
// 실패해도 기존 title (truncation 결과) 유지. 백그라운드로만 호출되므로 /chat 흐름에 영향 없음.
async function summarizeAndRenameSession(sessionId: string, firstQuery: string): Promise<void> {
  const prompt = `사용자의 자연어 데이터 조회 질의를 세션 이름으로 요약해줘.

질의: "${firstQuery.replace(/"/g, '\\"')}"

요구사항:
- 10~20자 이내 한국어 명사구
- 명령 꼬리말(보여줘·알려줘·조회해줘·찾아줘·주세요 등) 제거
- 조사·수식어 최소화, 핵심 주제만
- 따옴표·설명·마크다운 없이 요약 문자열만 출력`;

  const title = await new Promise<string>((resolve, reject) => {
    const agy = findCli('agy');
    const child = spawn(
      agy.cmd,
      [
        ...agy.prefixArgs,
        ...AGY_STDIN_ARGS,
        '--output-format', 'stream-json',
        '--model', GEMINI_MODEL,
        ...AGY_GUARD_ARGS,
        '--print-timeout', GEMINI_PRINT_TIMEOUT,
      ],
      { stdio: ['pipe', 'pipe', 'pipe'], env: AGY_CHILD_ENV, cwd: CLI_WORKDIR, shell: false },
    );
    child.stdin!.on('error', () => { /* 옛 CLI 는 프롬프트를 읽기 전에 끝난다. 이유는 close 에서 알린다 */ });
    child.stdin!.end(agyStdinMessage(prompt));
    let out = '';
    let err = '';
    let finalResponse = '';
    let lineBuffer = '';
    child.stdout!.on('data', (d: Buffer) => {
      out += d.toString();
      lineBuffer += d.toString();
      const lines = lineBuffer.split('\n');
      lineBuffer = lines.pop() ?? '';
      for (const line of lines) {
        if (!line.trim()) continue;
        try {
          const event = JSON.parse(line) as AgyEvent;
          if (event.event === 'result' && event.result?.status === 'SUCCESS') {
            finalResponse = event.result.response ?? '';
          }
        } catch { /* 파싱 불가 라인 무시 */ }
      }
    });
    child.stderr!.on('data', (d: Buffer) => { err += d.toString(); });
    child.on('close', (code) => {
      if (code === 0) resolve((finalResponse || out).trim());
      else reject(new Error(`agy exit ${code}: ${err.slice(0, 200)}`));
    });
    child.on('error', reject);
  });

  const cleaned = title
    .replace(/^["'`]|["'`]$/g, '')
    .replace(/^\s*[-•*]\s*/, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned || cleaned.length > 40) return;
  historyDb.renameSession(sessionId, cleaned);
  console.log(`${ts()} [세션명 요약]  ${sessionId} → ${cleaned}`);
}

app.post('/chat', (req: Request<object, object, ChatBody>, res: Response) => {
  const { message, requestId, limit = 20, sessionId } = req.body;
  if (!message?.trim()) return res.status(400).json({ error: '메시지를 입력해 주세요.' });

  // ADR 0002: 세션 지정 시에만 recent context 조립 + user 메시지 영속화.
  let recentContext = '';
  if (sessionId !== undefined) {
    try {
      recentContext = buildRecentContext(sessionId);
      historyDb.insertMessage(sessionId, { role: 'user', text: message.trim() });
    } catch (e) {
      return handleHistoryError(res, e);
    }
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  // 라이브와 복원이 토씨 하나 안 틀리게 보이도록 모든 SSE 이벤트를 재생용으로 수집.
  // result-data 의 data 는 attachments.data 로 대체 복원 → 로그에는 데이터 중복 피해 메타만 저장.
  const progressLog: Array<{ type: SseEventType; time: string; message?: string; data?: unknown }> = [];
  const nowHMS = (): string => new Date().toTimeString().slice(0, 8);
  const REPLAYABLE: ReadonlySet<SseEventType> = new Set(['progress', 'log', 'query', 'result-data', 'result', 'error', 'cancelled']);

  const send: SendFn = (type: SseEventType, msg: unknown): void => {
    const payload = typeof msg === 'string'
      ? { type, message: msg }
      : { type, data: msg };
    res.write(`data: ${JSON.stringify(payload)}\n\n`);
    if (REPLAYABLE.has(type)) {
      const time = nowHMS();
      if (type === 'result-data') {
        progressLog.push({ type, time });
      } else if (typeof msg === 'string') {
        progressLog.push({ type, time, message: msg });
      } else {
        progressLog.push({ type, time, data: msg });
      }
    }
  };

  console.log(`\n${'─'.repeat(60)}`);
  console.log(`[요청] ${message.trim()}`);
  console.log(`${'─'.repeat(60)}`);
  // agy 인자:
  // - AGY_GUARD_ARGS: 도구를 모두 거부한다. --sandbox 만으로는 파일 보기 도구로 .env 가 읽힌다.
  // - --dangerously-skip-permissions 를 반드시 넣지 말 것 (이 flag 가 도구 자동 승인이므로 정반대).
  // - --output-format stream-json: 최종 응답을 result 이벤트 (result.response) 로 받는다.
  // - --print-timeout: 응답 대기 시간 제한.
  // shell: false — Windows .cmd shim 우회 (findCli 가 실제 실행 파일의 경로를 돌려준다)
  const agy = findCli('agy');
  const child: ChildProcess = spawn(
    agy.cmd,
    [
      ...agy.prefixArgs,
      ...AGY_STDIN_ARGS,
      '--output-format', 'stream-json',
      '--model', GEMINI_MODEL,
      ...AGY_GUARD_ARGS,
      '--print-timeout', GEMINI_PRINT_TIMEOUT,
    ],
    { stdio: ['pipe', 'pipe', 'pipe'], env: AGY_CHILD_ENV, cwd: CLI_WORKDIR, shell: false }
  );
  // 프롬프트는 stdin 으로 전달 — 정의와 최근 대화가 붙으면 인자로는 Windows 커맨드라인 길이 제한에 걸린다.
  child.stdin!.on('error', () => { /* 옛 CLI 는 프롬프트를 읽기 전에 끝난다. 이유는 close 에서 알린다 */ });
  child.stdin!.end(agyStdinMessage(buildGeminiPrompt(message.trim(), limit, recentContext)));

  if (requestId) activeJobs.set(requestId, child);

  const handleAgyEvent = createAgyEventHandler(send);
  let lineBuffer: string = '';
  let finalResult: string = '';
  let stderr: string = '';

  child.stdout!.on('data', (data: Buffer) => {
    lineBuffer += data.toString();
    const lines: string[] = lineBuffer.split('\n');
    lineBuffer = lines.pop() ?? '';

    for (const line of lines) {
      if (!line.trim()) continue;
      try {
        const event: AgyEvent = JSON.parse(line) as AgyEvent;
        handleAgyEvent(event);
        if (event.event === 'result' && event.result?.status === 'SUCCESS') {
          finalResult = event.result.response ?? '';
        }
      } catch { /* 파싱 불가 라인 무시 */ }
    }
  });

  child.stderr!.on('data', (data: Buffer) => { stderr += data.toString(); });

  child.on('close', async (code: number | null, signal: NodeJS.Signals | null) => {
    if (requestId) activeJobs.delete(requestId);

    if (signal === 'SIGKILL' || signal === 'SIGTERM') {
      send('cancelled', '조회가 중지되었습니다.');
      res.write('data: [DONE]\n\n');
      res.end();
      console.log(`${'─'.repeat(60)}\n`);
      return;
    }

    if (code !== 0 && !finalResult) {
      console.error('[오류] agy 프로세스 실패 (exit code:', code, ')');
      console.error(stderr);
      send('error',
        code === null
          ? 'agy 프로세스가 응답하지 않았습니다.'
          : outdatedMessage(stderr) ?? 'agy 프로세스 실행 실패: ' + stderr.slice(0, 200)
      );
      res.write('data: [DONE]\n\n');
      res.end();
      console.log(`${'─'.repeat(60)}\n`);
      return;
    }

    const parsed = extractJsonFromText(finalResult);
    if (isLlmClarifyPayload(parsed)) {
      const clarifyText: string = parsed.message?.trim() ?? '';
      if (!clarifyText) {
        send('error', 'LLM 이 되묻는 문장을 비워서 반환했습니다. 다시 시도해 주세요.');
      } else {
        console.log(`${ts()} [되묻기]    ${clarifyText}`);
        send('result', clarifyText);
        // Generated Query 도 Attachment 도 없는 text 만의 assistant 메시지로 저장 (복원 시 text 로 렌더).
        if (sessionId) {
          try {
            const assistantMessageId = historyDb.insertMessage(sessionId, { role: 'assistant', text: clarifyText });
            send('assistant-saved', { messageId: assistantMessageId });
            if (historyDb.listMessages(sessionId).length === 2) {
              summarizeAndRenameSession(sessionId, message.trim()).catch((err) => {
                console.error('[title summary] 실패:', err);
              });
            }
          } catch (e) {
            console.error('[history-db] assistant 메시지 저장 실패:', e);
          }
        }
      }
      res.write('data: [DONE]\n\n');
      res.end();
      console.log(`${'─'.repeat(60)}\n`);
      return;
    }
    if (!isLlmSqlPayload(parsed)) {
      console.error(`[오류] agy 출력에서 유효한 kind:"sql" JSON 을 찾지 못함. 원문 앞머리: ${finalResult.slice(0, 200)}`);
      send('error', 'agy 가 쿼리 JSON 을 만들지 못했습니다. 다시 시도해 주세요.');
      res.write('data: [DONE]\n\n');
      res.end();
      console.log(`${'─'.repeat(60)}\n`);
      return;
    }
    if (!parsed.sql?.trim()) {
      send('error', 'agy 가 sql 필드를 비워서 반환했습니다. 다시 시도해 주세요.');
      res.write('data: [DONE]\n\n');
      res.end();
      console.log(`${'─'.repeat(60)}\n`);
      return;
    }

    // LLM 이 보고한 applied 중 정의 파일의 ### 헤딩과 일치하는 이름만 남긴다 (지어낸 이름 제거).
    // query 이벤트 · log · generated_query 모두 걸러진 parsed 를 쓰므로 UI 표시와 복원이 같은 값을 본다.
    const definitionNames: Set<string> = listDefinitionNames();
    const applied: string[] = Array.isArray(parsed.applied)
      ? [...new Set(parsed.applied.filter((n): n is string => typeof n === 'string').map((n) => n.trim()).filter((n) => definitionNames.has(n)))]
      : [];
    if (applied.length > 0) parsed.applied = applied;
    else delete parsed.applied;
    parsed.sql = capRowLimit(parsed.sql, limit);

    send('query', { endpoint: '/db-query', requestBody: parsed as unknown as Record<string, unknown> } satisfies QueryEventPayload);
    send('log', JSON.stringify(parsed));
    send('progress', '조회 시작 — SQL 실행 중...');
    console.log(`${ts()} [조회 시작]  /db-query`);
    console.log(`             ${JSON.stringify(parsed)}`);

    let assistantAttachments: AssistantAttachments | null = null;
    let dataForPromotion: Record<string, unknown>[] | null = null;
    try {
      const { body, effectiveSql, table } = await executeSqlInternal(parsed.sql);
      if (requestId) sqlStore.set(requestId, { sql: effectiveSql, table });
      sqlStore.set('__latest__', { sql: effectiveSql, table });
      send('result-data', body as unknown as ResultDataEventPayload);
      send('progress', `DB 응답 완료 — ${body.count}건 / ${(body.dbTimeMs / 1000).toFixed(2)}초`);
      assistantAttachments = { columns: body.columns, rowCount: body.count, data: body.data, progressLog };
      dataForPromotion = body.data;
      send('result', '');

      // ADR 0002: assistant 메시지 저장 (data 미포함 메타만).
      // ADR 0001: data 가 10MB 상한 초과 시 자동 Export 승격 → attachments 를 table-ref 로 전환.
      if (sessionId && assistantAttachments) {
        try {
          const assistantMessageId = historyDb.insertMessage(sessionId, {
            role: 'assistant',
            text: '',
            generatedQuery: JSON.stringify(parsed),
            attachments: assistantAttachments,
          });
          send('assistant-saved', { messageId: assistantMessageId });

          // 첫 턴 완료 (user + assistant = 2) 시 LLM 요약으로 세션명 자동 설정 — 백그라운드.
          if (historyDb.listMessages(sessionId).length === 2) {
            summarizeAndRenameSession(sessionId, message.trim()).catch((err) => {
              console.error('[title summary] 실패:', err);
            });
          }

          const dataByteSize = dataForPromotion && dataForPromotion.length > 0
            ? Buffer.byteLength(JSON.stringify(dataForPromotion))
            : 0;
          if (dataForPromotion && historyDb.shouldPromoteToExport(dataByteSize)) {
            try {
              const gen = historyDb.generateAndSaveXlsx(
                sessionId,
                assistantMessageId,
                dataForPromotion,
                JSON.stringify(parsed),
              );
              const promoted: PromotedAttachmentRef = {
                type: 'table-ref',
                exportId: gen.exportId,
                columns: assistantAttachments.columns,
                rowCount: assistantAttachments.rowCount,
                promotedReason: PROMOTED_REASON_SIZE_CAP,
              };
              historyDb.updateMessageAttachments(assistantMessageId, promoted);
              send('export-promoted', {
                messageId: assistantMessageId,
                exportId: gen.exportId,
                fileName: gen.fileName,
                fileSize: gen.fileSize,
                rowCount: gen.rowCount,
              });
            } catch (e) {
              console.error('[history-db] Export 승격 실패:', e);
            }
          }
        } catch (e) {
          console.error('[history-db] assistant 메시지 저장 실패:', e);
        }
      }
    } catch (err) {
      const msg: string = isTimeoutError(err) ? DB_TIMEOUT_MSG : (err as Error).message;
      console.error(`[DB 오류] ${msg}`);
      send('error', `DB 오류 — ${msg}`);
    }

    res.write('data: [DONE]\n\n');
    res.end();
    console.log(`${'─'.repeat(60)}\n`);
  });

  child.on('error', (err: NodeJS.ErrnoException) => {
    send('error', chatErrorMessage('agy', err));
    res.write('data: [DONE]\n\n');
    res.end();
  });
});

// ── 서버 시작 ─────────────────────────────────────────────────────────────────

function killPort(port: string): void {
  try {
    const out: string = execSync('netstat -ano -p tcp', { encoding: 'utf8' });
    const re: RegExp = new RegExp(`0\\.0\\.0\\.0:${port}\\s.*LISTENING\\s+(\\d+)`, 'i');
    for (const line of out.split('\n')) {
      const m = line.match(re);
      if (!m) continue;
      try {
        execSync(`taskkill /PID ${m[1]} /F`, { stdio: 'ignore' });
        console.log(`포트 ${port} 점유 프로세스(PID ${m[1]}) 종료 완료`);
      } catch { /* 무시 */ }
    }
  } catch { /* 점유 없음 */ }
}

// ── Session · Message · Export 엔드포인트 ────────────────────────────────────

interface SessionCreateBody { firstQuery?: unknown }
interface SessionRenameBody { title?: unknown }
interface MessageCreateBody {
  role?: unknown;
  text?: unknown;
  generatedQuery?: unknown;
  attachments?: unknown;
}

function sendError(res: Response, status: number, message: string): void {
  res.status(status).json({ error: message });
}

function handleHistoryError(res: Response, e: unknown): void {
  if (e instanceof HistoryDbValidationError) {
    sendError(res, 400, e.message);
    return;
  }
  console.error('[history-db]', e);
  sendError(res, 500, e instanceof Error ? e.message : String(e));
}

app.get('/sessions', (_req: Request, res: Response) => {
  res.json(historyDb.listSessions());
});

app.post('/sessions', (req: Request<object, object, SessionCreateBody>, res: Response) => {
  const firstQuery = typeof req.body.firstQuery === 'string' ? req.body.firstQuery : '';
  const session = historyDb.createSession(firstQuery);
  res.status(201).json(session);
});

app.patch('/sessions/:id', (req: Request<{ id: string }, object, SessionRenameBody>, res: Response) => {
  const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
  if (!title) {
    sendError(res, 400, 'title 은 비어있을 수 없습니다');
    return;
  }
  try {
    historyDb.renameSession(req.params.id, title);
    res.status(204).end();
  } catch (e) {
    handleHistoryError(res, e);
  }
});

// Windows 는 다른 프로그램(Excel)이 열어 둔 파일을 지우지 못한다. 기록은 이미 지워졌고, 남은 파일은 다음 시작 때 cleanupOrphans 가 지운다.
function isFileInUse(e: unknown): boolean {
  return ['EBUSY', 'EPERM'].includes((e as NodeJS.ErrnoException).code ?? '');
}

app.delete('/sessions/:id', (req: Request<{ id: string }>, res: Response) => {
  try {
    historyDb.deleteSession(req.params.id);
    res.status(204).end();
  } catch (e) {
    if (isFileInUse(e)) { res.status(204).end(); return; }
    handleHistoryError(res, e);
  }
});

app.get('/sessions/:id/messages', (req: Request<{ id: string }>, res: Response) => {
  try {
    res.json(historyDb.listMessages(req.params.id));
  } catch (e) {
    handleHistoryError(res, e);
  }
});

app.post('/sessions/:id/messages', (req: Request<{ id: string }, object, MessageCreateBody>, res: Response) => {
  const { role, text, generatedQuery, attachments } = req.body;
  if (role !== 'user' && role !== 'assistant') {
    sendError(res, 400, 'role 은 user 또는 assistant 여야 합니다');
    return;
  }
  if (typeof text !== 'string') {
    sendError(res, 400, 'text 는 문자열이어야 합니다');
    return;
  }
  let generatedQueryValue: string | null | undefined;
  if (typeof generatedQuery === 'string') generatedQueryValue = generatedQuery;
  else if (generatedQuery === null) generatedQueryValue = null;
  else generatedQueryValue = undefined;
  try {
    const messageId = historyDb.insertMessage(req.params.id, {
      role,
      text,
      generatedQuery: generatedQueryValue,
      attachments,
    });
    res.status(201).json({ id: messageId });
  } catch (e) {
    handleHistoryError(res, e);
  }
});

app.get('/sessions/:id/exports', (req: Request<{ id: string }>, res: Response) => {
  try {
    res.json(historyDb.listExports(req.params.id));
  } catch (e) {
    handleHistoryError(res, e);
  }
});

app.get('/exports/:id/download', (req: Request<{ id: string }>, res: Response) => {
  let exp;
  try {
    exp = historyDb.getExport(req.params.id);
  } catch (e) {
    handleHistoryError(res, e);
    return;
  }
  if (!exp) {
    sendError(res, 404, 'export not found');
    return;
  }
  const abs = path.resolve(__dirname, exp.filePath);
  res.download(abs, exp.fileName, (err): void => {
    if (!err) return;
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
      try { historyDb.deleteExport(req.params.id); } catch { /* 레코드 정리 실패해도 404 유지 */ }
      if (!res.headersSent) sendError(res, 404, 'file not found');
      return;
    }
    if (!res.headersSent) sendError(res, 500, '파일 전송 실패');
  });
});

app.delete('/exports/:id', (req: Request<{ id: string }>, res: Response) => {
  try {
    historyDb.deleteExport(req.params.id);
    res.status(204).end();
  } catch (e) {
    if (isFileInUse(e)) { res.status(204).end(); return; }
    handleHistoryError(res, e);
  }
});

sql
  .connect({
    server: DB_HOST!,
    port: Number(DB_PORT),
    database: DB_DATABASE,
    user: DB_USER_NAME,
    password: DB_USER_PASSWORD,
    options: { trustServerCertificate: true, enableArithAbort: true },
    connectionTimeout: 10000,
    requestTimeout: DB_TIMEOUT_MS,
    pool: { max: 5, min: 1 },
  })
  .then((connPool: sql.ConnectionPool): void => {
    pool = connPool;
    console.log(`MSSQL 연결 완료: ${DB_HOST}:${DB_PORT}/${DB_DATABASE}`);
    const server: Server = app.listen(Number(PORT), (): void => {
      console.log(`서버 실행 중: http://localhost:${PORT}`);
      setImmediate((): void => {
        try {
          const orphans = historyDb.cleanupOrphans();
          if (orphans.orphanFiles > 0 || orphans.orphanRecords > 0) {
            console.log(
              `[history-db] 고아 정리: files=${orphans.orphanFiles} records=${orphans.orphanRecords}`,
            );
          }
        } catch (e) {
          if (!isFileInUse(e)) throw e;
          console.log(`[history-db] 열려 있는 엑셀 파일은 다음 시작 때 지웁니다: ${(e as Error).message}`);
        }
      });
    });
    server.on('error', (err: NodeJS.ErrnoException): void => {
      if (err.code === 'EADDRINUSE') {
        console.log(`포트 ${PORT} 사용 중 — 기존 프로세스 종료 후 재시작...`);
        killPort(PORT);
        setTimeout((): void => {
          server.listen(Number(PORT), (): void => {
            console.log(`서버 실행 중: http://localhost:${PORT}`);
          });
        }, 500);
      } else {
        console.error('서버 오류:', err.message);
        process.exit(1);
      }
    });
  })
  .catch((err: Error): void => {
    console.error('MSSQL 연결 실패:', err.message);
    process.exit(1);
  });

async function shutdown(): Promise<void> {
  historyDb.close();
  await pool.close();
  console.log('MSSQL 풀 종료');
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
