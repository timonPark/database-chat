// 프로젝트를 만든 뒤 보이는 "Next steps" 를 순서대로 하면, schema 를 실행할 때 .env 에 맞는 접속 정보가 있는지 본다.
// 돌리기 (저장소 루트에서, npm ci 뒤): node --import tsx --test scripts/tests/next-steps.test.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { nextSteps } from '../../src/next-steps.ts';

// Docker 로 만든 DB 에 실제로 접속되는 값
const OWN_DATABASE = '데이터베이스를 먼저 만들고 그 이름';
const DOCKER_CONNECTION = {
  mongodb: { DB_DATABASE: 'mydb', DB_USER_NAME: 'root', DB_USER_PASSWORD: 'changeme' },
  mysql: { DB_DATABASE: OWN_DATABASE, DB_USER_NAME: 'root', DB_USER_PASSWORD: 'changeme' },
  postgresql: { DB_DATABASE: 'mydb', DB_USER_NAME: 'dbuser', DB_USER_PASSWORD: 'changeme' },
  oracle: { DB_SERVICE_NAME: 'FREEPDB1', DB_USER_NAME: 'dbuser', DB_USER_PASSWORD: 'changeme' },
  mssql: { DB_DATABASE: OWN_DATABASE, DB_USER_NAME: 'SA', DB_USER_PASSWORD: 'Changeme1!' },
};
const DATABASES = Object.keys(DOCKER_CONNECTION);
const COPY_COMMANDS = ['cp .env.example .env', 'copy .env.example .env'];

const KINDS = [
  ['설치', /^npm install/],
  ['Docker', /^docker compose .* up -d$/],
  ['복사', /^(cp|copy) \.env\.example \.env$/],
  ['seed', /^npm run seed/],
  ['접속 정보', /^#.*\.env.*접속 정보/],
  ['schema', /^npm run schema/],
  ['시작', /^npm start$/],
];

const steps = (options) => nextSteps({
  failedInstallCommand: null, envCopyCommand: COPY_COMMANDS[0], packageManager: 'npm', ...options,
});
// 접속 정보 줄에 이어지는 설명(#   ...)은 종류로 세지 않는다
const order = (options) => steps(options)
  .filter((step) => !step.startsWith('#   '))
  .map((step) => KINDS.find(([, pattern]) => pattern.test(step))?.[0] ?? step);
const read = (file) => fs.readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8');

const composeValue = (database, name) => {
  const line = read(`docker/${database}/docker-compose.yml`).match(new RegExp(`^\\s+${name}: *"?([^"\\s]+)`, 'm'));
  assert.ok(line, `docker-compose.yml 에 ${name} 이 없다`);
  return line[1];
};

// 안내의 "#   항목: 값" 줄을 읽고, "이름 의 값"은 docker-compose.yml 에서 찾아 바꾼다
const guidedConnection = (database, withSeed) => Object.fromEntries(
  steps({ database, dbMode: 'docker', withSeed })
    .filter((step) => step.startsWith('#   '))
    .map((step) => step.slice(4).split(': '))
    .map(([key, value]) => [key, value.endsWith(' 의 값') ? composeValue(database, value.slice(0, -4)) : value]),
);

for (const database of DATABASES) {
  for (const envCopyCommand of COPY_COMMANDS) {
    const name = `${database}, ${envCopyCommand.split(' ')[0]}`;
    test(`${name}: 기존 DB 는 접속 정보를 입력한 뒤 schema 를 실행한다`, () => {
      assert.deepEqual(order({ database, envCopyCommand, dbMode: 'existing', withSeed: false }),
        ['복사', '접속 정보', 'schema', '시작']);
    });

    test(`${name}: 샘플 데이터는 .env 를 복사한 뒤 넣고, 접속 정보를 확인한 뒤 schema 를 실행한다`, () => {
      assert.deepEqual(order({ database, envCopyCommand, dbMode: 'docker', withSeed: true }),
        ['Docker', '복사', 'seed', '접속 정보', 'schema', '시작']);
    });

    test(`${name}: Docker 만 고르면 접속 정보를 입력한 뒤 schema 를 실행한다`, () => {
      assert.deepEqual(order({ database, envCopyCommand, dbMode: 'docker', withSeed: false }),
        ['Docker', '복사', '접속 정보', 'schema', '시작']);
    });
  }

  test(`${database}: Docker 만 고르면 안내대로 넣은 값이 만들어진 DB 의 접속 정보다`, () => {
    assert.deepEqual(guidedConnection(database, false), DOCKER_CONNECTION[database]);
  });

  test(`${database}: 샘플 데이터를 넣으면 seed 가 채우지 않는 비밀번호만 알리고, 계정은 이미 맞다`, () => {
    const fillsPassword = /DB_USER_PASSWORD=/.test(read(`seeds/${database}/seed.sh`));
    assert.equal(/DB_USER_PASSWORD:/.test(read(`seeds/${database}/seed.ts`)), fillsPassword, 'Mac 의 seed.sh 와 Windows 의 seed.ts 가 다르다');
    if (fillsPassword) {
      assert.deepEqual(guidedConnection(database, true), {});
      return;
    }
    const { DB_USER_NAME, DB_USER_PASSWORD } = DOCKER_CONNECTION[database];
    assert.deepEqual(guidedConnection(database, true), { DB_USER_PASSWORD });
    for (const os of ['mac', 'windows']) {
      for (const llm of ['claude', 'gemini', 'codex']) {
        assert.match(read(`templates/${os}/${llm}-${database}/.env.example`), new RegExp(`^DB_USER_NAME=${DB_USER_NAME}\\r?$`, 'm'));
      }
    }
  });
}

test('oracle: 비밀번호는 관리자의 ORACLE_PASSWORD 가 아니라 앱 계정의 것을 가리킨다', () => {
  // 두 값이 docker-compose.yml 에서 같아 값만 견주면 잡지 못한다
  assert.ok(steps({ database: 'oracle', dbMode: 'docker', withSeed: false })
    .includes('#   DB_USER_PASSWORD: APP_USER_PASSWORD 의 값'));
});

test('의존성 설치가 실패했으면 설치가 맨 앞에 온다', () => {
  const failed = { failedInstallCommand: 'npm install', database: 'mysql' };
  assert.equal(order({ ...failed, dbMode: 'existing', withSeed: false })[0], '설치');
  assert.equal(order({ ...failed, dbMode: 'docker', withSeed: true })[0], '설치');
});
