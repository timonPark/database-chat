// Windows 앱의 npm run seed 를 가짜 docker 와 가짜 내려받기로 돌려 본다. 앱은 진짜 스캐폴더로 만든다.
// PATH 에는 가짜 docker 만 있다: bash, curl, unzip, openssl, sed, awk, git 을 부르면 실패한다.
// 돌리기 (저장소 루트에서, npm ci 뒤): node --import tsx --test scripts/tests/windows-seed.test.mjs
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, describe, test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { deflateRawSync } from 'node:zlib';

const TESTS = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(TESTS, '../..');
const run = promisify(execFile);
const TSX = import.meta.resolve('tsx');
const WORK = fs.mkdtempSync(path.join(os.tmpdir(), 'windows-seed-'));
after(() => fs.rmSync(WORK, { recursive: true, force: true }));

// 이름이 docker 인 node 로 뜨면 docker 노릇을 하고, 아니면(seed.ts) 내려받기만 가짜로 바꾼다
const FAKES = path.join(WORK, 'fakes.mjs');
fs.writeFileSync(FAKES, `
import fs from 'node:fs';
import path from 'node:path';
if (path.parse(process.execPath).name === 'docker') {
  const args = process.argv.slice(1);
  args[0] = path.basename(args[0]);
  const input = args.includes('-i') ? fs.readFileSync(0, 'utf8') : '';
  fs.appendFileSync(process.env.FAKE_LOG, JSON.stringify({ args, input }) + '\\n');
  if (process.env.FAKE_FAIL && (args.join(' ') + input).includes(process.env.FAKE_FAIL)) {
    console.error('가짜 docker 오류');
    process.exit(1);
  }
  console.log(args[0] === 'ps' ? process.env.FAKE_RUNNING : 'first_table\\nsecond_table');
  process.exit(0);
}
const broken = () => new ReadableStream({ start(body) { body.enqueue(Buffer.from('a')); setTimeout(() => body.error(new TypeError('terminated')), 50); } });
globalThis.fetch = async (url) => {
  if (process.env.FAKE_REFUSED) throw new TypeError('fetch failed', { cause: Object.assign(new AggregateError([]), { code: 'ECONNREFUSED' }) });
  if (process.env.FAKE_BROKEN) return new Response(broken());
  const file = path.join(process.env.FAKE_FILES, path.basename(String(url)));
  return fs.existsSync(file) ? new Response(fs.readFileSync(file)) : new Response('없음', { status: 404 });
};
`);

const BIN = path.join(WORK, 'bin');
fs.mkdirSync(BIN);
fs.copyFileSync(process.execPath, path.join(BIN, process.platform === 'win32' ? 'docker.exe' : 'docker'));

function record(size, signature, fields) {
  const header = Buffer.alloc(size);
  header.writeUInt32LE(signature, 0);
  for (const [offset, value, bytes = 4] of fields) header.writeUIntLE(value, offset, bytes);
  return header;
}

const DEFLATE = 8;
function zip(entries) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const [name, text] of Object.entries(entries)) {
    const data = deflateRawSync(Buffer.from(text));
    const local = [record(30, 0x04034b50, [[26, name.length, 2]]), Buffer.from(name), data];
    centrals.push(record(46, 0x02014b50, [[10, DEFLATE, 2], [20, data.length], [28, name.length, 2], [42, offset]]), Buffer.from(name));
    locals.push(...local);
    offset += Buffer.concat(local).length;
  }
  const directory = Buffer.concat(centrals);
  const end = record(22, 0x06054b50, [[10, Object.keys(entries).length, 2], [12, directory.length], [16, offset]]);
  return Buffer.concat([...locals, directory, end]);
}

const FILES = path.join(WORK, 'files');
fs.mkdirSync(FILES);
const SAMPLES = {
  'sampledata.archive': 'archive',
  'sakila-db.zip': zip({ 'sakila-db/sakila-data.sql': 'INSERT 한글;', 'sakila-db/sakila-schema.sql': 'CREATE SCHEMA sakila;' }),
  'dvdrental.zip': zip({ 'dvdrental.tar': 'tar' }),
  'AdventureWorksLT2022.bak': 'bak',
  'hr_create.sql': 'create', 'hr_populate.sql': 'populate', 'hr_code.sql': 'code',
};
for (const [name, content] of Object.entries(SAMPLES)) fs.writeFileSync(path.join(FILES, name), content);

async function scaffold(name, platform, provider, database, withSeed = true) {
  const load = [TSX, pathToFileURL(path.join(TESTS, 'scaffold-answers.mjs')).href].flatMap((url) => ['--import', url]);
  const env = { ...process.env, SCAFFOLD: JSON.stringify({ platform, answers: [provider, database, 'docker', withSeed, 'npm'] }) };
  // 이름이 컨테이너 이름이 되므로 경로가 아니라 이름만 준다
  await run(process.execPath, [...load, path.join(ROOT, 'src/index.ts'), name], { cwd: WORK, env, windowsHide: true });
  return path.join(WORK, name);
}

