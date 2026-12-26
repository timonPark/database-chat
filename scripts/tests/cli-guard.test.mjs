// Mac 의 codex · gemini 앱이 LLM CLI 의 도구를 막는 인자를 주는지, CLI 가 실패하면 업데이트를 안내하고 멈추는지 본다 (#358).
// 진짜 스캐폴더로 만들고, 받은 인자를 적는 가짜 CLI 를 쓴다. 진짜 CLI 가 파일을 못 읽는지는 확인하지 못한다.
// 돌리기 (저장소 루트에서, npm ci 뒤): node --test scripts/tests/cli-guard.test.mjs
// 스키마 스크립트가 /tmp/_schema_* 를 쓰고 지우므로 진짜 `npm run schema` 와 동시에 돌리지 않는다.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { tsImport } from 'tsx/esm/api';

const TESTS = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(TESTS, '../..');
const DATABASES = ['mongodb', 'mysql', 'postgresql', 'oracle', 'mssql'];
const SKIP = process.platform === 'win32' && 'Mac 용 앱의 bash 스크립트를 돌린다';
const WORK = fs.mkdtempSync(path.join(os.tmpdir(), 'cli-guard-'));
after(() => fs.rmSync(WORK, { recursive: true }));

// 받은 인자를 적고, 파일 이름을 받았으면 거기에, 아니면 표준 출력에 답한다. OLD_CLI 면 모르는 옵션으로 실패한 척한다
const FAKE_CLI = `#!/usr/bin/env node
const fs = require('fs');
const args = process.argv.slice(2);
if (args[0] === '--version' || args[0] === 'models') process.exit(0);
fs.appendFileSync(process.env.CALLS, JSON.stringify(args) + '\\n');
if (process.env.OLD_CLI) { console.error('FAKE unknown option'); process.exit(2); }
const details = { [process.env.ENTITY_KEY ?? 'orders']: '# orders' };
const text = process.env.ANSWER ?? JSON.stringify({ tables: details, collections: details, index: '# i', mapping: "# m" });
const out = args.indexOf('--output-last-message');
if (out >= 0) fs.writeFileSync(args[out + 1], text); else console.log(text);
`;
// 스키마를 뽑는 대신 정해 둔 한 줄을 주고, 나머지는 루트의 tsx 로 돌린다
const FAKE_NPX = `#!/bin/sh
case "$*" in *extract-schema*) printf "[TABLE] \${ENTITY:-orders} | 1\\n[COLLECTION] \${ENTITY:-orders} | 1\\n" ;; *) shift 2; exec "${ROOT}/node_modules/.bin/tsx" "$@" ;; esac
`;

const BIN = path.join(WORK, 'bin');
fs.mkdirSync(BIN);
for (const [name, body] of Object.entries({ codex: FAKE_CLI, agy: FAKE_CLI, npx: FAKE_NPX })) {
  fs.writeFileSync(path.join(BIN, name), body, { mode: 0o755 });
}

function scaffold(provider, database) {
  const dir = fs.mkdtempSync(path.join(WORK, `${provider}-${database}-`));
  const load = ['tsx', pathToFileURL(path.join(TESTS, 'scaffold-answers.mjs')).href].flatMap((name) => ['--import', name]);
  const env = { ...process.env, SCAFFOLD: JSON.stringify({ platform: 'darwin', answers: [provider, database, 'existing', 'npm'] }) };
  execFileSync(process.execPath, [...load, 'src/index.ts', dir], { cwd: ROOT, env });
  prepareProject(dir);
  return dir;
}

// 패키지를 설치하지 않으므로 dotenv 의 대역을 둔다
function prepareProject(dir) {
  const dotenv = path.join(dir, 'node_modules/dotenv');
  fs.mkdirSync(dotenv, { recursive: true });
  fs.writeFileSync(path.join(dotenv, 'package.json'), '{"name":"dotenv","exports":{"./config":"./config.js"}}');
  fs.writeFileSync(path.join(dotenv, 'config.js'), "process.loadEnvFile('.env');");
  fs.writeFileSync(path.join(dir, '.env'), 'DB_DATABASE=fake\nDB_SERVICE_NAME=fake\n');
}

