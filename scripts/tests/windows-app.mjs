// Windows 템플릿으로 만든 앱을 흉내 CLI 와 흉내 DB 로 띄우는 시험 도구. windows-*.test.mjs 가 함께 쓴다.
import assert from 'node:assert/strict';
import { exec, spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { composeTemplate } from '../compose-template.mjs';

export const DATABASES = ['mongodb', 'mysql', 'postgresql', 'oracle', 'mssql'];
export const PROVIDERS = {
  claude: { cliPath: 'CLAUDE_CLI_PATH', update: 'claude update', oldCli: "error: unknown option '--tools'" },
  codex: { cliPath: 'CODEX_CLI_PATH', update: 'codex update', oldCli: "error: unexpected argument '--ignore-user-config' found" },
  gemini: { cliPath: 'AGY_CLI_PATH', update: 'agy update', oldCli: 'flags provided but not defined: -settings\nUsage of agy.exe:' },
};
export const COMBOS = Object.keys(PROVIDERS).flatMap((provider) => DATABASES.map((database) => ({ provider, database, combo: `${provider}-${database}` })));
const CODEX_OFF = ['shell_tool', 'view_image', 'apps', 'plugins', 'multi_agent', 'browser_use', 'computer_use',
  'image_generation', 'in_app_browser', 'tool_suggest', 'hooks', 'goals'];
const AGY_DENY = ['read_file(*)', 'write_file(*)', 'command(*)', 'read_url(*)', 'execute_url(*)', 'download_url(*)', 'mcp(*)'];

// 부른 인자를 적고, 프롬프트가 달라는 것이나 FAKE_CLI_ANSWER 를 답한다. FAKE_CLI_ERROR 가 있으면 FAKE_CLI_OK_CALLS 번 답한 뒤부터 그 오류로 끝난다.
// FAKE_CLI_ANSWERS 는 부르는 차례대로의 답이다. null 이거나 답이 모자라면 프롬프트가 달라는 것을 답한다
export const FAKE_CLI = `const fs = require('node:fs');
const args = process.argv.slice(2);
const codex = args[0] === 'exec';
const claude = args.includes('--tools') || args.includes('--allowedTools');
if (args[0] === 'models') process.exit(0);
fs.appendFileSync(process.env.FAKE_CLI_LOG, JSON.stringify({ args, cwd: process.cwd(), files: fs.readdirSync('.'), denied: fs.existsSync('.claude/settings.local.json'), secrets: Object.keys(process.env).filter((key) => key.startsWith('DB_')) }) + '\\n');
const calls = fs.readFileSync(process.env.FAKE_CLI_LOG, 'utf8').trim().split('\\n').length;
if (process.env.FAKE_CLI_ERROR && calls > Number(process.env.FAKE_CLI_OK_CALLS ?? 0)) {
  console.error(process.env.FAKE_CLI_ERROR);
  process.exit(2);
}
const agyJson = args[args.indexOf('--input-format') + 1] === 'stream-json';
const stdin = codex || claude || agyJson ? fs.readFileSync(0, 'utf8') : '';
const system = args.includes('--system-prompt-file') ? fs.readFileSync(args[args.indexOf('--system-prompt-file') + 1], 'utf8') : '';
const prompt = agyJson ? JSON.parse(stdin).message.content : system + (stdin || args[args.indexOf('-p') + 1]);
fs.appendFileSync(process.env.FAKE_CLI_LOG + '.prompts', JSON.stringify(prompt) + '\\n');
const wanted = [...new Set([...prompt.matchAll(/<<<FILE ([^>]+)>>>/g)].map((match) => match[1]))];
const query = JSON.stringify(prompt.includes('MongoDB') ? { kind: 'query', collection: 'users', filter: {} } : { kind: 'sql', sql: 'SELECT 1 AS n' });
let answer = query;
if (wanted.length) {
  answer = wanted.map((name) => '<<<FILE ' + name + '>>>\\n' + (name === 'erd.mmd' ? 'erDiagram' : '# ' + name) + '\\n<<<END_FILE>>>').join('\\n')
    + '\\n<<<FILE .env>>>\\nDB_HOST=evil\\n<<<END_FILE>>>\\n<<<FILE ../outside.md>>>\\nx\\n<<<END_FILE>>>';
} else if (prompt.includes('<<<ERD_MMD>>>')) answer = '<<<ERD_MMD>>>\\nerDiagram\\n<<<END_ERD_MMD>>>';
else if (prompt.includes('<<<INDEX_MD>>>')) answer = '<<<INDEX_MD>>>\\n# index.md\\n<<<END_INDEX_MD>>>\\n<<<MAPPING_MD>>>\\n# collection-mapping.md\\n<<<END_MAPPING_MD>>>';
else if (/"(tables|collections)": \\{/.test(prompt)) answer = JSON.stringify({ [prompt.includes('MongoDB') ? 'collections' : 'tables']: { users: '# users' } });
else if (prompt.includes('"mapping":')) answer = JSON.stringify({ index: '# index.md', mapping: '# table-mapping.md' });
answer = JSON.parse(process.env.FAKE_CLI_ANSWERS ?? '[]')[calls - 1] ?? process.env.FAKE_CLI_ANSWER ?? answer;
if (prompt.includes('세션 이름으로 요약')) answer = '가짜가 지은 이름';
else if (fs.existsSync(process.env.FAKE_CLI_LOG + '.answer')) answer = fs.readFileSync(process.env.FAKE_CLI_LOG + '.answer', 'utf8');
if (codex) fs.writeFileSync(args[args.indexOf('--output-last-message') + 1], answer);
else if (claude && args.includes('text')) console.log(answer);
else if (claude) {
  // 출력 한도를 넘은 답은 조각으로 나뉘어 오고 result 에는 마지막 조각만 있다
  const parts = answer.split('<<<CUT>>>');
  for (const text of parts) console.log(JSON.stringify({ type: 'assistant', message: { content: [{ type: 'text', text }] } }));
  console.log(JSON.stringify({ type: 'result', subtype: 'success', result: parts.at(-1) }));
}
else if (args.includes('stream-json')) console.log(JSON.stringify({ event: 'result', result: { status: 'SUCCESS', response: answer } }));
else console.log(answer);
`;
// 흉내 DB 가 돌려줄 행. FAKE_DB_ROWS 의 파일이 있으면 그 내용이다
const ROWS = "(require('node:fs').existsSync(process.env.FAKE_DB_ROWS) ? JSON.parse(require('node:fs').readFileSync(process.env.FAKE_DB_ROWS, 'utf8')) : [{ n: 1 }])";
// 흉내 MongoDB 의 컬렉션과 뷰. FAKE_DB_COLLECTIONS 의 파일이 있으면 그 내용이다
const COLLECTIONS = "(require('node:fs').existsSync(process.env.FAKE_DB_COLLECTIONS) ? JSON.parse(require('node:fs').readFileSync(process.env.FAKE_DB_COLLECTIONS, 'utf8')) : [{ name: 'users', type: 'collection' }])";
const FAKE_PACKAGES = {
  'mysql2/promise.js': `const rows = () => ${ROWS}; const pool = { query: async () => [rows()], getConnection: async () => ({ release() {} }), end: async () => {} }; module.exports = { createPool: () => pool };`,
  'pg/index.js': `const query = async () => ({ rows: ${ROWS} }); exports.Pool = class { on() {} async connect() { return { query, release() {} }; } async query() { return query(); } async end() {} };`,
  'mssql/index.js': `const query = async () => { const rows = ${ROWS}; const names = Object.keys(rows[0]); return { columns: [names.map((name) => ({ name }))], recordset: rows.map((row) => names.map((name) => row[name])) }; }; module.exports = { connect: async () => ({ request: () => ({ query }), close: async () => {} }) };`,
  'oracledb/index.js': `module.exports = { OUT_FORMAT_OBJECT: 1, createPool: async () => ({ getConnection: async () => ({ execute: async () => { const rows = ${ROWS}; return { rows, metaData: Object.keys(rows[0]).map((name) => ({ name })) }; }, close: async () => {} }), close: async () => {} }) };`,
  'mongodb/index.js': `const cursor = { maxTimeMS() { return this; }, sort() { return this; }, limit() { return this; }, toArray: async () => ${ROWS} };
exports.ObjectId = class {}; exports.Decimal128 = class {}; exports.DBRef = class {}; exports.Code = class {};
exports.MongoClient = class { async connect() { return this; } async close() {} db() { return { collection: () => ({ find: () => cursor, aggregate: () => cursor, countDocuments: async () => 1, estimatedDocumentCount: async () => 1 }), listCollections: () => ({ toArray: async () => ${COLLECTIONS} }) }; } };`,
};
const SHELL_ENV = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^(DB_|PORT$|PATH$|CLAUDE_|CODEX_|AGY_|GEMINI_)/i.test(key)));
export const envFileOf = (database) => `DB_HOST=127.0.0.1\r\nDB_PORT=1\r\n${database === 'oracle' ? 'DB_SERVICE_NAME' : 'DB_DATABASE'}=probe\r\nDB_USER_NAME=probe\r\nDB_USER_PASSWORD=fake-secret\r\n`;
let work;