const CONTAINERS = { mongodb: 'mongodb', mysql: 'mysql', postgresql: 'postgres', oracle: 'oracle', mssql: 'mssql' };
const DATABASES = Object.keys(CONTAINERS);
const apps = Object.fromEntries(await Promise.all(DATABASES.map(async (database) => [database, await scaffold(`app-${database}`, 'win32', 'claude', database)])));
const readEnv = (dir) => Object.fromEntries([...fs.readFileSync(path.join(dir, '.env'), 'utf8').matchAll(/^(\w+)=([^\r\n]*)/gm)].map(([, key, value]) => [key, value]));

async function seed(database, { withoutEnv = false, ...fakes } = {}) {
  const dir = apps[database];
  const temp = fs.mkdtempSync(path.join(WORK, 'run-'));
  // Windows 의 메모장처럼 CRLF 로 저장한 .env 도 그대로 두고 값만 바꾼다
  fs.writeFileSync(path.join(dir, '.env'), fs.readFileSync(path.join(dir, '.env.example'), 'utf8').replace(/\r?\n/g, '\r\n'));
  fs.rmSync(path.join(dir, '.credentials'), { force: true });
  const before = fs.readFileSync(path.join(dir, '.env'), 'utf8');
  if (withoutEnv) fs.rmSync(path.join(dir, '.env'));
  const log = path.join(temp, 'log');
  fs.writeFileSync(log, '');
  const env = {
    ...Object.fromEntries(Object.entries(process.env).filter(([key]) => key.toUpperCase() !== 'PATH')),
    PATH: BIN, TEMP: temp, TMP: temp, TMPDIR: temp, NODE_OPTIONS: `--import ${pathToFileURL(FAKES).href}`,
    FAKE_LOG: log, FAKE_FILES: FILES, FAKE_RUNNING: `other\napp-${database}-${CONTAINERS[database]}`, ...fakes,
  };
  const { code: status = 0, stdout, stderr } = await run(process.execPath, ['--import', TSX, 'scripts/seed.ts'], { cwd: dir, env, windowsHide: true }).catch((error) => error);
  const calls = fs.readFileSync(log, 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line));
  return { dir, temp, before, calls, status, output: stdout + stderr };
}

const downloaded = (temp) => {
  const dir = path.join(temp, 'create-database-chat-seed');
  return fs.existsSync(dir) ? fs.readdirSync(dir) : [];
};

const FILLED = {
  mongodb: { DB_DATABASE: 'sample_data' },
  mysql: { DB_DATABASE: 'sakila', DB_USER_NAME: 'dbuser' },
  postgresql: { DB_DATABASE: 'dvdrental' },
  oracle: { DB_USER_NAME: 'hr', DB_USER_PASSWORD: 'hr', DB_SERVICE_NAME: 'FREEPDB1' },
  mssql: { DB_DATABASE: 'AdventureWorksLT2022' },
};

// DB 마다 앱 폴더 하나를 함께 쓰므로 DB 안에서는 차례로, DB 끼리는 동시에 돌린다
describe('seed', { concurrency: 3 }, () => {
  for (const database of DATABASES) {
    describe(database, { concurrency: 1 }, () => {
      test(`${database}: 데이터를 넣고 .env 의 접속 정보만 바꾼다`, async () => {
        const { dir, before, calls, status, output } = await seed(database);
        assert.equal(status, 0, output);
        const expected = Object.fromEntries([...before.matchAll(/^(\w+)=([^\r\n]*)/gm)].map(([, key, value]) => [key, value]));
        const actual = readEnv(dir);
        const password = database === 'mysql' ? { DB_USER_PASSWORD: actual.DB_USER_PASSWORD } : {};
        assert.deepEqual(actual, { ...expected, ...FILLED[database], ...password });
        assert.doesNotMatch(fs.readFileSync(path.join(dir, '.env'), 'utf8'), /[^\r]\n/);
        const container = `app-${database}-${CONTAINERS[database]}`;
        assert.ok(calls.slice(1).every(({ args }) => args.some((arg) => arg === container || arg.startsWith(`${container}:`))));
        assert.match(output, /•  first_table/);
        assert.match(output, /⬇  \S+\.(archive|zip|sql|bak) 내려받는 중/);
      });

      test(`${database}: 컨테이너가 꺼져 있으면 띄우는 명령을 알리고 실패한다`, async () => {
        const { dir, before, calls, status, output } = await seed(database, { FAKE_RUNNING: `my-app-${database}-${CONTAINERS[database]}` });
        assert.equal(status, 1, output);
        assert.match(output, /docker compose -f docker\/docker-compose\.yml up -d/);
        assert.equal(calls.length, 1);
        assert.equal(fs.readFileSync(path.join(dir, '.env'), 'utf8'), before);
      });

      test(`${database}: 내려받지 못하면 주소를 알리고 실패한다. 다음 실행에 쓸 깨진 파일을 남기지 않는다`, async () => {
        const { dir, temp, before, status, output } = await seed(database, { FAKE_FILES: WORK });
        assert.equal(status, 1, output);
        assert.match(output, /https:\/\/\S+.*404/);
        assert.deepEqual(downloaded(temp), []);
        assert.equal(fs.readFileSync(path.join(dir, '.env'), 'utf8'), before);
      });

      test(`${database}: 받다가 끊겨도 주소와 이유를 알리고, 받다 만 파일을 남기지 않는다`, async () => {
        const { temp, status, output } = await seed(database, { FAKE_BROKEN: '1' });
        assert.equal(status, 1, output);
        assert.match(output, /내려받지 못했습니다: https:\/\/\S+ \(terminated\)/);
        assert.deepEqual(downloaded(temp), []);
      });

      test(`${database}: .env 가 없으면 채울 값을 알린다. 새로 만든 비밀번호는 화면에 내지 않는다`, async () => {
        const { dir, status, output } = await seed(database, { withoutEnv: true });
        assert.equal(status, 0, output);
        for (const [key, value] of Object.entries(FILLED[database])) assert.ok(output.includes(`${key}=${value}`), output);
        assert.ok(!fs.existsSync(path.join(dir, '.env')));
        if (database !== 'mysql') return;
        const [, password] = fs.readFileSync(path.join(dir, '.credentials'), 'utf8').match(/DB_USER_PASSWORD=(\w+)/);
        assert.match(output, /DB_USER_PASSWORD=.*\.credentials/);
        assert.ok(!output.includes(password));
      });

      test(`${database}: 데이터를 넣다 실패하면 .env 를 바꾸지 않는다`, async () => {
        const step = { mongodb: 'mongorestore', mysql: 'INSERT', postgresql: 'pg_restore', oracle: 'hr_create', mssql: 'RESTORE' }[database];
        const { dir, before, status, output } = await seed(database, { FAKE_FAIL: step });
        assert.equal(status, 1, output);
        assert.match(output, /가짜 docker 오류/);
        assert.equal(fs.readFileSync(path.join(dir, '.env'), 'utf8'), before);
        assert.ok(!fs.existsSync(path.join(dir, '.credentials')));
      });

      if (database === 'mysql') mysqlTests();
    });
  }
});

