// Windows 의 claude, codex, gemini 프로젝트가 LLM CLI 를 .env 에 닿지 못하는 인자로 부르는지 본다: 서버와 스키마 · ERD 스크립트 모두.
// CLI 와 DB 패키지는 가짜다. 이 인자로 진짜 CLI 가 막히는지는 docs/windows-platform-spec.md 13절의 방법으로 본다.
// 돌리기 (Windows, 저장소 루트에서, npm ci 뒤): node --test scripts/tests/windows-env-block.test.mjs
import assert from 'node:assert/strict';
import { exec, spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';
import { promisify } from 'node:util';
import { composeTemplate } from '../compose-template.mjs';

const SKIP = process.platform !== 'win32' && 'Windows 의 CLI 실행 방법으로 시험한다';
const DATABASES = ['mongodb', 'mysql', 'postgresql', 'oracle', 'mssql'];
const PROVIDERS = {
  claude: { cliPath: 'CLAUDE_CLI_PATH', update: 'claude update', oldCli: "error: unknown option '--tools'" },
  codex: { cliPath: 'CODEX_CLI_PATH', update: 'codex update', oldCli: "error: unexpected argument '--ignore-user-config' found" },
  gemini: { cliPath: 'AGY_CLI_PATH', update: 'agy update', oldCli: 'flags provided but not defined: -settings\nUsage of agy.exe:' },
};
const COMBOS = Object.keys(PROVIDERS).flatMap((provider) => DATABASES.map((database) => ({ provider, database, combo: `${provider}-${database}` })));
const CODEX_OFF = ['shell_tool', 'view_image', 'apps', 'plugins', 'multi_agent', 'browser_use', 'computer_use',
  'image_generation', 'in_app_browser', 'tool_suggest', 'hooks', 'goals'];
const AGY_DENY = ['read_file(*)', 'write_file(*)', 'command(*)', 'read_url(*)', 'execute_url(*)', 'download_url(*)', 'mcp(*)'];

// 부른 인자를 적고, 프롬프트가 달라는 것이나 FAKE_CLI_ANSWER 를 답한다. FAKE_CLI_ERROR 가 있으면 그 오류로 끝난다
const FAKE_CLI = `const fs = require('node:fs');
const args = process.argv.slice(2);
const codex = args[0] === 'exec';
const claude = args.includes('--tools') || args.includes('--allowedTools');
if (args[0] === 'models') process.exit(0);
fs.appendFileSync(process.env.FAKE_CLI_LOG, JSON.stringify({ args, cwd: process.cwd(), files: fs.readdirSync('.'), denied: fs.existsSync('.claude/settings.local.json'), secrets: Object.keys(process.env).filter((key) => key.startsWith('DB_')) }) + '\\n');
if (process.env.FAKE_CLI_ERROR) {
  console.error(process.env.FAKE_CLI_ERROR);
  process.exit(2);
}
const chat = args.includes('--system-prompt-file');
const prompt = codex || (claude && !chat) ? fs.readFileSync(0, 'utf8') : args[args.indexOf('-p') + 1] + (chat ? fs.readFileSync(args[args.indexOf('--system-prompt-file') + 1], 'utf8') : '');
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
answer = process.env.FAKE_CLI_ANSWER ?? answer;
if (codex) fs.writeFileSync(args[args.indexOf('--output-last-message') + 1], answer);
else if (claude) {
  // 출력 한도를 넘은 답은 조각으로 나뉘어 오고 result 에는 마지막 조각만 있다
  const parts = answer.split('<<<CUT>>>');
  for (const text of parts) console.log(JSON.stringify({ type: 'assistant', message: { content: [{ type: 'text', text }] } }));
  console.log(JSON.stringify({ type: 'result', subtype: 'success', result: parts.at(-1) }));
}
else if (args.includes('stream-json')) console.log(JSON.stringify({ event: 'result', result: { status: 'SUCCESS', response: answer } }));
else console.log(answer);
`;
const FAKE_PACKAGES = {
  'mysql2/promise.js': "exports.createPool = exports.default = undefined; const pool = { query: async () => [[{ n: 1 }]], getConnection: async () => ({ release() {} }), end: async () => {} }; module.exports = { createPool: () => pool };",
  'pg/index.js': "const query = async () => ({ rows: [{ n: 1 }] }); exports.Pool = class { on() {} async connect() { return { query, release() {} }; } async query() { return query(); } async end() {} };",
  'mssql/index.js': "const query = async () => ({ columns: [[{ name: 'n' }]], recordset: [[1]] }); module.exports = { connect: async () => ({ request: () => ({ query }), close: async () => {} }) };",
  'oracledb/index.js': "module.exports = { OUT_FORMAT_OBJECT: 1, createPool: async () => ({ getConnection: async () => ({ execute: async () => ({ rows: [{ n: 1 }], metaData: [{ name: 'n' }] }), close: async () => {} }), close: async () => {} }) };",
  'mongodb/index.js': `const cursor = { maxTimeMS() { return this; }, sort() { return this; }, limit() { return this; }, toArray: async () => [{ n: 1 }] };
exports.ObjectId = class {}; exports.Decimal128 = class {}; exports.DBRef = class {}; exports.Code = class {};
exports.MongoClient = class { async connect() { return this; } async close() {} db() { return { collection: () => ({ find: () => cursor, aggregate: () => cursor, countDocuments: async () => 1 }) }; } };`,
};
const SHELL_ENV = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^(DB_|PORT$|PATH$|CLAUDE_|CODEX_|AGY_|GEMINI_)/i.test(key)));
const envFileOf = (database) => `DB_HOST=127.0.0.1\r\nDB_PORT=1\r\n${database === 'oracle' ? 'DB_SERVICE_NAME' : 'DB_DATABASE'}=probe\r\nDB_USER_NAME=probe\r\nDB_USER_PASSWORD=fake-secret\r\n`;
let work;

