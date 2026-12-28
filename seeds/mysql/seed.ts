// MySQL 공식 샘플 Sakila 를 넣고, 읽기만 하는 계정 dbuser 를 만든다. https://dev.mysql.com/doc/sakila/en/
import { randomBytes } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import {
  PROJECT_DIR, dockerInput, dockerOutput, download, printTables, runSeed, unzip, updateEnv, waitUntilReady,
} from './docker-seed.js';

const CONTAINER = '{{PROJECT_NAME}}-mysql';
const SAKILA_URL = 'https://downloads.mysql.com/docs/sakila-db.zip';
// localhost 는 소켓을 써서 TCP 가 열리기 전에도 통과한다. 접속을 받을 때까지 기다리려면 127.0.0.1 이어야 한다
const HOST = ['-h', '127.0.0.1', '-uroot'];
const MYSQL = ['exec', '-i', '-e', 'MYSQL_PWD=changeme', CONTAINER, 'mysql', ...HOST];

const createReader = (password: string): string => `
DROP USER IF EXISTS 'dbuser'@'%';
CREATE USER 'dbuser'@'%' IDENTIFIED BY '${password}';
GRANT SELECT ON sakila.* TO 'dbuser'@'%';
FLUSH PRIVILEGES;
`;

function saveCredentials(password: string): void {
  const today = new Date().toISOString().slice(0, 10);
  writeFileSync(path.join(PROJECT_DIR, '.credentials'), `# MySQL 접속 정보 — ${today}
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=sakila
DB_USER_NAME=dbuser
DB_USER_PASSWORD=${password}
`);
  console.log('✔  접속 정보 저장 → .credentials');
}

await runSeed('MySQL Sakila', CONTAINER, async () => {
  await waitUntilReady(CONTAINER, ['mysqladmin', 'ping', ...HOST, '-pchangeme', '--silent']);
  const zip = await download(SAKILA_URL);

  console.log('🔄 스키마 적용 중...');
  dockerInput(MYSQL, unzip(zip, 'sakila-db/sakila-schema.sql'));
  console.log('🔄 데이터 적용 중... (시간이 걸릴 수 있습니다)');
  dockerInput(MYSQL, unzip(zip, 'sakila-db/sakila-data.sql'));

  const password = randomBytes(16).toString('hex');
  dockerInput(MYSQL, createReader(password));
  console.log('✔  dbuser 생성 완료 (SELECT 권한만 부여)');
  saveCredentials(password);
  updateEnv({ DB_DATABASE: 'sakila', DB_USER_NAME: 'dbuser', DB_USER_PASSWORD: password }, '.credentials');
  printTables(dockerOutput([...MYSQL, '-N', 'sakila', '-e', 'SHOW TABLES']));
});