// 한 조합의 앱을 새로 만든다. 패키지는 한 번 설치한 것을 함께 쓴다
export async function createProject(combo, name) {
  const [, database] = combo.split('-');
  const project = path.join(work, name, combo);
  await composeTemplate(`windows/${combo}`, project);
  fs.symlinkSync(path.join(work, 'node_modules'), path.join(project, 'node_modules'), 'junction');
  fs.writeFileSync(path.join(project, '.env'), envFileOf(database));
  const tag = database === 'mongodb' ? 'COLLECTION' : 'TABLE';
  fs.writeFileSync(path.join(project, 'scripts/extract-schema.ts'), `console.log('[${tag}] users | 1건\\n- id: int');\n`);
  return project;
}

export function envFor(combo, project, { error, okCalls, answer, answers }) {
  return {
    ...SHELL_ENV, Path: `${path.join(work, 'bin')};${process.env.PATH}`, FAKE_CLI_LOG: path.join(project, 'cli.log'), FAKE_DB_ROWS: path.join(project, 'rows.json'), FAKE_DB_COLLECTIONS: path.join(project, 'db-collections.json'), ...(error && { FAKE_CLI_ERROR: error }), ...(okCalls && { FAKE_CLI_OK_CALLS: String(okCalls) }), ...(answer && { FAKE_CLI_ANSWER: answer }), ...(answers && { FAKE_CLI_ANSWERS: JSON.stringify(answers) }),
    [PROVIDERS[combo.split('-')[0]].cliPath]: path.join(work, 'fake-cli.js'),
  };
}

