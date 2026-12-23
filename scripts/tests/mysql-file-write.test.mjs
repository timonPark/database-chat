// MySQL 템플릿이 DB 서버에 파일을 쓰는 쿼리를 DB 로 보내지 않는지 본다.
// MySQL 대신 받은 쿼리를 적는 가짜 서버를 쓴다. npm 이 필요하고 Docker 는 필요 없다.
// 돌리기 (저장소 루트에서): node --test scripts/tests/mysql-file-write.test.mjs
import assert from 'node:assert/strict';
import { exec, spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const TEMPLATES = [
  'windows/claude-mysql', 'windows/codex-mysql', 'windows/gemini-mysql',
  'mac/claude-mysql', 'mac/codex-mysql', 'mac/gemini-mysql',
];
// WITH 를 허용하지 않는 템플릿
const WITHOUT_CTE = new Set(['windows/gemini-mysql', 'mac/claude-mysql', 'mac/codex-mysql', 'mac/gemini-mysql']);
const FILE_WRITES = [
  "SELECT 1 INTO OUTFILE '/tmp/probe'",
  "SELECT 1 INTO DUMPFILE '/tmp/probe'",
  "select 1 into outfile '/tmp/probe'",
  "SELECT 1 INTO\n  \t OUTFILE '/tmp/probe'",
  "SELECT 1 into   dumpfile '/tmp/probe'",
  // MySQL 은 숫자 바로 뒤에 붙은 INTO 도 따로 읽는다
  "SELECT 1.0INTO OUTFILE '/tmp/probe'",
  "SELECT 1.0INTO DUMPFILE '/tmp/probe'",
  "EXPLAIN LOAD DATA INFILE '/tmp/probe' INTO TABLE item",
  "explain load\n data infile '/tmp/probe' into table item",
];
// 허용한 말로 시작하지 않아, 금지 키워드보다 먼저 거절된다
const LOAD_DATA = "LOAD DATA INFILE '/tmp/probe' INTO TABLE item";
const READ = 'SELECT 1 AS n LIMIT 1';
const CTE_READ = 'WITH t AS (SELECT 1 AS n) SELECT n FROM t LIMIT 1';
const CTE_FILE_WRITE = "WITH t AS (SELECT 1 AS n) SELECT n FROM t INTO OUTFILE '/tmp/probe'";
const BLOCKED_KEYWORD = /허용되지 않는 SQL 키워드/;
const NOT_ALLOWED_START = /쿼리만 허용됩니다/;
// 셸에 같은 이름의 변수가 있으면 .env 보다 먼저 쓰이므로 뺀다.
const SHELL_ENV = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^(DB_|PORT$)/.test(key)));
const received = []; // 가짜 MySQL 이 받은 쿼리를 모은다. dbQuery 가 보내기 전에 비운다
const servers = {}; // 띄운 서버를 모아 두었다가 끝나면 끈다
let work;
let fakeMysql;

async function install(template) {
  const project = path.join(work, template);
  fs.cpSync(path.join(ROOT, 'templates', template), project, {
    recursive: true, filter: (source) => path.basename(source) !== 'node_modules',
  });
  await promisify(exec)('npm install --no-audit --no-fund --no-package-lock', { cwd: project });
}

// 서버 쪽에서는 mysql2 가 명령마다 패킷 순번을 되돌리지 않아, 그대로 두면 순번이 틀렸다는 경고가 나온다.
function resetSequence(connection) {
  connection._resetSequenceId();
}

function answer(connection, sql) {
  received.push(sql);
  connection.writeTextResult([{ n: 1 }], [{
    catalog: 'def', schema: '', table: '', orgTable: '', name: 'n', orgName: '',
    characterSet: 63, columnLength: 1, columnType: 8, flags: 0, decimals: 0,
  }]);
  resetSequence(connection);
}

async function startFakeMysql() {
  const mysql = createRequire(path.join(work, TEMPLATES[0], 'package.json'))('mysql2');
  fakeMysql = mysql.createServer();
  fakeMysql.on('connection', (connection) => {
    connection.on('error', () => {}); // 서버를 끄면 연결이 끊기는 것이 정상이다
    connection.on('query', (sql) => answer(connection, sql));
    connection.serverHandshake({
      protocolVersion: 10, serverVersion: '8.0.0', connectionId: 1, statusFlags: 2, characterSet: 45,
      capabilityFlags: 0xffffff, authCallback: (_params, done) => { done(null); resetSequence(connection); },
    });
  });
  fakeMysql.listen(0, '127.0.0.1');
  await once(fakeMysql._server, 'listening');
  return fakeMysql._server.address().port;
}

async function freePort() {
  const probe = net.createServer().listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const { port } = probe.address();
  probe.close();
  await once(probe, 'close');
  return port;
}

async function startServer(template, mysqlPort) {
  const port = await freePort();
  const child = spawn(process.execPath, ['--import', 'tsx', 'server.ts'], {
    cwd: path.join(work, template),
    env: {
      ...SHELL_ENV, PORT: String(port), DB_HOST: '127.0.0.1', DB_PORT: String(mysqlPort),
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
  received.length = 0;
  const response = await fetch(`http://127.0.0.1:${servers[template].port}/db-query`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ sql }),
  });
  return { status: response.status, body: await response.json(), reachedDb: [...received] };
}

before(async () => {
  work = fs.mkdtempSync(path.join(os.tmpdir(), 'mysql-file-write-'));
  await Promise.all(TEMPLATES.map(install));
  const mysqlPort = await startFakeMysql();
  for (const template of TEMPLATES) await startServer(template, mysqlPort);
}, { timeout: 180_000 });

after(async () => {
  for (const { child } of Object.values(servers)) {
    if (child.exitCode === null && child.kill()) await once(child, 'exit');
  }
  fakeMysql?._server.close();
  fs.rmSync(work, { recursive: true, force: true, maxRetries: 5 });
});

function testRejected(template, sql, error) {
  test(`${template}: DB 로 보내지 않고 거절한다: ${JSON.stringify(sql)}`, async () => {
    const { status, body, reachedDb } = await dbQuery(template, sql);
    assert.deepEqual(reachedDb, []);
    assert.equal(status, 400);
    assert.match(body.error, error);
  });
}

function testRead(template, sql) {
  test(`${template}: 조회는 그대로 실행한다: ${sql}`, async () => {
    const { status, body, reachedDb } = await dbQuery(template, sql);
    assert.deepEqual(reachedDb, [sql]);
    assert.equal(status, 200);
    assert.deepEqual(body.data, [{ n: 1 }]);
  });
}

for (const template of TEMPLATES) {
  for (const sql of FILE_WRITES) testRejected(template, sql, BLOCKED_KEYWORD);
  testRejected(template, LOAD_DATA, NOT_ALLOWED_START);
  testRead(template, READ);
  if (WITHOUT_CTE.has(template)) {
    testRejected(template, CTE_FILE_WRITE, NOT_ALLOWED_START);
    testRejected(template, CTE_READ, NOT_ALLOWED_START);
  } else {
    testRejected(template, CTE_FILE_WRITE, BLOCKED_KEYWORD);
    testRead(template, CTE_READ);
  }
}
