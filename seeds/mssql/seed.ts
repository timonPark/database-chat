// SQL Server 샘플 AdventureWorksLT2022 를 복원한다. https://github.com/microsoft/sql-server-samples
import { docker, dockerOutput, download, printTables, runSeed, updateEnv, waitUntilReady } from './docker-seed.js';

const CONTAINER = '{{PROJECT_NAME}}-mssql';
const DATABASE = 'AdventureWorksLT2022';
const BACKUP_URL = 'https://github.com/Microsoft/sql-server-samples/releases/download/adventureworks/AdventureWorksLT2022.bak';
const BACKUP_DIR = '/var/opt/mssql/backup';
const DATA_DIR = '/var/opt/mssql/data';

// -b 가 없으면 sqlcmd 는 쿼리가 실패해도 0 으로 끝난다
const sqlcmd = (query: string): string[] =>
  ['/opt/mssql-tools18/bin/sqlcmd', '-S', 'localhost', '-U', 'SA', '-P', 'Changeme1!', '-No', '-b', '-h', '-1', '-W', '-Q', query];

const RESTORE = `RESTORE DATABASE [${DATABASE}] FROM DISK = '${BACKUP_DIR}/${DATABASE}.bak'
WITH MOVE '${DATABASE}_Data' TO '${DATA_DIR}/${DATABASE}.mdf',
     MOVE '${DATABASE}_Log' TO '${DATA_DIR}/${DATABASE}_log.ldf',
     REPLACE, STATS = 10`;
const LIST = `SET NOCOUNT ON;
SELECT TABLE_SCHEMA + '.' + TABLE_NAME FROM [${DATABASE}].INFORMATION_SCHEMA.TABLES WHERE TABLE_TYPE = 'BASE TABLE' ORDER BY 1`;

await runSeed('SQL Server AdventureWorksLT2022', CONTAINER, async () => {
  await waitUntilReady(CONTAINER, sqlcmd('SELECT 1'));
  const backup = await download(BACKUP_URL);
  docker('exec', CONTAINER, 'mkdir', '-p', BACKUP_DIR);
  docker('cp', backup, `${CONTAINER}:${BACKUP_DIR}/${DATABASE}.bak`);

  console.log('🔄 데이터베이스 복원 중...');
  docker('exec', CONTAINER, ...sqlcmd(RESTORE));

  updateEnv({ DB_DATABASE: DATABASE });
  printTables(dockerOutput(['exec', CONTAINER, ...sqlcmd(LIST)]));
});
