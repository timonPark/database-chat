// MongoDB 템플릿이 비밀번호로 보이는 필드를 조회 결과, 엑셀, 결과 열 목록, 시스템 프롬프트에 내보내지 않는지 본다.
// mongodb 패키지는 정해진 문서를 주는 가짜로, LLM CLI 는 정해진 답을 주는 가짜로 바꾼다. npm 이 필요하고 DB 는 필요 없다.
// 돌리기 (저장소 루트에서, npm ci 뒤): node --test scripts/tests/mongo-sensitive-fields.test.mjs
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
const TEMPLATES = ['mac/claude-mongodb', 'mac/codex-mongodb', 'mac/gemini-mongodb'];
const SENSITIVE = [
  'password', 'passHash', 'passwordHash', 'user_password', 'PASSWD', 'pass_hash',
  'client_secret', 'clientSecret', 'userPwd', 'pwd',
];
const VISIBLE = ['name', 'secretary', 'passport', 'pass.hash']; // pass 문서 안의 hash 는 값도 나온다
const LEAK = 'leaked-value';
const OID = '64b000000000000000000001';

const secrets = Object.fromEntries(SENSITIVE.map((key) => [key, LEAK]));
const DOCS = [{
  _id: { $oid: OID }, name: 'kim', secretary: 'lee', passport: 'M1', pass: { hash: 'h' }, joined: { $date: '2026-01-02T03:04:05.000Z' },
  price: { $numberDecimal: '12.30' }, ...secrets,
  user: { ...secrets, nick: 'k', deep: { ...secrets, level: 2 } },
  accounts: [{ ...secrets, site: 'a' }, [{ ...secrets, site: 'b' }]],
  // 드라이버가 일반 객체가 아닌 DBRef, Code 로 주는 문서
  team: { $ref: 'teams', $id: { $oid: OID }, ...secrets, lead: { ...secrets, level: 1 } },
  script: { $code: 'f()', $scope: { ...secrets, level: 3 } },
}];
const SAFE_DOC = {
  _id: OID, name: 'kim', secretary: 'lee', passport: 'M1', pass: { hash: 'h' }, joined: '2026-01-02T03:04:05.000Z',
  price: { $numberDecimal: '12.30' },
  user: { nick: 'k', deep: { level: 2 } },
  accounts: [{ site: 'a' }, [{ site: 'b' }]],
  team: { $ref: 'teams', $id: OID, lead: { level: 1 } },
  script: { code: 'f()', scope: { level: 3 } },
};
const FAKE_MONGODB = `const fs = require('node:fs');
const { EJSON, ObjectId, Decimal128, DBRef, Code } = require('bson');
const docs = () => EJSON.parse(fs.readFileSync(process.env.FAKE_DOCS, 'utf8'));
const log = (call) => fs.appendFileSync(process.env.FAKE_DB_LOG, JSON.stringify(call) + '\\n');
const cursorOf = (rows) => ({ maxTimeMS() { return this; }, sort() { return this; }, limit() { return this; }, toArray: async () => rows });
const collection = () => ({
  countDocuments: async () => docs().length,
  find: (filter, options) => { log(options.projection); return cursorOf(docs()); },
  aggregate: (pipeline) => cursorOf('$count' in pipeline.at(-1) ? [{ total: docs().length }] : docs()),
});
exports.ObjectId = ObjectId;
exports.Decimal128 = Decimal128;
exports.DBRef = DBRef;
exports.Code = Code;
exports.MongoClient = class { async connect() { return this; } async close() {} db() { return { collection, command: async () => ({ ok: 1 }) }; } };
`;
// 세 CLI 의 답하는 방법을 모두 흉내 낸다. 받은 인자(시스템 프롬프트 포함)를 적는다.
const FAKE_CLI = `#!/usr/bin/env node
const fs = require('node:fs');
const args = process.argv.slice(2);
if (args.includes('--version')) process.exit(0);
fs.writeFileSync(process.env.FAKE_CLI_LOG, args.join('\\n'));
const answer = fs.readFileSync(process.env.FAKE_ANSWER, 'utf8');
const output = args.indexOf('--output-last-message');
if (output >= 0) fs.writeFileSync(args[output + 1], answer);
else if (process.argv[1].endsWith('agy')) console.log(JSON.stringify({ event: 'result', result: { status: 'SUCCESS', response: answer } }));
else console.log(JSON.stringify({ type: 'result', subtype: 'success', result: answer }));
`;
const SHELL_ENV = Object.fromEntries(
  Object.entries(process.env).filter(([key]) => !/^(DB_|PORT$|CODEX_CLI_PATH$|AGY_CLI_PATH$)/.test(key)),
);
const servers = {}; // 띄운 서버를 모아 두었다가 끝나면 끈다
let work;