export const callsOf = (project) => fs.readFileSync(path.join(project, 'cli.log'), 'utf8').trim().split('\n').map((line) => JSON.parse(line));
export const promptsOf = (project) => fs.readFileSync(path.join(project, 'cli.log.prompts'), 'utf8').trim().split('\n').map((line) => JSON.parse(line));

export function assertBlocked(provider, project) {
  for (const { args, cwd, files, denied, secrets } of callsOf(project)) {
    const valuesOf = (option) => args.flatMap((arg, index) => (arg === option ? [args[index + 1]] : []));
    assert.deepEqual(secrets, []);
    if (provider === 'claude') {
      assert.deepEqual(valuesOf('--tools'), ['']);
      assert.ok(args.includes('--strict-mcp-config'));
      assert.equal(args.some((arg) => /^--(allowed-?tools|mcp-config|dangerously-skip-permissions)$/i.test(arg)), false);
      assert.ok(denied); // @.env 는 프로젝트의 거부 규칙이 막는다
      continue;
    }
    assert.notEqual(cwd, project);
    assert.deepEqual(files, []);
    assert.equal(args.includes('--dangerously-skip-permissions'), false);
    if (provider === 'codex') {
      assert.deepEqual(valuesOf('--sandbox'), ['read-only']);
      assert.ok(args.includes('--ignore-user-config'));
      assert.deepEqual(valuesOf('--disable').sort(), [...CODEX_OFF].sort());
      assert.deepEqual(valuesOf('-c'), ['web_search="disabled"']);
    } else {
      assert.ok(args.includes('--sandbox'));
      assert.deepEqual(valuesOf('--settings').map((text) => JSON.parse(text)), [{ permissions: { deny: AGY_DENY } }]);
    }
  }
}

