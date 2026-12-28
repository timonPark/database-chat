// Windows 앱에 들어가는 README 가 만들어진 앱의 파일, 설정, 서버와 맞는지 본다. 진짜 스캐폴더로 만든다.
// 돌리기 (저장소 루트에서, npm ci 뒤): node --import tsx --test scripts/tests/windows-readme.test.mjs
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buildWindowsReadme } from '../../src/windows-readme.ts';

const TESTS = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(TESTS, '../..');
const WORK = fs.mkdtempSync(path.join(os.tmpdir(), 'windows-readme-'));
after(() => fs.rmSync(WORK, { recursive: true }));

function scaffold(provider, database) {
  const dir = path.join(WORK, `${provider}-${database}`);
  const load = ['tsx', pathToFileURL(path.join(TESTS, 'scaffold-answers.mjs')).href].flatMap((name) => ['--import', name]);
  const env = { ...process.env, SCAFFOLD: JSON.stringify({ platform: 'win32', answers: [provider, database, 'existing', 'npm'] }) };
  execFileSync(process.execPath, [...load, 'src/index.ts', dir], { cwd: ROOT, env, windowsHide: true });
  return dir;
}

const names = (text, pattern) => [...text.matchAll(pattern)].map((match) => match[1]);

for (const provider of ['claude', 'gemini', 'codex']) {
  for (const database of ['mongodb', 'mysql', 'postgresql', 'oracle', 'mssql']) {
    test(`${provider}-${database}: README 의 명령, 설정, 엔드포인트, 파일이 앱과 같다`, () => {
      const dir = scaffold(provider, database);
      const read = (name) => fs.readFileSync(path.join(dir, name), 'utf8');
      const readme = read('README.md');

      assert.doesNotMatch(readme, /```bash|\bcp |\.sh\b|run seed/);
      const { scripts } = JSON.parse(read('package.json'));
      const commands = names(readme, /npm\.cmd (?:run )?(\w+)/g).filter((name) => name !== 'install');
      assert.deepEqual([...new Set(commands)].sort(), ['erd', 'schema', 'start']);
      assert.deepEqual(commands.filter((name) => !scripts[name]), []);

      assert.deepEqual(names(readme, /^\| `([A-Z_]+)` \|/gm), names(read('.env.example'), /^(?:# )?([A-Z_]+)=/gm));
      const endpoints = [...read('server.ts').matchAll(/^app\.(get|post|patch|delete)\('([^']+)'/gm)].map(([, method, url]) => `${method.toUpperCase()} ${url}`);
      assert.deepEqual(names(readme, /^\| `((?:GET|POST|PATCH|DELETE) [^`]+)` \|/gm).sort(), endpoints.sort());

      const files = names(readme, /^\| `([\w.\\-]+)` \|/gm).filter((name) => !/^[A-Z_]+$/.test(name));
      assert.ok(files.length >= 8, files.join());
      assert.deepEqual(files.filter((name) => !fs.existsSync(path.join(dir, ...name.split('\\')))), []);
    });
  }
}

test('Docker 방식이면 컨테이너를 띄우는 명령과 docker-compose.yml 의 계정을 적는다', () => {
  for (const database of ['mongodb', 'mysql', 'postgresql', 'oracle', 'mssql']) {
    const readme = buildWindowsReadme({ projectName: 'my-app', provider: 'claude', database, dbMode: 'docker', withSeed: false });
    assert.match(readme, /docker compose -f docker\/docker-compose\.yml up -d/);
    const compose = fs.readFileSync(path.join(ROOT, 'docker', database, 'docker-compose.yml'), 'utf8');
    const account = Object.fromEntries([...readme.matchAll(/^(DB_\w+)=(.*)$/gm)].map(([, name, value]) => [name, value]));
    for (const name of [database === 'oracle' ? 'DB_SERVICE_NAME' : 'DB_DATABASE', 'DB_USER_NAME', 'DB_USER_PASSWORD']) assert.ok(account[name], `${database} ${name}`);
    assert.ok(compose.includes(account.DB_USER_PASSWORD), database);
  }
});

test('샘플 데이터를 골랐으면 DB 를 띄우고 .env 를 복사한 뒤 seed 를 실행하고, 채우지 않는 비밀번호를 알린다', () => {
  const build = (database, withSeed) => buildWindowsReadme({ projectName: 'my-app', provider: 'claude', database, dbMode: 'docker', withSeed });
  for (const [database, password] of Object.entries({ mongodb: 'changeme', postgresql: 'changeme', mssql: 'Changeme1!', mysql: null, oracle: null })) {
    assert.match(build(database, true), /docker compose [^]*copy \.env\.example \.env[^]*npm\.cmd run seed[^]*npm\.cmd run schema/);
    assert.equal(build(database, true).match(/`DB_USER_PASSWORD=(.+?)`/)?.[1] ?? null, password);
    assert.doesNotMatch(build(database, true), /비어 있습니다/);
    assert.doesNotMatch(build(database, false), /run seed/);
  }
});
