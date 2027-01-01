// Windows 에서 만든 프로젝트에 들어가는 README. Mac 의 것은 index.ts 의 buildReadme() 가 만든다.

import { SEED_FILLS_ACCOUNT } from './next-steps.js';

type Row = [name: string, description: string, value?: string];

interface ReadmeOptions {
  projectName: string;
  provider: string;
  database: string;
  dbMode: 'existing' | 'docker';
  withSeed: boolean;
}

const DATABASES: Record<string, { label: string; port: string; dockerAccount: string }> = {
  mongodb:    { label: 'MongoDB',    port: '27017', dockerAccount: 'DB_DATABASE=mydb\nDB_USER_NAME=root\nDB_USER_PASSWORD=changeme' },
  mysql:      { label: 'MySQL',      port: '3306',  dockerAccount: 'DB_DATABASE=<직접 만든 데이터베이스 이름>\nDB_USER_NAME=root\nDB_USER_PASSWORD=changeme' },
  postgresql: { label: 'PostgreSQL', port: '5432',  dockerAccount: 'DB_DATABASE=mydb\nDB_USER_NAME=dbuser\nDB_USER_PASSWORD=changeme' },
  oracle:     { label: 'Oracle',     port: '1521',  dockerAccount: 'DB_SERVICE_NAME=FREEPDB1\nDB_USER_NAME=dbuser\nDB_USER_PASSWORD=changeme' },
  mssql:      { label: 'MSSQL',      port: '1433',  dockerAccount: 'DB_DATABASE=<직접 만든 데이터베이스 이름>\nDB_USER_NAME=SA\nDB_USER_PASSWORD=Changeme1!' },
};

const PROVIDERS: Record<string, { label: string; cli: string; install: string; login: string; settings: Row[] }> = {
  claude: {
    label: 'Claude',
    cli: 'claude',
    install: 'irm https://claude.ai/install.ps1 | iex',
    login: 'claude auth login',
    settings: [
      ['CLAUDE_MODEL', 'Claude 모델', 'claude-haiku-4-5-20251001'],
      ['CLAUDE_MAX_TURNS', '현재 쓰이지 않음 (서버는 항상 1턴으로 실행)', '10'],
      ['CLAUDE_CLI_PATH', 'Claude CLI 경로. 자동으로 찾지 못할 때만, 따옴표 없이', '(선택)'],
    ],
  },
  gemini: {
    label: 'Gemini',
    cli: 'agy',
    install: 'irm https://antigravity.google/cli/install.ps1 | iex',
    login: 'agy login',
    settings: [
      ['GEMINI_MODEL', 'Gemini 모델 (`agy models` 로 목록 확인)', 'gemini-4-hydrogen-low'],
      ['GEMINI_PRINT_TIMEOUT', 'agy 응답 제한 시간', '5m'],
      ['AGY_CLI_PATH', 'agy CLI 경로. 자동으로 찾지 못할 때만, 따옴표 없이', '(선택)'],
    ],
  },
  codex: {
    label: 'Codex',
    cli: 'codex',
    install: 'irm https://chatgpt.com/codex/install.ps1 | iex',
    login: 'codex login',
    settings: [
      ['CODEX_MODEL', 'Codex 모델', 'gpt-5.6-luna'],
      ['CODEX_CLI_PATH', 'Codex CLI 경로. 자동으로 찾지 못할 때만, 따옴표 없이', '(선택)'],
    ],
  },
};

const CONFIG_NOTE = '- **프록시나 모델 제공자를 `~\\.codex\\config.toml` 에 설정했을 때**: 이 프로젝트는 Codex 가 `.env` 를 읽지 못하게 하려고 그 파일을 쓰지 않습니다. 거기에 둔 설정은 이 앱에 적용되지 않습니다.\n';

