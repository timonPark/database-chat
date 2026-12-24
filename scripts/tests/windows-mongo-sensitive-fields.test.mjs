// Windows 의 MongoDB 템플릿이 비밀번호로 보이는 필드를 조회 결과, 엑셀 데이터, 결과 열 목록에 내보내지 않는지 본다.
// mongodb 패키지는 정해진 문서를 주는 가짜로, LLM CLI 는 정해진 답을 주는 가짜로 바꾼다. npm 이 필요하고 DB 는 필요 없다.
// Mac 템플릿은 mongo-sensitive-fields.test.mjs 가 본다. 그쪽의 가짜 CLI 는 셔뱅 파일이라 Windows 에서 실행되지 않는다.
// 돌리기 (저장소 루트에서, npm ci 뒤): node --test scripts/tests/windows-mongo-sensitive-fields.test.mjs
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
const TEMPLATES = ['windows/claude-mongodb', 'windows/codex-mongodb', 'windows/gemini-mongodb'];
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
exports.MongoClient = class { async connect() { return this; } async close() {} db() { return { collection }; } };
`;
// 세 CLI 의 답하는 방법을 모두 흉내 낸다. 프롬프트는 claude 는 파일로, codex 는 표준 입력으로, agy 는 인자로 받는다.
const FAKE_CLI = `const fs = require('node:fs');
const args = process.argv.slice(2);
const valueOf = (option) => args[args.indexOf(option) + 1];
const answer = fs.readFileSync(process.env.FAKE_ANSWER, 'utf8');
let prompt = args.join('\\n');
if (args.includes('--system-prompt-file')) {
  prompt = fs.readFileSync(valueOf('--system-prompt-file'), 'utf8');
  console.log(JSON.stringify({ type: 'result', subtype: 'success', result: answer }));
} else if (args.includes('--output-last-message')) {
  prompt = fs.readFileSync(0, 'utf8');
  fs.writeFileSync(valueOf('--output-last-message'), answer);
} else {
  console.log(JSON.stringify({ event: 'result', result: { status: 'SUCCESS', response: answer } }));
}
fs.writeFileSync(process.env.FAKE_CLI_LOG, prompt);
`;
// 템플릿은 claude, agy 를 .exe 로만 띄우므로 가짜를 PATH 에 둘 수 없다. 서버 안에서 그 둘을 띄우는 호출만 바꾼다.
const FAKE_SPAWN = `const childProcess = require('node:child_process');
const { spawn } = childProcess;
childProcess.spawn = (command, args, options) => (/(claude|agy)(\\.exe)?$/i.test(command)
  ? spawn(process.execPath, [process.env.FAKE_CLI, ...args], options)
  : spawn(command, args, options));
require('node:module').syncBuiltinESMExports();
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

function writeFakeCli() {
  fs.writeFileSync(path.join(work, 'fake-cli.js'), FAKE_CLI);
  fs.writeFileSync(path.join(work, 'fake-spawn.js'), FAKE_SPAWN);
}