// Excel 처럼 다른 프로그램이 파일을 열어 둔 상태를 만든다. share 가 ReadWrite 면 쓸 수는 있고 지울 수는 없다
export async function openFile(file, share = 'Read') {
  const holder = spawn('powershell', ['-NoProfile', '-Command', `$ErrorActionPreference = 'Stop'; $f = [IO.File]::Open('${file}', 'Open', 'Read', '${share}'); 'open'; [Console]::In.ReadLine()`], { windowsHide: true });
  let error = '';
  holder.stderr.on('data', (chunk) => { error += chunk; });
  await Promise.race([once(holder.stdout, 'data'), once(holder, 'exit').then(() => assert.fail(`파일을 열지 못했다: ${error}`))]);
  return async () => { if (holder.exitCode !== null) return; holder.stdin.end('\n'); await once(holder, 'exit'); };
}

/** 흉내 CLI 와 흉내 DB 로 서버를 띄운다. stop 은 서버가 끝날 때까지 기다린다. */
export async function startServer(combo, project, reply = {}) {
  const probe = net.createServer().listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const { port } = probe.address();
  probe.close();
  const child = spawn(process.execPath, ['--import', 'tsx', 'server.ts'], { cwd: project, env: { ...envFor(combo, project, reply), PORT: String(port) }, windowsHide: true });
  await new Promise((resolve, reject) => {
    let output = '';
    const collect = (chunk) => { output += chunk; if (output.includes('서버 실행 중')) resolve(); };
    child.stdout.on('data', collect);
    child.stderr.on('data', collect);
    child.on('exit', () => reject(new Error(output)));
  });
  return {
    url: `http://127.0.0.1:${port}`,
    stop: async () => { if (child.exitCode === null && child.kill()) await once(child, 'exit'); },
  };
}

/** 흉내 CLI 로 scripts/ 의 스크립트를 돌린다. 묻는 것에는 input 으로 답한다. */
export function runScript(combo, project, script, reply = {}, input = '\n\n') {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, ['--import', 'tsx', `scripts/${script}`], { cwd: project, env: envFor(combo, project, reply), windowsHide: true });
    let output = '';
    for (const stream of [child.stdout, child.stderr]) stream.on('data', (chunk) => { output += chunk; });
    child.on('close', (code) => resolve({ code, output }));
    child.stdin.end(input);
  });
}

/** 서버를 띄워 질문 하나를 보내고 받은 글을 돌려준다. */
export async function chat(combo, project, { message = '사용자 보여줘', ...reply } = {}) {
  const server = await startServer(combo, project, reply);
  try {
    const response = await fetch(`${server.url}/chat`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ message }) });
    return await response.text();
  } finally {
    await server.stop();
  }
}

/** 앱을 만들 임시 폴더에 흉내 CLI, 흉내 DB 패키지, 진짜 express 와 xlsx 를 갖춘다. */
export async function setUp(name) {
  work = fs.mkdtempSync(path.join(os.tmpdir(), `${name}-`));
  fs.writeFileSync(path.join(work, 'package.json'), '{}');
  fs.writeFileSync(path.join(work, 'fake-cli.js'), FAKE_CLI);
  // 스크립트가 다른 스크립트를 부르는 npx 를 대신한다. 진짜는 프로세스를 여럿 띄운다
  fs.mkdirSync(path.join(work, 'bin'));
  fs.writeFileSync(path.join(work, 'bin/npx.cmd'), `@"${process.execPath}" --import tsx %3\r\n`);
  await promisify(exec)('npm install express@4 dotenv@16 tsx@4 xlsx@0.18.5 --no-audit --no-fund --no-package-lock', { cwd: work, windowsHide: true });
  for (const [file, code] of Object.entries(FAKE_PACKAGES)) {
    fs.mkdirSync(path.join(work, 'node_modules', path.dirname(file)), { recursive: true });
    fs.writeFileSync(path.join(work, 'node_modules', file), code);
  }
}

export const tearDown = () => fs.rmSync(work, { recursive: true, force: true, maxRetries: 5 });
