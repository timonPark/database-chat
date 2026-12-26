// Codex 가 프로젝트의 .env(DB 비밀번호)를 읽거나 쓰지 못하게 하는 codex exec 인자. 모든 호출은 응답 텍스트만 받는다.
// --sandbox read-only 만으로는 절대 경로의 파일이 읽히므로 도구를 끈다.
// generate-schema.sh 에도 같은 인자가 있다. 고치면 함께 고친다.

const DISABLED_FEATURES: string[] = [
  'shell_tool', 'view_image', 'apps', 'plugins', 'multi_agent', 'browser_use', 'computer_use',
  'image_generation', 'in_app_browser', 'tool_suggest', 'hooks', 'goals',
];

// --ignore-user-config: 사용자가 codex 에 붙인 MCP 서버로 파일을 읽지 못하게 한다. 로그인은 유지된다.
export const CODEX_GUARD_ARGS: string[] = [
  '--sandbox', 'read-only',
  '--ignore-user-config',
  ...DISABLED_FEATURES.flatMap((feature) => ['--disable', feature]),
  '-c', 'web_search="disabled"',
];

export const CODEX_UPDATE_HINT: string = '\n모르는 옵션이나 기능이라는 오류면 `codex update` 로 Codex CLI 를 업데이트한 뒤 다시 시도하세요.';
