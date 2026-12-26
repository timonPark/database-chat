// Codex 가 프로젝트의 .env(DB 비밀번호)를 읽거나 쓰지 못하게 하는 codex exec 인자.
// --sandbox read-only 만으로는 절대 경로의 파일이 읽히므로 도구를 끈다.
// generate-schema.sh 에도 CODEX_TEXT_ONLY_ARGS 와 같은 인자가 있다. 고치면 함께 고친다.

const disable = (features: string[]): string[] => features.flatMap((feature) => ['--disable', feature]);

// --ignore-user-config: 사용자가 codex 에 붙인 MCP 서버로 파일을 읽지 못하게 한다. 로그인은 유지된다.
const NO_EXTRA_TOOLS: string[] = [
  '--ignore-user-config',
  ...disable([
    'view_image', 'apps', 'plugins', 'multi_agent', 'browser_use', 'computer_use',
    'image_generation', 'in_app_browser', 'tool_suggest', 'hooks', 'goals',
  ]),
  '-c', 'web_search="disabled"',
];

/** 응답 텍스트만 받는 호출 (채팅, 세션 이름, 스키마 생성) */
export const CODEX_TEXT_ONLY_ARGS: string[] = ['--sandbox', 'read-only', ...disable(['shell_tool']), ...NO_EXTRA_TOOLS];

/** Codex 가 프로젝트 폴더에 파일을 직접 쓰는 호출. --sandbox 를 함께 주면 권한 프로필이 무시된다. */
export const CODEX_WORKSPACE_ARGS: string[] = [
  '-c', 'default_permissions="project"',
  '-c', 'permissions={project={filesystem={":minimal"="read",":workspace_roots"={"."="write","**/.env"="deny","**/.env.*"="deny","**/.credentials"="deny"}}}}',
  ...NO_EXTRA_TOOLS,
];

export const CODEX_UPDATE_HINT: string = '\n모르는 옵션이나 기능이라는 오류면 `codex update` 로 Codex CLI 를 업데이트한 뒤 다시 시도하세요.';
