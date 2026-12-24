// 새로 설치한 Windows MySQL 템플릿이 MySQL 8 의 기본 인증으로 접속하는지 본다. Windows 와 npm 이 필요하고 Docker 는 필요 없다.
// MySQL 8.0 의 Windows zip(https://dev.mysql.com/downloads/mysql/8.0.html)을 푼 폴더를 MYSQL_HOME 으로 준다. 설치하지 않고 그 안의 mysqld 를 잠깐 띄운다.
// 돌리기 (저장소 루트의 Git Bash 에서): MYSQL_HOME=<푼 폴더> node --test scripts/tests/windows-mysql-auth.test.mjs
import assert from 'node:assert/strict';
import { exec, execFileSync, spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const { MYSQL_HOME } = process.env;
const SKIP = (process.platform !== 'win32' && 'Windows 에서만 돈다') || (!MYSQL_HOME && 'MYSQL_HOME 이 없다');
const TEMPLATES = ['claude-mysql', 'codex-mysql', 'gemini-mysql'];
const PROGRAMS = ['server.ts', 'scripts/extract-schema.ts', 'scripts/generate-erd.ts'];
const LOCAL_HOSTS = ['127.0.0.1', 'localhost', '::1'];
// 이 컴퓨터로 가지만 같은 컴퓨터로 인정하는 이름이 아니라서, 다른 컴퓨터의 주소를 대신한다.
const REMOTE_HOST = '127.0.0.2';
const DB_PORT = '3307';
const PASSWORD = randomUUID();
const SERVER_READY = '서버 실행 중';
const GUIDE = /DB_ALLOW_PUBLIC_KEY_RETRIEVAL=true/;
// 셸에 같은 이름의 변수가 있으면 .env 보다 먼저 쓰이므로 뺀다.
const SHELL_ENV = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^(DB_|PORT$)/.test(key)));
let work;
let mysqld;

function mysql(sql) {
  return execFileSync(path.join(MYSQL_HOME, 'bin/mysql.exe'), ['--no-defaults', '-h127.0.0.1', `-P${DB_PORT}`, '-uroot', '-e', sql], {
    env: { ...process.env, MYSQL_PWD: PASSWORD }, encoding: 'utf8', stdio: 'pipe', windowsHide: true,
  });
}

function writeAccountsAndTable() {
  fs.writeFileSync(path.join(work, 'init.sql'), [
    `ALTER USER 'root'@'localhost' IDENTIFIED BY '${PASSWORD}';`,
    'CREATE DATABASE probe;',
    'CREATE TABLE probe.item (id INT PRIMARY KEY);',
    `CREATE USER 'probe'@'%' IDENTIFIED BY '${PASSWORD}';`,
    "GRANT SELECT ON probe.* TO 'probe'@'%';",
  ].join('\n'));
}

async function startMysql() {
  const options = ['--no-defaults', `--basedir=${MYSQL_HOME}`, `--datadir=${path.join(work, 'data')}`, `--log-error=${path.join(work, 'mysqld.log')}`];
  execFileSync(path.join(MYSQL_HOME, 'bin/mysqld.exe'), [...options, '--initialize-insecure'], { stdio: 'pipe', windowsHide: true });
  writeAccountsAndTable();
  // 루프백에만 묶어 방화벽 창이 뜨지 않게 하고, 감시 프로세스 없이 띄워 kill 한 번으로 끝나게 한다.
  mysqld = spawn(path.join(MYSQL_HOME, 'bin/mysqld.exe'), [
    ...options, `--port=${DB_PORT}`, `--bind-address=127.0.0.1,::1,${REMOTE_HOST}`, '--mysqlx=0', '--no-monitor', `--init-file=${path.join(work, 'init.sql')}`,
  ], { stdio: 'ignore', windowsHide: true });
  for (let i = 0; i < 60; i += 1) {
    try { return mysql('SELECT 1'); } catch { await sleep(1000); }
  }
  throw new Error(`임시 MySQL 이 뜨지 않았습니다: ${fs.readFileSync(path.join(work, 'mysqld.log'), 'utf8')}`);
}

