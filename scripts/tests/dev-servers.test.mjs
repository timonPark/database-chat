// scripts/dev-servers.sh 의 테스트. DB 와 CLI 없이 되는 것만 본다. 임시 git 저장소에서 돌린다.
// 돌리기 (저장소 루트에서): node --test scripts/tests/dev-servers.test.mjs
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { inspect } from 'node:util';
import { hideConnectionInfo, withPort } from '../dev-servers.mjs';

const SCRIPTS = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PLACEHOLDER = '# 자리표시\n';
let repo;

function write(file, content) {
  const target = path.join(repo, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content);
}

function run(...args) {
  const result = spawnSync(path.join(repo, 'scripts/dev-servers.sh'), args, { encoding: 'utf8' });
  return { code: result.status, output: result.stdout + result.stderr };
}

beforeEach(() => {
  repo = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'dev-servers-')));
  spawnSync('git', ['init', '-q'], { cwd: repo });
  for (const file of ['dev-servers.sh', 'dev-servers.mjs']) {
    fs.mkdirSync(path.join(repo, 'scripts'), { recursive: true });
    fs.copyFileSync(path.join(SCRIPTS, file), path.join(repo, 'scripts', file));
  }
  write('templates/mac/claude-mysql/index.md', PLACEHOLDER);
  write('templates/mac/claude-mysql/table-mapping.md', PLACEHOLDER);
});

afterEach(() => fs.rmSync(repo, { recursive: true, force: true }));

test('인자가 틀리면 사용법을 알리고 실패한다', () => {
  for (const args of [[], ['start'], ['restart']]) {
    const { code, output } = run(...args);
    assert.notEqual(code, 0);
    assert.match(output, /사용법/);
  }
});

test('없는 조합과 경로 모양의 조합은 실패한다', () => {
  for (const combo of ['claude-sqlite', '../mac/claude-mysql']) {
    const { code, output } = run('start', combo);
    assert.notEqual(code, 0);
    assert.match(output, /없는 조합/);
  }
});

test('테스트 폴더가 없으면 그 폴더와 준비 방법을 알리고 실패한다', () => {
  const { code, output } = run('start', 'claude-mysql');
  assert.notEqual(code, 0);
  assert.ok(output.includes(path.join(repo, 'claude-mysql')));
  assert.match(output, /준비 방법/);
});

test('없는 .env 와 아직 만들지 않은 Schema Index 를 모두 알린다', () => {
  write('claude-mysql/index.md', PLACEHOLDER);
  write('claude-mysql/table-mapping.md', '# 만든 Schema Index\n');
  const { code, output } = run('start', 'claude-mysql');
  assert.notEqual(code, 0);
  assert.match(output, /\.env/);
  assert.match(output, /index\.md/);
  assert.match(output, /tables/);
  assert.doesNotMatch(output, /table-mapping\.md/);
});

test('켜진 것이 없으면 stop 은 그렇다고 알리고 성공한다', () => {
  const { code, output } = run('stop');
  assert.equal(code, 0);
  assert.match(output, /켜진 확인용 서버가 없/);
});

test('저장된 pid 를 다른 프로세스가 쓰고 있으면 stop 은 끄지 않는다', () => {
  const other = spawn('sleep', ['30']);
  try {
    write('.dev-servers/server.json', JSON.stringify({ pid: other.pid, entry: path.join(repo, '.dev-servers/claude-mysql/server.ts') }));
    assert.equal(run('stop').code, 0);
    assert.equal(spawnSync('kill', ['-0', String(other.pid)]).status, 0);
  } finally {
    other.kill();
  }
});

test('stop 은 저장된 서버와 그 자식 프로세스를 끈다', async () => {
  const entry = path.join(repo, '.dev-servers/claude-mysql/server.ts');
  write('.dev-servers/claude-mysql/server.ts', `const { spawn } = require('node:child_process');
console.log(spawn('sleep', ['30']).pid);
setInterval(() => {}, 1000);\n`);
  const server = spawn(process.execPath, [entry], { detached: true });
  const exited = new Promise((resolve) => server.on('exit', resolve));
  const childPid = await new Promise((resolve) => server.stdout.once('data', (data) => resolve(String(data).trim())));
  write('.dev-servers/server.json', JSON.stringify({ pid: server.pid, entry }));
  assert.equal(run('stop').code, 0);
  await exited;
  assert.notEqual(spawnSync('kill', ['-0', childPid]).status, 0);
  assert.equal(fs.existsSync(path.join(repo, '.dev-servers/server.json')), false);
});

test('오류 출력에서 접속 정보의 값을 이름으로 바꾼다', () => {
  const env = 'PORT=3111\nDB_HOST=db.internal\nDB_USER_NAME=sa\nDB_USER_PASSWORD="p@ss#1"\nDB_DATABASE=shop\nDB_PORT=\n';
  const hidden = hideConnectionInfo("message: sa@db.internal/shop p@ss#1 p%40ss%231 PORT 3111", env);
  assert.equal(hidden, 'message: <DB_USER_NAME>@<DB_HOST>/<DB_DATABASE> <DB_USER_PASSWORD> <DB_USER_PASSWORD> PORT 3111');
});

test('이스케이프된 비밀번호도 가린다', () => {
  const env = "DB_USER_PASSWORD='a\\b\"c'\n";
  assert.equal(hideConnectionInfo(JSON.stringify({ password: 'a\\b"c' }), env), '{"password":"<DB_USER_PASSWORD>"}');
  assert.equal(hideConnectionInfo(inspect({ password: 'a\\b"c' }), env), "{ password: '<DB_USER_PASSWORD>' }");
});

test('.env 의 PORT 만 고른 포트로 바꾼다', () => {
  assert.equal(withPort('PORT=3111\nDB_PORT=3306\n', 20001), 'PORT=20001\nDB_PORT=3306\n');
  assert.equal(withPort('DB_PORT=3306\n', 20001), 'PORT=20001\nDB_PORT=3306\n');
});