async function install(template) {
  const project = path.join(work, template);
  fs.cpSync(path.join(ROOT, 'templates', template), project, {
    recursive: true, filter: (source) => path.basename(source) !== 'node_modules',
  });
  await promisify(exec)('npm install --no-audit --no-fund --no-package-lock', { cwd: project, windowsHide: true });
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
  const cli = path.join(work, 'fake-cli.js');
  return {
    ...SHELL_ENV, PORT: String(port), FAKE_CLI: cli, CODEX_CLI_PATH: cli,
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
  const child = spawn(process.execPath, ['--require', path.join(work, 'fake-spawn.js'), '--import', 'tsx', 'server.ts'], {
    cwd: path.join(work, template), env: serverEnv(template, port), windowsHide: true,
  });
  servers[template] = { child, port };
  await waitForStart(child);
}

const post = (template, url, body) => fetch(`http://127.0.0.1:${servers[template].port}${url}`, {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
});
const postJson = async (template, url, body) => (await post(template, url, body)).json();
const setDocs = (template, docs) => fs.writeFileSync(fileOf(template, 'fake-docs.json'), JSON.stringify(docs));

// 채팅 응답(SSE)에서 조회 결과 이벤트의 내용만 꺼낸다
async function chatResult(template, answer) {
  fs.writeFileSync(fileOf(template, 'fake-answer.json'), JSON.stringify(answer));
  const text = await (await post(template, '/chat', { message: '회원 보여줘', requestId: 'chat' })).text();
  const events = text.split('\n').filter((line) => line.startsWith('data: {')).map((line) => JSON.parse(line.slice(6)));
  const result = events.find((event) => event.type === 'result-data');
  assert.ok(result, text);
  return result.data;
}

async function sentProjection(template, projection) {
  fs.writeFileSync(fileOf(template, 'fake-db.log'), '');
  await postJson(template, '/db-query', { collection: 'members', projection });
  return JSON.parse(fs.readFileSync(fileOf(template, 'fake-db.log'), 'utf8'));
}

function assertSafe(body) {
  assert.equal(body.count, 1);
  assert.deepEqual(body.data, [SAFE_DOC]);
  assert.ok(!JSON.stringify(body).includes(LEAK));
  const shown = body.columns.flatMap((column) => column.key.split('.'));
  for (const key of SENSITIVE) assert.ok(!shown.includes(key), `결과 열에 ${key}`);
  for (const key of VISIBLE) assert.ok(shown.includes(key.split('.')[0]), `결과 열에 ${key} 가 없다`);
}

before(async () => {
  work = fs.mkdtempSync(path.join(os.tmpdir(), 'windows-mongo-sensitive-'));
  writeFakeCli();
  await Promise.all(TEMPLATES.map(install));
  await Promise.all(TEMPLATES.map(startServer));
}, { timeout: 180_000 });

after(async () => {
  for (const { child } of Object.values(servers)) {
    if (child.exitCode === null && child.kill()) await once(child, 'exit');
  }
  fs.rmSync(work, { recursive: true, force: true, maxRetries: 5 });
});

const QUERY = { kind: 'query', collection: 'members' };
const AGGREGATE = { kind: 'aggregate', collection: 'members', pipeline: [{ $match: {} }] };
// 붙인 문서의 필드는 결과 열이 user.nick 처럼 펼쳐진다
const JOIN = {
  ...AGGREGATE,
  pipeline: [{ $lookup: { from: 'members', localField: 'a', foreignField: 'b', as: 'user' } }, { $unwind: '$user' }],
};

for (const template of TEMPLATES) {
  test(`${template}: 찾기와 집계 결과에서 숨긴다`, async () => {
    setDocs(template, DOCS);
    assertSafe(await postJson(template, '/db-query', QUERY));
    assertSafe(await postJson(template, '/db-aggregate', AGGREGATE));
    const joined = await postJson(template, '/db-aggregate', JOIN);
    assertSafe(joined);
    assert.ok(joined.columns.some((column) => column.key === 'user.nick'), '붙인 문서의 열이 펼쳐지지 않았다');
  });

  test(`${template}: 채팅 결과와 그 엑셀 데이터에서 숨긴다`, async () => {
    setDocs(template, DOCS);
    for (const answer of [QUERY, AGGREGATE]) {
      assertSafe(await chatResult(template, answer));
      assert.deepEqual((await postJson(template, '/db-export', { requestId: 'chat' })).data, [SAFE_DOC]);
    }
  });

  // 엑셀 파일은 브라우저가 이 응답으로 만든다
  test(`${template}: 엑셀 데이터에서 숨긴다`, async () => {
    setDocs(template, DOCS);
    for (const [url, query] of [['/db-query', QUERY], ['/db-aggregate', AGGREGATE]]) {
      await postJson(template, url, { ...query, requestId: url });
      const { count, data } = await postJson(template, '/db-export', { requestId: url });
      assert.equal(count, 1);
      assert.deepEqual(data, [SAFE_DOC]);
    }
  });

  test(`${template}: 결과가 없을 때의 열 목록에서도 숨긴다`, async () => {
    setDocs(template, []);
    const { columns } = await postJson(template, '/db-query', QUERY);
    assert.deepEqual(columns.map((column) => column.key), [...VISIBLE, 'user.nick']);
  });

  test(`${template}: 시스템 프롬프트의 제외 안내가 판정 기준과 같다`, async () => {
    setDocs(template, DOCS);
    await chatResult(template, QUERY);
    const prompt = fs.readFileSync(fileOf(template, 'fake-cli.log'), 'utf8');
    assert.match(prompt, /password · passwd · passhash 가 들어 있거나 pwd · secret 이 따로 떨어진 낱말로 있는 필드/);
  });

  // MongoDB 는 포함과 제외를 섞은 projection 을 거절한다
  test(`${template}: 포함 projection 에 민감 필드 제외가 섞여도 조회한다`, async () => {
    setDocs(template, DOCS);
    const projection = { name: 1, password: 0, 'user.passwordHash': 0 };
    assert.deepEqual(await sentProjection(template, projection), { name: 1 });
  });

  test(`${template}: 중첩 객체로 적은 포함 projection 에 민감 필드 제외가 섞여도 조회한다`, async () => {
    setDocs(template, DOCS);
    const projection = { user: { nick: 1 }, password: 0 };
    assert.deepEqual(await sentProjection(template, projection), { user: { nick: 1 } });
  });

  // _id 는 제외 projection 에도 1 로 적을 수 있다. 민감 필드 제외만 지우면 _id 만 나온다
  test(`${template}: _id 와 민감 필드 제외만 있으면 나머지 필드가 그대로 나온다`, async () => {
    const projection = { _id: 1, passwordHash: 0 };
    setDocs(template, DOCS);
    assert.deepEqual(await sentProjection(template, projection), {});
    const sliced = { accounts: { $slice: 1 } };
    assert.deepEqual(await sentProjection(template, { ...projection, ...sliced }), sliced);
    setDocs(template, []);
    const { columns } = await postJson(template, '/db-query', { ...QUERY, projection });
    assert.deepEqual(columns.map((column) => column.key), [...VISIBLE, 'user.nick']);
  });

  // 키를 지워 빈 projection 이 되면 요청하지 않은 필드가 모두 나온다
  test(`${template}: 민감 필드만 고른 조회가 전체 조회로 바뀌지 않는다`, async () => {
    setDocs(template, DOCS);
    assert.deepEqual(await sentProjection(template, { passwordHash: 1 }), { passwordHash: 1 });
  });
}