const fileOf = (template, name) => path.join(work, template, name);

function writeSchemaIndex(project) {
  const nested = SENSITIVE.map((key) => `user.${key}`);
  const rows = [...VISIBLE, ...SENSITIVE, ...nested, 'user.nick'].map((key) => `| \`${key}\` | String | ${key} |`);
  fs.writeFileSync(path.join(project, 'collections/members.md'), `# members\n\n## 필드 목록\n\n| 필드 | 타입 | 설명 |\n|---|---|---|\n${rows.join('\n')}\n`);
  fs.writeFileSync(path.join(project, 'collection-mapping.md'), '| `members` | 회원 | `name` | 회원 |\n');
}

function writeFakeClis() {
  const bin = path.join(work, 'bin');
  fs.mkdirSync(bin);
  for (const name of ['claude', 'codex', 'agy']) fs.writeFileSync(path.join(bin, name), FAKE_CLI, { mode: 0o755 });
}

async function install(template) {
  const project = path.join(work, template);
  fs.cpSync(path.join(ROOT, 'templates', template), project, {
    recursive: true, filter: (source) => path.basename(source) !== 'node_modules',
  });
  await promisify(exec)('npm install --no-audit --no-fund --no-package-lock', { cwd: project });
  const fake = path.join(project, 'node_modules/mongodb');
  fs.rmSync(fake, { recursive: true });
  fs.mkdirSync(fake);
  fs.writeFileSync(path.join(fake, 'index.js'), FAKE_MONGODB);
  writeSchemaIndex(project);
}

async function freePort() {
  const probe = net.createServer().listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const { port } = probe.address();
  probe.close();
  await once(probe, 'close');
  return port;
}

function serverEnv(template, port) {
  return {
    ...SHELL_ENV, PATH: `${path.join(work, 'bin')}${path.delimiter}${process.env.PATH}`, PORT: String(port),
    DB_HOST: '127.0.0.1', DB_PORT: '1', DB_DATABASE: 'probe', DB_USER_NAME: 'probe', DB_USER_PASSWORD: 'probe',
    FAKE_DOCS: fileOf(template, 'fake-docs.json'), FAKE_DB_LOG: fileOf(template, 'fake-db.log'),
    FAKE_ANSWER: fileOf(template, 'fake-answer.json'), FAKE_CLI_LOG: fileOf(template, 'fake-cli.log'),
  };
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

async function startServer(template) {
  const port = await freePort();
  const child = spawn(process.execPath, ['--import', 'tsx', 'server.ts'], {
    cwd: path.join(work, template), env: serverEnv(template, port),
  });
  servers[template] = { child, port };
  await waitForStart(child);
}

const request = (template, url, body) => fetch(`http://127.0.0.1:${servers[template].port}${url}`, {
  method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body),
});
const postJson = async (template, url, body) => (await request(template, url, body)).json();
const setDocs = (template, docs) => fs.writeFileSync(fileOf(template, 'fake-docs.json'), JSON.stringify(docs));

// 채팅 응답(SSE)에서 조회 결과 이벤트의 내용만 꺼낸다
async function chatResult(template, answer) {
  fs.writeFileSync(fileOf(template, 'fake-answer.json'), JSON.stringify(answer));
  const text = await (await request(template, '/chat', { message: '회원 보여줘' })).text();
  const events = text.split('\n').filter((line) => line.startsWith('data: {')).map((line) => JSON.parse(line.slice(6)));
  const result = events.find((event) => event.type === 'result-data');
  assert.ok(result, text);
  return result.data;
}

function assertSafe(body) {
  assert.equal(body.count, 1);
  assert.deepEqual(body.data, [SAFE_DOC]);
  assert.ok(!JSON.stringify(body).includes(LEAK));
  const shown = body.columns.map((column) => column.key);
  for (const key of SENSITIVE) assert.ok(!shown.some((name) => name.split('.').includes(key)), `결과 열에 ${key}`);
  for (const key of VISIBLE) assert.ok(shown.includes(key.split('.')[0]), `결과 열에 ${key} 가 없다`);
}

