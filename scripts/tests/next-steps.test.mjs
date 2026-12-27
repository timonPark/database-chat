// 프로젝트를 만든 뒤 보이는 "Next steps" 를 순서대로 하면, schema 를 실행할 때 .env 에 맞는 접속 정보가 있는지 본다.
// 돌리기 (저장소 루트에서, npm ci 뒤): node --import tsx --test scripts/tests/next-steps.test.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { nextSteps } from '../../src/next-steps.ts';

const DATABASES = ['mongodb', 'mysql', 'postgresql', 'oracle', 'mssql'];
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

  test(`${database}: Docker 만 고르면 .env 의 DB 이름, 계정, 비밀번호에 넣을 값을 모두 알린다`, () => {
    const text = steps({ database, dbMode: 'docker', withSeed: false }).join('\n');
    for (const key of [database === 'oracle' ? 'DB_SERVICE_NAME' : 'DB_DATABASE', 'DB_USER_NAME', 'DB_USER_PASSWORD']) {
      assert.match(text, new RegExp(`${key}: `));
    }
  });

  test(`${database}: 샘플 데이터를 넣으면 seed.sh 가 채우지 않는 비밀번호만 넣으라고 알린다`, () => {
    const filledBySeed = /DB_USER_PASSWORD=/.test(read(`seeds/${database}/seed.sh`));
    const text = steps({ database, dbMode: 'docker', withSeed: true }).join('\n');
    assert.equal(/DB_USER_PASSWORD: /.test(text), !filledBySeed);
  });

  test(`${database}: 안내가 가리키는 값이 docker-compose.yml 에 있다`, () => {
    const compose = read(`docker/${database}/docker-compose.yml`);
    const text = [true, false].flatMap((withSeed) => steps({ database, dbMode: 'docker', withSeed })).join('\n');
    const names = text.match(/\b(?:MONGO|MYSQL|POSTGRES|APP|MSSQL)_\w+/g);
    assert.ok(names?.length);
    for (const name of names) assert.match(compose, new RegExp(`^\\s+${name}:`, 'm'));
  });
}

test('의존성 설치가 실패했으면 설치가 맨 앞에 온다', () => {
  const failed = { failedInstallCommand: 'npm install', database: 'mysql' };
  assert.equal(order({ ...failed, dbMode: 'existing', withSeed: false })[0], '설치');
  assert.equal(order({ ...failed, dbMode: 'docker', withSeed: true })[0], '설치');
});
