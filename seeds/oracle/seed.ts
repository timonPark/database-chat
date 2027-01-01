// Oracle 공식 샘플 HR 스키마를 넣는다. https://github.com/oracle/db-sample-schemas
import { docker, dockerInput, dockerOutput, download, printTables, runSeed, updateEnv, waitUntilReady } from './docker-seed.js';

const CONTAINER = '{{PROJECT_NAME}}-oracle';
const SERVICE = 'FREEPDB1';
const HR_PASSWORD = 'hr';
const SCRIPTS_URL = 'https://raw.githubusercontent.com/oracle/db-sample-schemas/main/human_resources';
const SCRIPTS = ['hr_create.sql', 'hr_populate.sql', 'hr_code.sql'];
const SCRIPT_DIR = '/tmp/hr';
const sqlplus = (...login: string[]): string[] => ['exec', '-i', CONTAINER, 'sqlplus', '-S', ...login];

// 원본 hr_install.sql 은 비밀번호를 물어보므로, 계정은 직접 만들고 나머지 스크립트만 부른다.
// 통계를 모아야 extract-schema 가 정확한 건수를 뽑는다.
const INSTALL = `WHENEVER SQLERROR EXIT FAILURE
SET ECHO OFF FEEDBACK OFF VERIFY OFF HEADING OFF

BEGIN
   EXECUTE IMMEDIATE 'DROP USER hr CASCADE';
EXCEPTION WHEN OTHERS THEN
   IF SQLCODE != -1918 THEN RAISE; END IF;
END;
/

CREATE USER hr IDENTIFIED BY "${HR_PASSWORD}" DEFAULT TABLESPACE users QUOTA UNLIMITED ON users;
GRANT CREATE MATERIALIZED VIEW, CREATE PROCEDURE, CREATE SEQUENCE, CREATE SESSION, CREATE SYNONYM,
      CREATE TABLE, CREATE TRIGGER, CREATE TYPE, CREATE VIEW TO hr;

ALTER SESSION SET CURRENT_SCHEMA=HR;
ALTER SESSION SET NLS_LANGUAGE=American;
ALTER SESSION SET NLS_TERRITORY=America;

${SCRIPTS.map((name) => `@${SCRIPT_DIR}/${name}`).join('\n')}

COMMIT;
EXEC DBMS_STATS.GATHER_SCHEMA_STATS('HR');
EXIT;
`;
const LIST = `SET HEADING OFF FEEDBACK OFF PAGESIZE 0
SELECT table_name FROM user_tables ORDER BY table_name;
EXIT;
`;

await runSeed('Oracle HR', CONTAINER, async () => {
  // 이미지의 healthcheck.sh 는 PDB 서비스까지 올라와야 0 으로 끝난다
  await waitUntilReady(CONTAINER, ['/opt/oracle/healthcheck.sh']);
  docker('exec', CONTAINER, 'mkdir', '-p', SCRIPT_DIR);
  for (const name of SCRIPTS) docker('cp', await download(`${SCRIPTS_URL}/${name}`), `${CONTAINER}:${SCRIPT_DIR}/${name}`);

  console.log('🔄 HR 스키마 설치 중...');
  dockerInput(sqlplus(`sys/changeme@localhost/${SERVICE}`, 'as', 'sysdba'), INSTALL);

  updateEnv({ DB_USER_NAME: 'hr', DB_USER_PASSWORD: HR_PASSWORD, DB_SERVICE_NAME: SERVICE });
  printTables(dockerOutput(sqlplus(`hr/${HR_PASSWORD}@localhost/${SERVICE}`), LIST));
});