before(async () => {
  work = fs.mkdtempSync(path.join(os.tmpdir(), 'mongo-sensitive-'));
  writeFakeClis();
  await Promise.all(TEMPLATES.map(install));
  for (const template of TEMPLATES) await startServer(template);
}, { timeout: 180_000 });

after(async () => {
  for (const { child } of Object.values(servers)) {
    if (child.exitCode === null && child.kill()) await once(child, 'exit');
  }
  fs.rmSync(work, { recursive: true, force: true, maxRetries: 5 });
});

const QUERY = { kind: 'query', collection: 'members' };
const AGGREGATE = { kind: 'aggregate', collection: 'members', pipeline: [{ $match: {} }] };

for (const template of TEMPLATES) {
  test(`${template}: 찾기와 집계 결과에서 숨긴다`, async () => {
    setDocs(template, DOCS);
    assertSafe(await postJson(template, '/db-query', QUERY));
    assertSafe(await postJson(template, '/db-aggregate', AGGREGATE));
  });

  test(`${template}: 채팅 결과에서 숨긴다`, async () => {
    setDocs(template, DOCS);
    assertSafe(await chatResult(template, QUERY));
    assertSafe(await chatResult(template, AGGREGATE));
  });

  test(`${template}: 엑셀에서 숨긴다`, async () => {
    setDocs(template, DOCS);
    const XLSX = createRequire(fileOf(template, 'server.ts'))('xlsx');
    const session = await postJson(template, '/sessions', { title: 't' });
    for (const [url, query] of [['/db-query', QUERY], ['/db-aggregate', AGGREGATE]]) {
      await postJson(template, url, { ...query, requestId: url });
      const raw = await postJson(template, '/db-export', { requestId: url });
      assert.deepEqual(raw.data, [SAFE_DOC]);
      const saved = await postJson(template, '/db-export', { requestId: url, sessionId: session.id });
      assert.ok(saved.downloadUrl, JSON.stringify(saved));
      const file = Buffer.from(await (await request(template, saved.downloadUrl)).arrayBuffer());
      const sheet = XLSX.utils.sheet_to_json(Object.values(XLSX.read(file).Sheets)[0]);
      assert.equal(sheet.length, 1);
      assert.equal(sheet[0].secretary, 'lee');
      assert.ok(!JSON.stringify(sheet).includes(LEAK));
      assert.deepEqual(Object.keys(sheet[0]).filter((key) => SENSITIVE.includes(key)), []);
    }
  });

  test(`${template}: 결과가 없을 때의 열 목록에서도 숨긴다`, async () => {
    setDocs(template, []);
    const { columns } = await postJson(template, '/db-query', QUERY);
    assert.deepEqual(columns.map((column) => column.key), [...VISIBLE, 'user.nick']);
  });

  test(`${template}: 시스템 프롬프트의 필드 목록에서 뺀다`, async () => {
    setDocs(template, DOCS);
    await chatResult(template, QUERY);
    const prompt = fs.readFileSync(fileOf(template, 'fake-cli.log'), 'utf8');
    assert.ok(prompt.includes(`\nmembers | ${[...VISIBLE, 'user.nick'].join(', ')}\n`), prompt);
    assert.match(prompt, /password · passwd · passhash 가 들어 있거나 pwd · secret 이 따로 떨어진 낱말로 있는 필드/);
  });

  // MongoDB 는 포함과 제외를 섞은 projection 을 거절한다
  test(`${template}: 포함 projection 에 민감 필드 제외가 섞여도 조회한다`, async () => {
    setDocs(template, DOCS);
    fs.writeFileSync(fileOf(template, 'fake-db.log'), '');
    await postJson(template, '/db-query', { ...QUERY, projection: { name: 1, password: 0, 'user.passwordHash': 0 } });
    assert.deepEqual(JSON.parse(fs.readFileSync(fileOf(template, 'fake-db.log'), 'utf8')), { name: 1 });
  });

  // 키를 지워 빈 projection 이 되면 요청하지 않은 필드가 모두 나온다
  test(`${template}: 민감 필드만 고른 조회가 전체 조회로 바뀌지 않는다`, async () => {
    setDocs(template, DOCS);
    fs.writeFileSync(fileOf(template, 'fake-db.log'), '');
    await postJson(template, '/db-query', { ...QUERY, projection: { passwordHash: 1 } });
    assert.deepEqual(JSON.parse(fs.readFileSync(fileOf(template, 'fake-db.log'), 'utf8')), { passwordHash: 1 });
  });
}
