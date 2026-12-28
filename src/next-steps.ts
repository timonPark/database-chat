// 프로젝트를 만든 뒤 보이는 "Next steps". 적힌 순서대로 하면 schema 를 실행할 때 .env 에 맞는 접속 정보가 있어야 한다.

export interface NextStepsOptions {
  /** 의존성 설치가 실패했을 때만: 다시 실행할 설치 명령 */
  failedInstallCommand: string | null;
  envCopyCommand: string;
  packageManager: string;
  dbMode: 'existing' | 'docker';
  database: string;
  withSeed: boolean;
}

const OWN_DATABASE = 'DB_DATABASE: 데이터베이스를 먼저 만들고 그 이름';

// Docker 로 만든 DB 의 접속 정보. "의 값"은 docker-compose.yml 에 있는 그 이름의 값이다.
const DOCKER_CONNECTION: Record<string, string[]> = {
  mongodb: [
    'DB_DATABASE: MONGO_INITDB_DATABASE 의 값',
    'DB_USER_NAME: MONGO_INITDB_ROOT_USERNAME 의 값',
    'DB_USER_PASSWORD: MONGO_INITDB_ROOT_PASSWORD 의 값',
  ],
  mysql: [OWN_DATABASE, 'DB_USER_NAME: root', 'DB_USER_PASSWORD: MYSQL_ROOT_PASSWORD 의 값'],
  postgresql: [
    'DB_DATABASE: POSTGRES_DB 의 값',
    'DB_USER_NAME: POSTGRES_USER 의 값',
    'DB_USER_PASSWORD: POSTGRES_PASSWORD 의 값',
  ],
  oracle: ['DB_SERVICE_NAME: FREEPDB1', 'DB_USER_NAME: APP_USER 의 값', 'DB_USER_PASSWORD: APP_USER_PASSWORD 의 값'],
  mssql: [OWN_DATABASE, 'DB_USER_NAME: SA', 'DB_USER_PASSWORD: MSSQL_SA_PASSWORD 의 값'],
};

// seed(Mac 은 seed.sh, Windows 는 seed.ts)가 계정과 비밀번호까지 채우는 DB. 나머지는 DB_DATABASE 만 채우고, 계정은 .env.example 의 값이 맞다.
export const SEED_FILLS_ACCOUNT = new Set(['mysql', 'oracle']);

function connectionSteps({ dbMode, database, withSeed }: NextStepsOptions): string[] {
  if (dbMode === 'existing') return ['# .env 를 열어 DB 접속 정보를 입력하세요'];
  if (withSeed && SEED_FILLS_ACCOUNT.has(database)) return ['# .env 를 열어 seed 가 채운 DB 접속 정보를 확인하세요'];
  const connection = DOCKER_CONNECTION[database].map((line) => `#   ${line}`);
  if (!withSeed) return ['# .env 를 열어 docker/docker-compose.yml 의 DB 접속 정보를 입력하세요', ...connection];
  return [
    '# .env 를 열어 DB 접속 정보를 확인하고, seed 가 채우지 않는 비밀번호를 docker/docker-compose.yml 에서 찾아 입력하세요',
    ...connection.filter((line) => line.includes('DB_USER_PASSWORD')),
  ];
}

export function nextSteps(options: NextStepsOptions): string[] {
  const { failedInstallCommand, envCopyCommand, packageManager, dbMode, database, withSeed } = options;
  return [
    ...(failedInstallCommand ? [`${failedInstallCommand}   # 의존성 설치 실패 — 원인 해결 후 먼저 실행`] : []),
    ...(dbMode === 'docker' ? ['docker compose -f docker/docker-compose.yml up -d'] : []),
    envCopyCommand,
    ...(withSeed ? [`${packageManager} run seed   # 샘플 데이터 마이그레이션 (DB 기동 후 실행)`] : []),
    ...connectionSteps(options),
    `${packageManager} run schema   # DB 스키마 자동 추출 → index.md / ${database === 'mongodb' ? 'collection' : 'table'}-mapping.md 생성`,
    `${packageManager} start`,
  ];
}