function run(dir, command, env = {}) {
  const calls = path.join(dir, 'calls');
  fs.rmSync(calls, { force: true });
  const kept = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^(CODEX|AGY|GEMINI)_/.test(key)));
  const result = spawnSync(command[0], command.slice(1), {
    cwd: dir, encoding: 'utf8', input: '1\n1\n', timeout: 30000,
    env: { ...kept, PATH: `${BIN}:${process.env.PATH}`, NVM_DIR: WORK, CALLS: calls, ...env },
  });
  const args = fs.existsSync(calls) ? fs.readFileSync(calls, 'utf8').trim().split('\n').map((line) => JSON.parse(line)) : [];
  return { code: result.status, output: result.stdout + result.stderr, args };
}

const includesInOrder = (args, part) => args.some((_, start) => part.every((value, index) => args[start + index] === value));
const batchDirs = () => fs.readdirSync('/tmp').filter((name) => name.startsWith('_schema_batches'));
const SCHEMA = ['bash', 'scripts/generate-schema.sh'];
const tsx = (script) => [path.join(ROOT, 'node_modules/.bin/tsx'), script];

const PROVIDERS = {
  codex: { guard: 'CODEX_GUARD_ARGS', hint: /codex update/ },
  gemini: { guard: 'AGY_GUARD_ARGS', hint: /agy update/ },
};
// 스크립트, LLM 의 응답, 저장될 파일
const MONGODB_SCRIPTS = [
  ['generate-index', '<<<INDEX_MD>>>\n# `orders` i\n<<<END_INDEX_MD>>>\n<<<MAPPING_MD>>>\n# `orders` m\n<<<END_MAPPING_MD>>>',
    { 'index.md': '# `orders` i\n', 'collection-mapping.md': '# `orders` m\n' }],
  ['generate-erd', '<<<ERD_MMD>>>\nerDiagram\n  orders {\n  }\n<<<END_ERD_MMD>>>', { 'erd.mmd': 'erDiagram\n  orders {\n  }\n' }],
];
const guardOf = (provider) => tsImport(`../../templates/shared/mac/${provider}/scripts/cli-guard.ts`, import.meta.url);

test('codex: 읽기 전용 샌드박스에서 셸과 다른 도구를 끄고 사용자 설정을 쓰지 않는다', { skip: SKIP }, async () => {
  const { CODEX_GUARD_ARGS: args } = await guardOf('codex');
  assert.ok(includesInOrder(args, ['--sandbox', 'read-only']));
  assert.ok(args.includes('--ignore-user-config'));
  for (const feature of ['shell_tool', 'view_image']) assert.ok(includesInOrder(args, ['--disable', feature]));
});

test('gemini: 모든 도구를 거부하고 자동 승인을 켜지 않는다', { skip: SKIP }, async () => {
  const { AGY_GUARD_ARGS: args } = await guardOf('gemini');
  const { permissions } = JSON.parse(args[args.indexOf('--settings') + 1]);
  assert.deepEqual(permissions.deny, ['read_file(*)', 'write_file(*)', 'command(*)', 'read_url(*)', 'execute_url(*)', 'download_url(*)', 'mcp(*)']);
  assert.ok(args.includes('--sandbox'));
});