function table(rows: Row[]): string {
  return rows.map(([name, description, value]) => `| \`${name}\` | ${description} |${value ? ` \`${value}\` |` : ''}`).join('\n');
}

interface Schema { entity: string; entityDir: string; mappingFile: string }

const MONGO_SCHEMA: Schema = { entity: '컬렉션', entityDir: 'collections', mappingFile: 'collection-mapping.md' };
const SQL_SCHEMA: Schema = { entity: '테이블', entityDir: 'tables', mappingFile: 'table-mapping.md' };

function settingRows(provider: string, database: string, { mappingFile }: Schema): Row[] {
  return [
    ['PORT', '서버 포트', '3111'],
    ['DB_HOST', 'DB 호스트', 'localhost'],
    ['DB_PORT', 'DB 포트', DATABASES[database].port],
    database === 'oracle' ? ['DB_SERVICE_NAME', 'Oracle 서비스명', '—'] : ['DB_DATABASE', '데이터베이스명', '—'],
    ['DB_USER_NAME', 'DB 계정', '—'],
    ['DB_USER_PASSWORD', 'DB 비밀번호', '—'],
    ...(database === 'mysql' ? [
      ['DB_ALLOW_PUBLIC_KEY_RETRIEVAL', '다른 컴퓨터의 MySQL 8 에 TLS 없이 접속하려면 true. 비밀번호가 샐 수 있으니 믿을 수 있는 네트워크에서만', '(선택)'],
    ] as Row[] : []),
    [database === 'mongodb' ? 'COLLECTION_MAPPING_FILE' : 'TABLE_MAPPING_FILE', '자연어 키워드 매핑 파일', `./${mappingFile}`],
    ...PROVIDERS[provider].settings,
  ];
}

function endpointRows(database: string, { entity }: Schema): Row[] {
  return [
    ['POST /chat', '질문을 LLM 에 보내고 답을 스트리밍 (SSE)'],
    ['POST /chat/cancel', '진행 중인 LLM 프로세스 중단'],
    ['POST /db-query', '쿼리를 직접 실행 (테스트용)'],
    ...(database === 'mongodb' ? [['POST /db-aggregate', 'aggregate pipeline 을 직접 실행 (테스트용)']] as Row[] : []),
    ['POST /db-export', '엑셀 내보내기용 전체 조회'],
    ['GET /meta', '스키마 인덱스의 마지막 갱신 시각'],
    ['GET /meta/table-info', `${entity} 목록 (화면의 모달용)`],
    ['GET /meta/table/:name', `${entity} 하나의 상세 (화면의 모달용)`],
    ['GET /meta/erd', 'ERD (화면의 모달용)'],
    ['GET /sessions', '대화(Session) 목록'],
    ['POST /sessions', '새 Session'],
    ['PATCH /sessions/:id', 'Session 이름 바꾸기'],
    ['DELETE /sessions/:id', 'Session 과 그 엑셀 파일 삭제'],
    ['GET /sessions/:id/messages', 'Session 의 메시지'],
    ['POST /sessions/:id/messages', '메시지 추가'],
    ['GET /sessions/:id/exports', 'Session 의 엑셀 파일 목록'],
    ['GET /exports/:id/download', '엑셀 파일 다시 받기'],
    ['DELETE /exports/:id', '엑셀 파일 삭제'],
  ];
}

function fileRows({ entity, entityDir, mappingFile }: Schema): Row[] {
  return [
    ['server.ts', '서버'],
    ['public\\index.html', '채팅 화면'],
    ['scripts\\extract-schema.ts', 'DB 에서 스키마 추출'],
    ['scripts\\generate-schema.ts', '스키마 추출 → LLM 호출 → 인덱스 생성'],
    ['scripts\\generate-erd.ts', 'ERD 생성'],
    ['index.md', `${entity} 목록 (자동 생성)`],
    [mappingFile, '자연어 키워드 매핑 (자동 생성)'],
    [entityDir, `${entity}별 상세 (자동 생성)`],
    ['.env.example', '환경변수 예시'],
  ];
}

/** 샘플 데이터를 고르지 않았을 때: 빈 DB 의 계정 */
function emptyDatabaseGuide(database: string, { entity }: Schema): string {
  return `\`.env\` 의 계정은 \`docker\\docker-compose.yml\` 에 있는 값입니다.

\`\`\`env
${DATABASES[database].dockerAccount}
\`\`\`

새 DB 는 비어 있습니다. ${entity}을 만든 뒤 스키마 인덱스를 생성하세요.`;
}

/** seed 가 계정과 비밀번호까지 채우는 DB 가 아니면 비밀번호는 직접 넣어야 한다 */
function sampleDataGuide(database: string): string {
  const password = DATABASES[database].dockerAccount.split('\n').find((line) => line.startsWith('DB_USER_PASSWORD='));
  const filled = SEED_FILLS_ACCOUNT.has(database)
    ? '`.env` 의 접속 정보는 모두 채워집니다.'
    : `\`.env\` 의 \`DB_DATABASE\` 가 채워집니다. 비밀번호는 \`${password}\` 로 직접 바꿉니다.`;
  return `DB 가 뜨면 샘플 데이터를 넣습니다. 처음에는 인터넷에서 내려받습니다.

\`\`\`powershell
copy .env.example .env    # .env 가 이미 있으면 건너뜁니다
npm.cmd run seed
\`\`\`

${filled}`;
}

