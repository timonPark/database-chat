// agy 가 프로젝트의 .env(DB 비밀번호)를 읽거나 쓰지 못하게 하는 인자.
// --sandbox 는 셸만 제한하고 파일 읽기 도구는 막지 않으므로 도구를 모두 거부한다. 전역 설정은 바뀌지 않는다.
// generate-schema.sh 에도 같은 인자가 있다. 고치면 함께 고친다.

const DENIED_TOOLS: string[] = [
  'read_file(*)', 'write_file(*)', 'command(*)', 'read_url(*)', 'execute_url(*)', 'download_url(*)', 'mcp(*)',
];

export const AGY_GUARD_ARGS: string[] = ['--sandbox', '--settings', JSON.stringify({ permissions: { deny: DENIED_TOOLS } })];

export const AGY_UPDATE_HINT: string = '\n모르는 옵션이라는 오류면 `agy update` 로 Antigravity CLI 를 업데이트한 뒤 다시 시도하세요.';