for (const [provider, { guard, hint }] of Object.entries(PROVIDERS)) {
  for (const database of DATABASES) {
    const scriptCalls = database === 'mongodb' ? 1 : 2;

    // 서버는 DB 가 있어야 떠서 코드로 본다
    test(`${provider}-${database}: 서버의 두 호출이 막는 인자를 쓴다`, { skip: SKIP }, () => {
      const server = fs.readFileSync(path.join(scaffold(provider, database), 'server.ts'), 'utf8');
      assert.equal(server.split(`...${guard},`).length - 1, 2);
      assert.doesNotMatch(server, /'--sandbox'/);
      assert.match(server, /프로세스 실행 실패: ' \+ stderr\.slice\(0, 200\) \+ \w+_UPDATE_HINT/);
    });

    test(`${provider}-${database}: 스키마 스크립트의 호출마다 막는 인자를 쓴다`, { skip: SKIP }, async () => {
      const expected = (await guardOf(provider))[guard];
      const { args, output } = run(scaffold(provider, database), SCHEMA);
      const schemaCalls = args.slice(0, scriptCalls);
      assert.equal(schemaCalls.length, scriptCalls, output);
      for (const call of schemaCalls) {
        assert.ok(includesInOrder(call, expected), call.slice(0, -1).join(' '));
        assert.ok(!call.includes('--dangerously-skip-permissions'));
      }
    });

    test(`${provider}-${database}: CLI 가 실패하면 스키마 스크립트가 업데이트를 안내하고 다시 부르지 않는다`, { skip: SKIP }, () => {
      const before = batchDirs();
      const { code, args, output } = run(scaffold(provider, database), SCHEMA, { OLD_CLI: '1' });
      assert.notEqual(code, 0);
      assert.match(output, /FAKE unknown option/);
      assert.match(output, hint);
      assert.match(output, /지운 스키마 문서가 있으면 npm run schema/);
      assert.equal(args.length, 1);
      assert.deepEqual(batchDirs(), before);
    });
  }

  for (const [database, folder] of [['mongodb', 'collections'], ['mysql', 'tables']]) {
    test(`${provider}-${database}: LLM 이 이름에 .md 를 붙여 답해도 파일 이름에 두 번 붙지 않는다`, { skip: SKIP }, () => {
      const dir = scaffold(provider, database);
      const { output } = run(dir, SCHEMA, { ENTITY_KEY: 'orders.md' });
      const files = fs.readdirSync(path.join(dir, folder)).filter((name) => name.startsWith('orders'));
      assert.deepEqual(files, ['orders.md'], output);
    });
  }

  test(`${provider}-mongodb: 이름이 정말 .md 로 끝나면 떼지 않는다`, { skip: SKIP }, () => {
    const dir = scaffold(provider, 'mongodb');
    const { output } = run(dir, SCHEMA, { ENTITY: 'notes.md', ENTITY_KEY: 'notes.md' });
    assert.ok(fs.existsSync(path.join(dir, 'collections/notes.md.md')), output);
  });

  for (const [script, answer, files] of MONGODB_SCRIPTS) {
    test(`${provider}-mongodb ${script}: 막는 인자로 받은 응답을 저장하고, 실패하면 업데이트를 안내하고 다시 부르지 않는다`, { skip: SKIP }, async () => {
      const expected = (await guardOf(provider))[guard];
      const dir = scaffold(provider, 'mongodb');
      fs.mkdirSync(path.join(dir, 'collections'), { recursive: true });
      fs.writeFileSync(path.join(dir, 'collections/orders.md'), '# orders\n\n| 필드 | 타입 | 설명 |\n|---|---|---|\n| _id | ObjectId | id |\n');
      const { args, output } = run(dir, tsx(`scripts/${script}.ts`), { ANSWER: answer });
      assert.equal(args.length, 1, output);
      assert.ok(includesInOrder(args[0], expected), output);
      assert.ok(!args[0].includes('--dangerously-skip-permissions'));
      for (const [name, content] of Object.entries(files)) assert.equal(fs.readFileSync(path.join(dir, name), 'utf8'), content, output);
      const failed = run(dir, tsx(`scripts/${script}.ts`), { OLD_CLI: '1' });
      assert.match(failed.output, /FAKE unknown option/);
      assert.match(failed.output, hint);
      assert.equal(failed.args.length, 1);
    });
  }
}