function dockerGuide(database: string, withSeed: boolean, schema: Schema): string {
  return `
### Docker 로 만든 DB

[Docker Desktop](https://docs.docker.com/desktop/setup/install/windows-install/) 을 켠 뒤 DB 를 띄웁니다. 처음에는 준비에 몇 분 걸릴 수 있습니다.

\`\`\`powershell
docker compose -f docker/docker-compose.yml up -d
\`\`\`

${withSeed ? sampleDataGuide(database) : emptyDatabaseGuide(database, schema)}
`;
}

export function buildWindowsReadme({ projectName, provider, database, dbMode, withSeed }: ReadmeOptions): string {
  const db = DATABASES[database];
  const llm = PROVIDERS[provider];
  const schema = database === 'mongodb' ? MONGO_SCHEMA : SQL_SCHEMA;

  return `# ${projectName}

> **${llm.label} + ${db.label}** 자연어 데이터베이스 채팅 앱 (Windows)

## 준비

- Node.js 22.13 이상: <https://nodejs.org/>
- ${llm.label} CLI(\`${llm.cli}\`). PowerShell 에서 설치하고 한 번 로그인합니다.

\`\`\`powershell
${llm.install}
# 설치가 끝나면 PowerShell 창을 새로 열고
${llm.login}
\`\`\`
${dbMode === 'docker' ? dockerGuide(database, withSeed, schema) : ''}
## 빠른 시작

PowerShell 에서 이 폴더로 이동해 차례로 실행합니다. 패키지는 프로젝트를 만들 때 설치됐습니다.

\`\`\`powershell
copy .env.example .env    # .env 가 이미 있으면 건너뜁니다
notepad .env              # DB 접속 정보를 입력하고 저장합니다
npm.cmd run schema        # 스키마 인덱스를 만듭니다
npm.cmd start             # http://localhost:3111 (끝낼 때는 Ctrl+C)
\`\`\`

\`npm.cmd run schema\` 는 AI 모델과 업데이트 범위를 차례로 묻습니다. 둘 다 Enter 를 눌러 기본값을 고르면 됩니다. 테이블 수에 따라 몇 분 걸릴 수 있습니다.

PowerShell 의 기본 실행 정책은 \`npm\` 을 막습니다. \`npm.cmd\` 로 실행하면 정책을 바꾸지 않아도 됩니다.

### .bat 파일로 실행

탐색기에서 두 번 누르거나 PowerShell 에서 \`.\\schema.bat\` 처럼 실행합니다.

| 파일 | 하는 일 |
|------|------|
| \`install.bat\` | 패키지 설치, \`.env\` 생성, 서버 시작. 스키마 인덱스는 만들지 않습니다 |
| \`schema.bat\` | 스키마 인덱스 생성 (\`npm.cmd run schema\`) |
| \`start.bat\` | 서버 시작 (\`npm.cmd start\`) |
| \`erd.bat\` | ERD 생성 (\`npm.cmd run erd\`). \`schema.bat\` 다음에 실행합니다 |

\`.env\` 를 채운 뒤에는 \`schema.bat\`, \`start.bat\` 순서로 실행하면 됩니다.

## 대화 기록과 엑셀 파일

대화와 엑셀 파일은 이 폴더의 \`data\\\` 에 저장됩니다. 화면에서 Session 을 지우면 그 엑셀 파일도 지워집니다.

## 비즈니스 정의

"매출" 처럼 계산식이 정해진 말은 이 폴더에 \`definitions.md\` 를 만들어 적습니다. 정의 하나를 \`###\` 제목 하나로 쓰고, 8,000자까지 읽습니다. 저장하면 다음 질문부터 쓰입니다.

\`\`\`md
### 매출
취소한 주문을 뺀 주문 금액의 합계. (쓸 ${schema.entity}과 계산식을 적습니다)
\`\`\`

내용은 LLM 에 그대로 전달되므로 비밀번호나 개인정보를 적지 마세요.

## 환경변수 (.env)

| 변수명 | 설명 | 기본값 |
|--------|------|--------|
${table(settingRows(provider, database, schema))}

## API 엔드포인트

| 엔드포인트 | 설명 |
|-----------|------|
${table(endpointRows(database, schema))}

## 주요 파일

| 파일 | 설명 |
|------|------|
${table(fileRows(schema))}

## 문제 해결

- **${llm.label} CLI 를 찾지 못한다고 나올 때**: PowerShell 창을 새로 열고 \`${llm.cli} --version\` 이 되는지 봅니다. 다른 위치에 설치했으면 \`.env\` 의 \`${llm.settings.at(-1)![0]}\` 에 경로를 적습니다.
${provider === 'codex' ? CONFIG_NOTE : ''}- **그 밖의 문제**: [Windows 환경설정 가이드](https://github.com/timonPark/database-chat/blob/main/WINDOWS_SETUP.ko.md)
`;
}
