// PostgreSQL 샘플 dvdrental 을 복원한다. https://www.postgresqltutorial.com/postgresql-getting-started/postgresql-sample-database/
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { docker, dockerOutput, download, printTables, runSeed, unzip, updateEnv, waitUntilReady } from './docker-seed.js';

const CONTAINER = '{{PROJECT_NAME}}-postgres';
const DATABASE = 'dvdrental';
const DVDRENTAL_URL = 'https://neon.com/postgresqltutorial/dvdrental.zip';
const TAR_IN_CONTAINER = '/tmp/dvdrental.tar';
const psql = (database: string, ...args: string[]): string[] =>
  ['exec', '-e', 'PGOPTIONS=--client-min-messages=warning', CONTAINER, 'psql', '-U', 'dbuser', '-d', database, ...args];

/** pg_restore 는 tar 형식을 파일로 줘야 순서를 바꿔 읽을 수 있어, 표준 입력 대신 컨테이너로 복사한다. */
function copyTar(tar: Buffer): void {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'dvdrental-'));
  try {
    writeFileSync(path.join(dir, 'dvdrental.tar'), tar);
    docker('cp', path.join(dir, 'dvdrental.tar'), `${CONTAINER}:${TAR_IN_CONTAINER}`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

await runSeed('PostgreSQL dvdrental', CONTAINER, async () => {
  // 첫 기동 때의 임시 서버는 소켓만 받는다. TCP 로 물어야 진짜 서버를 기다린다
  await waitUntilReady(CONTAINER, ['pg_isready', '-h', '127.0.0.1', '-U', 'dbuser', '-q']);
  copyTar(unzip(await download(DVDRENTAL_URL), 'dvdrental.tar'));

  console.log('🔄 데이터 복원 중... (시간이 걸릴 수 있습니다)');
  docker(...psql('postgres', '-q', '-c', `DROP DATABASE IF EXISTS ${DATABASE}`));
  docker(...psql('postgres', '-q', '-c', `CREATE DATABASE ${DATABASE}`));
  docker('exec', CONTAINER, 'pg_restore', '-U', 'dbuser', '-d', DATABASE, '--no-owner', '--no-privileges', TAR_IN_CONTAINER);

  updateEnv({ DB_DATABASE: DATABASE });
  const list = "SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename";
  printTables(dockerOutput(psql(DATABASE, '-At', '-c', list)));
});