async function install(template) {
  const project = path.join(work, template);
  fs.cpSync(path.join(ROOT, 'templates/windows', template), project, {
    recursive: true, filter: (source) => path.basename(source) !== 'node_modules',
  });
  await promisify(exec)('npm install --no-audit --no-fund --no-package-lock', { cwd: project, windowsHide: true });
}

function writeEnv(project, env) {
  fs.writeFileSync(path.join(project, '.env'), Object.entries(env).map(([key, value]) => `${key}=${value}\n`).join(''));
}

function runProgram(project, program) {
  const child = spawn(process.execPath, ['--import', 'tsx', program], {
    cwd: project, timeout: 20_000, env: SHELL_ENV, windowsHide: true,
  });
  return new Promise((resolve) => {
    let output = '';
    const collect = (chunk) => {
      output += chunk;
      if (output.includes(SERVER_READY)) child.kill();
    };
    child.stdout.on('data', collect);
    child.stderr.on('data', collect);
    child.on('close', (code) => resolve({ code, output, connected: code === 0 || output.includes(SERVER_READY) }));
  });
}

// 한 번 성공하면 MySQL 이 인증을 캐시해 문제가 숨으므로, 접속할 때마다 비운다.
async function runWithEmptyAuthCache(template, program, settings) {
  const project = path.join(work, template);
  const env = {
    PORT: '0', DB_PORT, DB_DATABASE: 'probe', DB_USER_NAME: 'probe', DB_USER_PASSWORD: PASSWORD, ...settings,
  };
  writeEnv(project, env);
  mysql('FLUSH PRIVILEGES');
  const result = await runProgram(project, program);
  assert.ok(!result.output.includes(env.DB_USER_PASSWORD), '출력에 비밀번호가 있다');
  return result;
}

describe('Windows MySQL 템플릿의 첫 접속', { skip: SKIP }, () => {
  before(async () => {
    work = fs.mkdtempSync(path.join(os.tmpdir(), 'windows-mysql-auth-'));
    for (const template of TEMPLATES) await install(template);
    await startMysql();
  }, { timeout: 300_000 });

  after(async () => {
    if (mysqld?.exitCode === null && mysqld.kill()) await once(mysqld, 'exit');
    fs.rmSync(work, { recursive: true, force: true, maxRetries: 5 });
  });

  for (const template of TEMPLATES) {
    for (const program of PROGRAMS) {
      const run = (settings) => runWithEmptyAuthCache(template, program, settings);

      for (const DB_HOST of LOCAL_HOSTS) {
        test(`${template} ${program}: 같은 컴퓨터(${DB_HOST})의 MySQL 에 설정 없이 접속한다`, async () => {
          const { connected, output } = await run({ DB_HOST });
          assert.ok(connected, output);
        });
      }

      test(`${template} ${program}: 다른 주소는 막고 방법을 알린다`, async () => {
        for (const setting of [{}, { DB_ALLOW_PUBLIC_KEY_RETRIEVAL: 'false' }]) {
          const { code, output } = await run({ DB_HOST: REMOTE_HOST, ...setting });
          assert.equal(code, 1, output);
          assert.match(output, GUIDE);
        }
      });

      test(`${template} ${program}: 다른 주소도 .env 에서 허용하면 접속한다`, async () => {
        const { connected, output } = await run({ DB_HOST: REMOTE_HOST, DB_ALLOW_PUBLIC_KEY_RETRIEVAL: 'true' });
        assert.ok(connected, output);
      });

      test(`${template} ${program}: 비밀번호가 틀리면 이 안내도 비밀번호도 보이지 않는다`, async () => {
        const { code, output } = await run({ DB_HOST: '127.0.0.1', DB_USER_PASSWORD: randomUUID() });
        assert.equal(code, 1, output);
        assert.match(output, /Access denied/);
        assert.doesNotMatch(output, GUIDE);
      });
    }
  }
});
