// PostgreSQL, MSSQL 템플릿이 테이블을 만드는 SELECT INTO 와, 금지 키워드를 피해 가는 쓰기를 DB 로 보내지 않는지 본다.
// DB 패키지(pg, mssql)를 받은 쿼리를 파일에 적는 가짜로 바꾼다. npm 이 필요하고 DB 는 필요 없다.
// 돌리기 (저장소 루트에서): node --test scripts/tests/select-into.test.mjs
import assert from 'node:assert/strict';
import { exec, spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const TEMPLATES = [
  'windows/claude-postgresql', 'windows/codex-postgresql', 'windows/gemini-postgresql',
  'windows/claude-mssql', 'windows/codex-mssql', 'windows/gemini-mssql',
  'mac/claude-postgresql', 'mac/codex-postgresql', 'mac/gemini-postgresql',
  'mac/claude-mssql', 'mac/codex-mssql', 'mac/gemini-mssql',
];
const TABLE_WRITES = [
  'SELECT * INTO new_t FROM item',
  'select * into new_t from item',
  'SELECT *\nINTO\n\tnew_t\nFROM item',
  'WITH x AS (SELECT 1 AS n) SELECT * INTO new_t FROM x',
  // 숫자 바로 뒤에 붙은 INTO 를 따로 읽는 DB 가 있다
  'SELECT 1INTO new_t',
  'SELECT 1.0INTO new_t',
  'SELECT 0x1FINTO new_t',
];
const WRITES_OF = {
  postgresql: [
    'SELECT * INTO TEMP new_t FROM item', 'SELECT * INTO "new_t" FROM item', 'EXPLAIN ANALYZE SELECT * INTO new_t FROM item',
    "SELECT 1; COPY item\nFROM '/tmp/probe'", "SELECT 1; COPY(SELECT 1)TO '/tmp/probe'",
  ],
  mssql: [
    'SELECT * INTO #new_t FROM item', 'SELECT * INTO [new_t] FROM item', 'SELECT * INTO[new_t]FROM item',
    // T-SQL 은 세미콜론 없이 문장을 이어 쓸 수 있다
    'SELECT 1DELETE FROM item', 'SELECT 1DROP TABLE item', 'SELECT 1UPDATE item SET n = 1',
  ],
};
const READS = [
  'SELECT 1 AS n LIMIT 1',
  'WITH t AS (SELECT 1 AS n) SELECT n FROM t LIMIT 1',
  'SELECT pinto, into_date, step2into FROM item LIMIT 1',
];
const FAKE_LOG = "const log = (sql) => require('node:fs').appendFileSync(process.env.FAKE_DB_LOG, JSON.stringify(sql) + '\\n');\n";
const FAKE_PACKAGES = {
  postgresql: ['pg', `${FAKE_LOG}
const query = async (sql) => { if (!sql.startsWith('SET LOCAL ')) log(sql); return { rows: [{ n: 1 }] }; };
exports.Pool = class { async connect() { return { query, release() {} }; } async end() {} };
`],
  mssql: ['mssql', `${FAKE_LOG}
const query = async (sql) => { log(sql); return { columns: [[{ name: 'n' }]], recordset: [[1]] }; };
module.exports = { connect: async () => ({ request: () => ({ query }), close: async () => {} }) };
`],
};
// 셸에 같은 이름의 변수가 있으면 .env 보다 먼저 쓰이므로 뺀다.
const SHELL_ENV = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^(DB_|PORT$)/.test(key)));
const servers = {}; // 띄운 서버를 모아 두었다가 끝나면 끈다
let work;

const dbOf = (template) => template.split('-')[1];
const logOf = (template) => path.join(work, template, 'fake-db.log');

async function install(template) {
  const project = path.join(work, template);
  fs.cpSync(path.join(ROOT, 'templates', template), project, {
    recursive: true, filter: (source) => path.basename(source) !== 'node_modules',
  });
  await promisify(exec)('npm install --no-audit --no-fund --no-package-lock', { cwd: project });
  const [name, code] = FAKE_PACKAGES[dbOf(template)];
  const fake = path.join(project, 'node_modules', name);
  fs.rmSync(fake, { recursive: true });
  fs.mkdirSync(fake);
  fs.writeFileSync(path.join(fake, 'index.js'), code);
}

async function freePort() {
  const probe = net.createServer().listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const { port } = probe.address();
  probe.close();
  await once(probe, 'close');
  return port;
}

async function startServer(template) {
  const port = await freePort();
  const child = spawn(process.execPath, ['--import', 'tsx', 'server.ts'], {
    cwd: path.join(work, template),
    env: {
      ...SHELL_ENV, FAKE_DB_LOG: logOf(template), PORT: String(port), DB_HOST: '127.0.0.1', DB_PORT: '1',
      DB_DATABASE: 'probe', DB_USER_NAME: 'probe', DB_USER_PASSWORD: 'probe',
    },
  });
  servers[template] = { child, port };
  await waitForStart(child);
}

function waitForStart(child) {
  return new Promise((resolve, reject) => {
    let output = '';
    const collect = (chunk) => {
      output += chunk;
      if (output.includes('서버 실행 중')) resolve();
    };
    child.stdout.on('data', collect);
    child.stderr.on('data', collect);
    child.on('exit', (code) => reject(new Error(`서버가 뜨지 않고 끝났다 (${code}): ${output}`)));
  });
}

async function dbQuery(template, sql) {
  fs.writeFileSync(logOf(template), '');
  const response = await fetch(`http://127.0.0.1:${servers[template].port}/db-query`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ sql }),
  });
  const body = await response.json();
  const reachedDb = fs.readFileSync(logOf(template), 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line));
  return { status: response.status, body, reachedDb };
}

before(async () => {
  work = fs.mkdtempSync(path.join(os.tmpdir(), 'select-into-'));
  await Promise.all(TEMPLATES.map(install));
  for (const template of TEMPLATES) await startServer(template);
}, { timeout: 300_000 });

after(async () => {
  for (const { child } of Object.values(servers)) {
    if (child.exitCode === null && child.kill()) await once(child, 'exit');
  }
  fs.rmSync(work, { recursive: true, force: true, maxRetries: 5 });
});

for (const template of TEMPLATES) {
  for (const sql of [...TABLE_WRITES, ...WRITES_OF[dbOf(template)]]) {
    test(`${template}: DB 로 보내지 않고 거절한다: ${JSON.stringify(sql)}`, async () => {
      const { status, body, reachedDb } = await dbQuery(template, sql);
      assert.deepEqual(reachedDb, []);
      assert.equal(status, 400);
      assert.match(body.error, /허용되지 않는 SQL 키워드/);
    });
  }

  for (const sql of READS) {
    test(`${template}: 조회는 그대로 실행한다: ${sql}`, async () => {
      const { status, body, reachedDb } = await dbQuery(template, sql);
      assert.deepEqual(reachedDb, [sql]);
      assert.equal(status, 200);
      assert.deepEqual(body.data, [{ n: 1 }]);
    });
  }
}