function mysqlTests() {
  test('mysql: 만든 계정의 비밀번호가 .env 와 .credentials 에 같고, 명령줄과 화면에는 나오지 않는다', async () => {
    const { dir, calls, output } = await seed('mysql');
    const { DB_USER_PASSWORD: password } = readEnv(dir);
    assert.match(password, /^[0-9a-f]{32}$/);
    assert.ok(calls.some(({ input }) => input.includes(`IDENTIFIED BY '${password}'`) && input.includes('GRANT SELECT ON sakila.*')));
    assert.ok(calls.every(({ args }) => !args.join(' ').includes(password)));
    assert.ok(!output.includes(password));
    assert.match(fs.readFileSync(path.join(dir, '.credentials'), 'utf8'), new RegExp(`DB_DATABASE=sakila\nDB_USER_NAME=dbuser\nDB_USER_PASSWORD=${password}\n`));
    assert.match(fs.readFileSync(path.join(dir, '.gitignore'), 'utf8'), /^\.credentials\r?$/m);
    assert.deepEqual(calls.map(({ input }) => input).filter((input) => /^(CREATE SCHEMA|INSERT)/.test(input)), ['CREATE SCHEMA sakila;', 'INSERT 한글;']);
  });

  test('연결이 거부되면 이유를 알린다', async () => {
    const { status, output } = await seed('mysql', { FAKE_REFUSED: '1' });
    assert.equal(status, 1, output);
    assert.match(output, /내려받지 못했습니다: https:\/\/\S+ \(ECONNREFUSED\)/);
  });

  test('docker 가 없으면 설치하라고 알린다', async () => {
    const { status, output } = await seed('mysql', { PATH: FILES });
    assert.equal(status, 1);
    assert.match(output, /Docker Desktop/);
  });
}

test('Windows 앱에는 bash 스크립트가 없고, Mac 앱은 bash 스크립트를 그대로 쓴다', async () => {
  const read = (dir) => JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8')).scripts.seed;
  for (const provider of ['claude', 'gemini', 'codex']) {
    const windows = await scaffold(`win-${provider}`, 'win32', provider, 'mysql');
    assert.equal(read(windows), 'tsx scripts/seed.ts');
    assert.ok(!fs.existsSync(path.join(windows, 'scripts/seed.sh')));
  }
  const mac = await scaffold('mac-app', 'darwin', 'claude', 'mysql');
  assert.equal(read(mac), 'bash scripts/seed.sh');
  assert.deepEqual(fs.readdirSync(path.join(mac, 'scripts')).filter((name) => /seed/.test(name)), ['seed.sh']);
});

test('샘플 데이터를 고르지 않은 앱에는 seed 가 없다', async () => {
  const dir = await scaffold('no-seed', 'win32', 'claude', 'mysql', false);
  assert.deepEqual(fs.readdirSync(path.join(dir, 'scripts')).filter((name) => /seed/.test(name)), []);
});
