// 새로 설치한 Mac MySQL 템플릿이 MySQL 8 의 기본 인증으로 접속하는지 본다. Docker 와 npm 이 필요하다.
// 돌리기 (저장소 루트에서): node --test scripts/tests/mysql-auth.test.mjs
import assert from 'node:assert/strict';
import { execFile, execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const TEMPLATES = ['claude-mysql', 'codex-mysql', 'gemini-mysql'];
const PROGRAMS = ['server.ts', 'scripts/extract-schema.ts', 'scripts/generate-erd.ts'];
const PASSWORD = 'probe-secret';
// 127.0.0.1 로 가지만 같은 컴퓨터로 인정하는 이름이 아니라서, 다른 컴퓨터의 주소를 대신한다.
const REMOTE_HOST = '127.1';
// 셸에 같은 이름의 변수가 있으면 .env 보다 먼저 쓰이므로 뺀다.
const SHELL_ENV = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^(DB_|PORT$)/.test(key)));
const GUIDE = /DB_ALLOW_PUBLIC_KEY_RETRIEVAL=true/;
let work;
let container;
let port;

function docker(...args) {
  return execFileSync('docker', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

function mysql(sql) {
  return docker('exec', container, 'mysql', '-h127.0.0.1', '-uroot', `-p${PASSWORD}`, '-e', sql);
}

async function waitForMysql() {
  for (let i = 0; i < 60; i += 1) {
    try { return mysql('SELECT 1'); } catch { await sleep(1000); }
  }
  throw new Error('임시 MySQL 이 뜨지 않았습니다');
}

// 스캐폴더처럼 템플릿 위에 seeds 의 스크립트를 얹고 최신 패키지를 받는다.
async function install(template) {
  const project = path.join(work, template);
  fs.cpSync(path.join(ROOT, 'templates/mac', template), project, {
    recursive: true, filter: (source) => path.basename(source) !== 'node_modules',
  });
  for (const script of ['extract-schema.ts', 'generate-erd.ts']) {
    fs.copyFileSync(path.join(ROOT, 'seeds/mysql', script), path.join(project, 'scripts', script));
  }
  await promisify(execFile)('npm', ['install', '--no-audit', '--no-fund', '--no-package-lock'], { cwd: project });
}

before(async () => {
  work = fs.mkdtempSync(path.join(os.tmpdir(), 'mysql-auth-'));
  container = docker('run', '-d', '--rm', '-e', `MYSQL_ROOT_PASSWORD=${PASSWORD}`, '-e', 'MYSQL_DATABASE=probe',
    '-p', '127.0.0.1::3306', 'mysql:8.0');
  port = docker('port', container, '3306').split(':').pop();
  await Promise.all([waitForMysql(), ...TEMPLATES.map(install)]);
  mysql('CREATE TABLE probe.item (id INT PRIMARY KEY)');
});

after(() => {
  if (container) docker('stop', '-t', '1', container);
  fs.rmSync(work, { recursive: true, force: true });
});

// 한 번 성공하면 MySQL 이 인증을 캐시해 문제가 숨으므로, 접속할 때마다 비운다.
function runWithEmptyAuthCache(template, program, settings) {
  mysql('FLUSH PRIVILEGES');
  const env = { PORT: '0', DB_PORT: port, DB_DATABASE: 'probe', DB_USER_NAME: 'root', DB_USER_PASSWORD: PASSWORD, ...settings };
  const project = path.join(work, template);
  fs.writeFileSync(path.join(project, '.env'), Object.entries(env).map(([key, value]) => `${key}=${value}\n`).join(''));
  const child = spawn(process.execPath, ['--import', 'tsx', program], {
    cwd: project, timeout: 20_000, env: SHELL_ENV,
  });
  return new Promise((resolve, reject) => {
    let output = '';
    const collect = (chunk) => {
      output += chunk;
      if (output.includes('서버 실행 중')) child.kill();
    };
    child.stdout.on('data', collect);
    child.stderr.on('data', collect);
    child.on('close', (code) => {
      if (output.includes(env.DB_USER_PASSWORD)) reject(new Error('출력에 비밀번호가 있다'));
      else resolve({ code, output });
    });
  });
}

for (const template of TEMPLATES) {
  for (const program of PROGRAMS) {
    const run = (env) => runWithEmptyAuthCache(template, program, env);

    test(`${template} ${program}: 같은 컴퓨터의 MySQL 에 설정 없이 접속한다`, async () => {
      const { code, output } = await run({ DB_HOST: '127.0.0.1' });
      assert.equal(code, 0, output);
    });

    test(`${template} ${program}: 다른 주소는 막고 방법을 알린다`, async () => {
      for (const setting of [{}, { DB_ALLOW_PUBLIC_KEY_RETRIEVAL: 'false' }]) {
        const { code, output } = await run({ DB_HOST: REMOTE_HOST, ...setting });
        assert.equal(code, 1, output);
        assert.match(output, GUIDE);
      }
    });

    test(`${template} ${program}: 다른 주소도 .env 에서 허용하면 접속한다`, async () => {
      const { code, output } = await run({ DB_HOST: REMOTE_HOST, DB_ALLOW_PUBLIC_KEY_RETRIEVAL: 'true' });
      assert.equal(code, 0, output);
    });

    test(`${template} ${program}: 비밀번호가 틀리면 이 안내도 비밀번호도 보이지 않는다`, async () => {
      const { code, output } = await run({ DB_HOST: '127.0.0.1', DB_USER_PASSWORD: 'wrong-secret' });
      assert.equal(code, 1, output);
      assert.match(output, /Access denied/);
      assert.doesNotMatch(output, GUIDE);
    });
  }
}