const entityOf = (database) => (database === 'mongodb' ? 'collections' : 'tables');
const mappingOf = (database) => (database === 'mongodb' ? 'collection-mapping.md' : 'table-mapping.md');

// 한 조합의 앱을 새로 만든다. 패키지는 한 번 설치한 것을 함께 쓴다
async function createProject(combo, name) {
  const [, database] = combo.split('-');
  const project = path.join(work, name, combo);
  await composeTemplate(`windows/${combo}`, project);
  fs.symlinkSync(path.join(work, 'node_modules'), path.join(project, 'node_modules'), 'junction');
  fs.writeFileSync(path.join(project, '.env'), envFileOf(database));
  const tag = database === 'mongodb' ? 'COLLECTION' : 'TABLE';
  fs.writeFileSync(path.join(project, 'scripts/extract-schema.ts'), `console.log('[${tag}] users | 1건\\n- id: int');\n`);
  return project;
}

function envFor(combo, project, { error, answer }) {
  return {
    ...SHELL_ENV, Path: `${path.join(work, 'bin')};${process.env.PATH}`, FAKE_CLI_LOG: path.join(project, 'cli.log'), ...(error && { FAKE_CLI_ERROR: error }), ...(answer && { FAKE_CLI_ANSWER: answer }),
    [PROVIDERS[combo.split('-')[0]].cliPath]: path.join(work, 'fake-cli.js'),
  };
}

const callsOf = (project) => fs.readFileSync(path.join(project, 'cli.log'), 'utf8').trim().split('\n').map((line) => JSON.parse(line));

function assertBlocked(provider, project) {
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

function assertOutdated(provider, output, project) {
  assert.ok(output.includes(PROVIDERS[provider].update), output);
  assert.equal(callsOf(project).length, 1); // 막지 않은 채로 다시 부르지 않는다
}

function runScript(combo, project, script, reply = {}) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, ['--import', 'tsx', `scripts/${script}`], { cwd: project, env: envFor(combo, project, reply), windowsHide: true });
    let output = '';
    for (const stream of [child.stdout, child.stderr]) stream.on('data', (chunk) => { output += chunk; });
    child.on('close', (code) => resolve({ code, output }));
    child.stdin.end('\n\n');
  });
}

async function chat(combo, project, { message = '사용자 보여줘', ...reply } = {}) {
  const probe = net.createServer().listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const { port } = probe.address();
  probe.close();
  const child = spawn(process.execPath, ['--import', 'tsx', 'server.ts'], { cwd: project, env: { ...envFor(combo, project, reply), PORT: String(port) }, windowsHide: true });
  try {
    await new Promise((resolve, reject) => {
      let output = '';
      const collect = (chunk) => { output += chunk; if (output.includes('서버 실행 중')) resolve(); };
      child.stdout.on('data', collect);
      child.stderr.on('data', collect);
      child.on('exit', () => reject(new Error(output)));
    });
    const response = await fetch(`http://127.0.0.1:${port}/chat`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ message }) });
    return await response.text();
  } finally {
    if (child.exitCode === null && child.kill()) await once(child, 'exit');
  }
}

describe('.env 를 막는 인자', { skip: SKIP }, () => {
  before(async () => {
    work = fs.mkdtempSync(path.join(os.tmpdir(), 'windows-env-block-'));
    fs.writeFileSync(path.join(work, 'package.json'), '{}');
    fs.writeFileSync(path.join(work, 'fake-cli.js'), FAKE_CLI);
    // 스크립트가 다른 스크립트를 부르는 npx 를 대신한다. 진짜는 프로세스를 여럿 띄운다
    fs.mkdirSync(path.join(work, 'bin'));
    fs.writeFileSync(path.join(work, 'bin/npx.cmd'), `@"${process.execPath}" --import tsx %3\r\n`);
    await promisify(exec)('npm install express@4 dotenv@16 tsx@4 --no-audit --no-fund --no-package-lock', { cwd: work, windowsHide: true });
    for (const [file, code] of Object.entries(FAKE_PACKAGES)) {
      fs.mkdirSync(path.join(work, 'node_modules', path.dirname(file)), { recursive: true });
      fs.writeFileSync(path.join(work, 'node_modules', file), code);
    }
  });
  after(() => fs.rmSync(work, { recursive: true, force: true, maxRetries: 5 }));

  for (const { provider, database, combo } of COMBOS) {
    const { oldCli } = PROVIDERS[provider];
    test(`${combo}: 채팅은 막는 인자로 부르고 답을 조회한다`, async () => {
      const project = await createProject(combo, 'chat');
      assert.match(await chat(combo, project), /"type":"result-data"/);
      assertBlocked(provider, project);
    });

    test(`${combo}: 채팅은 옵션을 모르는 CLI 면 업데이트를 안내한다`, async () => {
      const project = await createProject(combo, 'chat-old');
      // codex 는 프롬프트를 표준 입력으로 받는다. 옛 CLI 는 그것을 다 읽지 않고 끝나므로 파이프보다 긴 질문으로 본다
      const message = '사용자 보여줘 '.repeat(provider === 'codex' ? 4000 : 1);
      assertOutdated(provider, await chat(combo, project, { error: oldCli, message }), project);
    });

    test(`${combo}: 스키마 생성은 막는 인자로 부르고, 부탁한 파일만 쓴다`, async () => {
      const project = await createProject(combo, 'schema');
      const { code, output } = await runScript(combo, project, 'generate-schema.ts');
      assert.equal(code, 0, output);
      assertBlocked(provider, project);
      assert.match(fs.readFileSync(path.join(project, entityOf(database), 'users.md'), 'utf8'), /^# .*users/);
      assert.equal(fs.readFileSync(path.join(project, 'index.md'), 'utf8').trim(), '# index.md');
      assert.equal(fs.readFileSync(path.join(project, mappingOf(database)), 'utf8').trim(), `# ${mappingOf(database)}`);
      assert.equal(fs.readFileSync(path.join(project, '.env'), 'utf8'), envFileOf(database));
      assert.equal(fs.existsSync(path.join(project, '../outside.md')), false);
    });

    test(`${combo}: 스키마 생성은 옵션을 모르는 CLI 면 업데이트를 안내한다`, async () => {
      const project = await createProject(combo, 'schema-old');
      const { code, output } = await runScript(combo, project, 'generate-schema.ts', { error: oldCli });
      assert.equal(code, 1, output);
      assertOutdated(provider, output, project);
    });
  }

  for (const combo of ['claude-mongodb', 'codex-mongodb', 'gemini-mongodb']) {
    const [provider] = combo.split('-');
    const writeDocs = (project) => fs.writeFileSync(path.join(project, 'collections/users.md'), '# users\n\n## 필드 목록\n\n| 필드명 | 타입 | 설명 |\n|---|---|---|\n| `name` | String | 이름 |\n');

    test(`${combo}: ERD 생성은 막는 인자로 부르고 erd.mmd 를 쓴다`, async () => {
      const project = await createProject(combo, 'erd');
      const { code, output } = await runScript(combo, project, 'generate-erd.ts');
      assert.equal(code, 0, output);
      assertBlocked(provider, project);
      assert.equal(fs.readFileSync(path.join(project, 'erd.mmd'), 'utf8').trim(), 'erDiagram');
    });

    for (const [script, exitCode] of [['generate-erd.ts', 1], ['generate-index.ts', 0]]) {
      test(`${combo}: ${script} 는 옵션을 모르는 CLI 면 업데이트를 안내한다`, async () => {
        const project = await createProject(combo, `${script}-old`);
        writeDocs(project);
        const { code, output } = await runScript(combo, project, script, { error: PROVIDERS[provider].oldCli });
        assert.equal(code, exitCode, output);
        assertOutdated(provider, output, project);
      });
    }
  }
  test('codex-mysql: 답에서 빠지거나 쓸 수 없는 파일만 알리고 나머지는 쓴다', async () => {
    const project = await createProject('codex-mysql', 'partial');
    const names = ['fenced', 'a/b', 'unfinished', 'orders', 'absent'];
    fs.writeFileSync(path.join(project, 'scripts/extract-schema.ts'), `console.log(${JSON.stringify(names.map((name) => `[TABLE] ${name} | 1건`).join('\n'))});\n`);
    const mapping = fs.readFileSync(path.join(project, 'table-mapping.md'), 'utf8');
    const answer = ['<<<FILE tables/fenced.md>>>', '```markdown', '# fenced', '```', '<<<END_FILE>>>', '<<<FILE tables/a/b.md>>>', '# a/b', '<<<END_FILE>>>',
      '<<<FILE tables/unfinished.md>>>', '# unfinished', '<<<FILE tables/orders.md>>>', '# orders', '<<<END_FILE>>>', '<<<FILE index.md>>>', '# index', '<<<END_FILE>>>'].join('\n');
    const { code, output } = await runScript('codex-mysql', project, 'generate-schema.ts', { answer });
    assert.equal(code, 0, output);
    assert.deepEqual(fs.readdirSync(path.join(project, 'tables')).filter((name) => name.endsWith('.md')), ['fenced.md', 'orders.md']);
    assert.equal(fs.readFileSync(path.join(project, 'tables/fenced.md'), 'utf8'), '# fenced\n');
    assert.match(output, /생성되지 않은 테이블 3개: a\/b, unfinished, absent/);
    assert.equal(fs.readFileSync(path.join(project, 'index.md'), 'utf8'), '# index\n');
    assert.match(output, /table-mapping\.md 가 갱신되지 않았습니다/);
    assert.equal(fs.readFileSync(path.join(project, 'table-mapping.md'), 'utf8'), mapping);
  });

  test('claude-mysql: 답에서 빠지거나 쓸 수 없는 파일만 알리고, 나뉘어 온 답은 이어서 쓴다', async () => {
    const project = await createProject('claude-mysql', 'partial');
    const names = ['fenced', 'a/b', 'x:y', 'unfinished', 'orders', 'absent'];
    fs.writeFileSync(path.join(project, 'scripts/extract-schema.ts'), `console.log(${JSON.stringify(names.map((name) => `[TABLE] ${name} | 1건`).join('\n'))});\n`);
    // 이어지는 조각은 끊긴 줄을 처음부터 다시 쓰거나(- 1번) 끊긴 곳부터 쓴다(rders)
    const answer = ['<<<FILE tables/fenced.md>>>', '```markdown', '# fenced', '- 1<<<CUT>>>- 1번', '```', '<<<END_FILE>>>', '<<<FILE tables/a/b.md>>>', '# a/b', '<<<END_FILE>>>', '<<<FILE tables/x:y.md>>>', '# x:y', '<<<END_FILE>>>',
      '<<<FILE tables/unfinished.md>>>', '# unfinished', '<<<FILE tables/orders.md>>>', '# o<<<CUT>>>rders', '<<<END_FILE>>>', '<<<FILE index.md>>>', '# index', '<<<END_FILE>>>',
      '<<<FILE table-mapping.md>>>', '# mapping', '<<<END_FILE>>>'].join('\n');
    const { code, output } = await runScript('claude-mysql', project, 'generate-schema.ts', { answer });
    assert.equal(code, 0, output);
    assert.deepEqual(fs.readdirSync(path.join(project, 'tables')).filter((name) => name.endsWith('.md')), ['fenced.md', 'orders.md']);
    assert.equal(fs.readFileSync(path.join(project, 'tables/fenced.md'), 'utf8'), '# fenced\n- 1번\n');
    assert.equal(fs.readFileSync(path.join(project, 'tables/orders.md'), 'utf8'), '# orders\n');
    assert.match(output, /\[2\/6\] orders 완료/);
    for (const name of ['a/b', 'x:y', 'unfinished', 'absent']) assert.ok(output.includes(`⚠ tables/${name}.md 가 생성되지 않았습니다`), output);
  });

  // 답이 끊긴 뒤 이어지는 조각의 모양. expected 가 없으면 앞부분을 잃은 문서를 쓰지 않고 알려야 한다
  const head = '<<<FILE tables/users.md>>>\n# users\n| a | x |';
  const whole = '# users\n| a | x |\n| b | y |\n';
  for (const [shape, answer, expected] of [
    ['그 파일을 처음부터 다시 쓴다', `${head}\n| b<<<CUT>>><<<FILE tables/users.md>>>\n# users\n| a | z |\n| b | y |`, whole.replace('x', 'z')],
    ['제목과 펜스를 바꿔 처음부터 다시 쓴다', `<<<FILE tables/users.md>>>\n\`\`\`markdown\n# users 테이블\n| a<<<CUT>>><<<FILE tables/users.md>>>\n# users\n| a | x |\n| b | y |`, whole],
    ['관계선 가운데서 이어진다', '<<<FILE tables/users.md>>>\n# users\nA |<<<CUT>>>|--o{ B : has', '# users\nA ||--o{ B : has\n'],
    ['앞 줄부터 다시 쓴다', `${head}\n| b<<<CUT>>>| a | x |\n| b | y |`, whole],
    ['줄이 끝난 곳에서 다음 줄을 쓴다', `${head}<<<CUT>>>| b | y |`, whole],
    ['시작 표시를 다시 쓰고 나머지만 쓴다', `${head}\n<<<CUT>>><<<FILE tables/users.md>>>\n| b | y |`, undefined],
  ]) {
    test(`claude-mysql: 끊긴 답의 뒤 조각이 ${shape}`, async () => {
      const project = await createProject('claude-mysql', `cut-${shape}`);
      const file = path.join(project, 'tables/users.md');
      const { output } = await runScript('claude-mysql', project, 'generate-schema.ts', { answer: `${answer}\n<<<END_FILE>>>` });
      assert.equal(fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : undefined, expected);
      assert.equal(output.includes('⚠ tables/users.md 가 생성되지 않았습니다'), !expected, output);
    });
  }

  test('claude-mongodb: 답에 없는 인덱스 파일은 skeleton 으로 남기고 알린다', async () => {
    const project = await createProject('claude-mongodb', 'index-partial');
    fs.writeFileSync(path.join(project, 'collections/users.md'), '# users\n');
    const { code, output } = await runScript('claude-mongodb', project, 'generate-index.ts', { answer: '<<<FILE index.md>>>\n# index\n<<<END_FILE>>>' });
    assert.equal(code, 0, output);
    assert.equal(fs.readFileSync(path.join(project, 'index.md'), 'utf8'), '# index\n');
    assert.match(output, /경고: collection-mapping\.md 가 갱신되지 않아 skeleton 상태입니다/);
    assert.match(fs.readFileSync(path.join(project, 'collection-mapping.md'), 'utf8'), /users/);
  });

  test('claude-mongodb: 답에 erd.mmd 가 없으면 있던 파일을 두고 실패로 끝난다', async () => {
    const project = await createProject('claude-mongodb', 'erd-missing');
    fs.writeFileSync(path.join(project, 'collections/users.md'), '# users\n');
    fs.writeFileSync(path.join(project, 'erd.mmd'), 'erDiagram\n  OLD\n');
    const { code, output } = await runScript('claude-mongodb', project, 'generate-erd.ts', { answer: '만들 수 없습니다.' });
    assert.equal(code, 1, output);
    assert.match(output, /erd\.mmd 는 변경하지 않았습니다/);
    assert.equal(fs.readFileSync(path.join(project, 'erd.mmd'), 'utf8'), 'erDiagram\n  OLD\n');
  });

  test('claude-mysql: 마지막 단계의 답에 파일이 빠지면 한 번만 다시 하고 실패로 끝난다', async () => {
    const project = await createProject('claude-mysql', 'final-missing');
    const { code, output } = await runScript('claude-mysql', project, 'generate-schema.ts', { answer: '<<<FILE tables/users.md>>>\n# users\n<<<END_FILE>>>' });
    assert.equal(code, 1, output);
    assert.match(output, /1회 재시도합니다/);
    assert.match(output, /table-mapping\.md 가 생성되지 않았습니다/);
    assert.equal(callsOf(project).length, 3);
  });

  for (const database of DATABASES) {
    test(`gemini-${database}: LLM 이 이름 대신 파일 이름으로 답할 때만 .md 를 뗀다`, async () => {
      const project = await createProject(`gemini-${database}`, 'file-name');
      const names = ['users', 'notes.md']; // notes.md 는 이름이 정말 .md 로 끝난다
      fs.writeFileSync(path.join(project, 'scripts/extract-schema.ts'), `console.log(${JSON.stringify(names.map((name) => `[${database === 'mongodb' ? 'COLLECTION' : 'TABLE'}] ${name} | 1건`).join('\n'))});\n`);
      const entities = { 'users.md': '# users', 'notes.md': '# notes' };
      const { output } = await runScript(`gemini-${database}`, project, 'generate-schema.ts', { answer: JSON.stringify({ tables: entities, collections: entities, index: '# i', mapping: '# m' }) });
      assert.deepEqual(fs.readdirSync(path.join(project, entityOf(database))).filter((name) => name.endsWith('.md')), ['notes.md.md', 'users.md'], output);
    });
  }

  test('codex: 모르는 기능 이름이라는 오류에도 업데이트를 안내한다', async () => {
    const project = await createProject('codex-mysql', 'unknown-feature');
    assertOutdated('codex', await chat('codex-mysql', project, { error: 'Error: Unknown feature flag: in_app_browser' }), project);
  });

  for (const combo of ['claude-mysql', 'codex-mysql', 'gemini-mysql']) {
    test(`${combo}: 다른 이유로 실패하면 업데이트를 안내하지 않고 그 이유를 보인다`, async () => {
      const project = await createProject(combo, 'other-error');
      for (const output of [await chat(combo, project, { error: 'not logged in' }), (await runScript(combo, project, 'generate-schema.ts', { error: 'not logged in' })).output]) {
        assert.match(output, /not logged in/);
        assert.equal(output.includes(PROVIDERS[combo.split('-')[0]].update), false, output);
      }
    });
  }
});
