# Codex CLI Spawn

서버가 OpenAI Codex CLI를 자식 프로세스로 실행하는 방식과, 최종 응답을 파일에서 읽어 SSE로 중계하는 규약을 정리합니다.

## 왜 CLI를 스폰하는가

- **구독 인증 재사용.** 로컬 `codex` CLI에 로그인된 ChatGPT 구독 세션을 그대로 사용하므로 서버 코드에 API 키가 필요 없습니다.
- **도구는 쓰지 않습니다.** 프롬프트에서 명령 실행을 금지하고, `--sandbox read-only`로 쓰기를 막습니다. 읽기는 막지 않으므로 도구를 끕니다 ([막는 방법](#도구와-읽기-범위를-막는-방법)).

## CLI 경로 탐색

Codex CLI는 GUI 앱(`ChatGPT.app`) 번들 안에 설치되는 경우가 많아 PATH에 없을 수 있습니다. 후보 경로를 순서대로 시도합니다:

기준 구현: `templates/mac/codex-mongodb/server.ts`

```ts
const CODEX_CLI_PATHS: string[] = [
  process.env.CODEX_CLI_PATH ?? '',
  'codex',
  '/Applications/ChatGPT.app/Contents/Resources/codex',
].filter(Boolean);

function resolveCodexCli(): string {
  for (const candidate of CODEX_CLI_PATHS) {
    try {
      execSync(`"${candidate}" --version`, { stdio: 'ignore' });
      return candidate;
    } catch { /* 다음 후보 확인 */ }
  }
  return 'codex';
}
```

`--version`이 성공하는 첫 후보를 사용합니다. 모두 실패하면 문자열 `'codex'`를 반환해 `spawn`이 `ENOENT`를 던지도록 두고, 사용자에게 안내 문구를 표시합니다.

## 실행 인자

기준 구현: `templates/mac/codex-mongodb/server.ts`

```ts
const outputPath = path.join(os.tmpdir(), `codex-out-${crypto.randomUUID()}.txt`);
const codexArgs: string[] = [
  'exec',
  '--skip-git-repo-check',
  '--ephemeral',
  ...CODEX_GUARD_ARGS,  // scripts/cli-guard.ts (Windows 는 scripts/run-codex.ts)
  '--output-last-message', outputPath,
  '--model', CODEX_MODEL,
  buildCodexPrompt(promptText, limit),  // 프롬프트는 positional
];

const child = spawn(resolveCodexCli(), codexArgs, {
  stdio: ['ignore', 'pipe', 'pipe'], env: CODEX_CHILD_ENV, cwd: CLI_WORKDIR,
});
```

| 인자 | 목적 |
| --- | --- |
| `exec` | 원샷 실행 서브커맨드 (대화형 REPL 미사용) |
| `--skip-git-repo-check` | git repo가 아닌 폴더에서도 실행 |
| `--ephemeral` | CLI 세션 파일을 남기지 않음 |
| `CODEX_GUARD_ARGS` | `--sandbox read-only`(읽기 전용 샌드박스. `danger-full-access`로 바꾸지 마세요)와 도구를 끄는 인자. 원본은 Mac이 `templates/shared/mac/codex/scripts/cli-guard.ts`, Windows가 `templates/shared/windows/codex/scripts/run-codex.ts`입니다. 하나를 고치면 다른 것도 맞는지 봅니다 |
| `--output-last-message <path>` | 최종 응답을 지정 파일에 저장 (핵심) |
| `--model` | 모델 ID (`CODEX_MODEL`로 변경) |
| positional | 시스템 프롬프트 + 사용자 메시지를 합친 최종 프롬프트 |

`CLI_WORKDIR`는 빈 임시 폴더입니다. read-only 샌드박스도 파일은 읽을 수 있으므로 `.env`가 있는 프로젝트 폴더에서 실행하지 않습니다 (#219). `CODEX_CHILD_ENV`는 DB 접속 정보를 지운 환경변수입니다.

Windows 템플릿은 프롬프트를 인자가 아니라 stdin으로 넘깁니다.

Claude와 달리 `--system-prompt` 플래그가 없으므로 시스템 규칙을 프롬프트 앞에 인라인으로 붙입니다. [`system-prompt.md`](./system-prompt.md) 참고.

### 도구와 읽기 범위를 막는 방법

Mac 템플릿에 적용했습니다 (#358). 서버와 `generate-schema.sh`, MongoDB의 인덱스·ERD 스크립트가 모두 `CODEX_GUARD_ARGS`를 쓰고, 파일은 응답 텍스트를 받은 스크립트가 저장합니다. Windows 템플릿도 서버와 스크립트 모두 같은 인자를 쓰고 같은 방법으로 저장합니다 (#359).

2026-12-25~26, codex-cli 0.178.0-alpha.5, macOS 에서 확인했습니다 (#220, #358). Windows 11 에서는 2026-12-26, codex-cli 0.180.0 으로 확인했고(#359), 거기서 확인한 항목에는 "Windows 도 같음"을 적었습니다. 다른 버전은 확인하지 못했습니다.

- `--sandbox read-only`는 셸 실행을 막지 않습니다. 쓰기만 막으므로 절대 경로의 `.env`가 읽힙니다. Windows 도 같음.
- **셸이 필요 없으면(지금 템플릿의 모든 호출)** `--disable shell_tool`과 `--ignore-user-config`를 함께 줍니다. 앞의 것만 주면 사용자 설정의 MCP 서버로 파일을 읽을 수 있습니다. `view_image`, `apps`, `plugins`, `multi_agent`, `browser_use`, `computer_use`, `image_generation`, `in_app_browser` 등도 기본으로 켜져 있으므로 함께 끕니다.
  - `--ignore-user-config`를 줘도 로그인은 유지되지만, 사용자가 `config.toml`에 둔 프록시와 모델 제공자 설정도 빠집니다. Windows 에서도 로그인은 유지됩니다.
  - 그 버전에 없는 이름을 `--disable`에 주면 실행이 실패합니다. 막지 않은 채로 다시 실행하지 말고 업데이트를 안내합니다 (Mac `CODEX_UPDATE_HINT`, Windows `outdatedMessage()`). Windows 도 같음.
  - `gpt-5.6-luna` 는 `--disable multi_agent`를 줘도 하위 에이전트 도구가 남습니다(Windows 에서 확인). 하위 에이전트에도 셸이 없어 파일은 읽지 못합니다.
- **셸이 꼭 필요하면** [권한 프로필](https://developers.openai.com/codex/permissions.md)(Beta)을 씁니다. `--sandbox`를 함께 주면 프로필이 무시됩니다.
  - `[permissions.<이름>.filesystem.":workspace_roots"]`의 `"**/.env" = "deny"`는 **작업 폴더 안의 `.env`만** 막습니다. `:workspace`나 `:read-only`를 이어받으면 작업 폴더 밖의 `.env`는 절대 경로로 읽힙니다.
  - 밖까지 막으려면 이어받지 않고 `":minimal" = "read"`와 작업 폴더만 허용합니다. `/private/tmp`는 `:minimal`에 들어 있어 읽힙니다.
  - `.env.local`, `.credentials`처럼 이름이 다른 파일은 이 규칙에 걸리지 않으므로 따로 적습니다. Docker로 만든 앱은 `docker/docker-compose.yml`과 `scripts/seed.sh`(Windows 는 `scripts/seed.ts`)에도 같은 비밀번호가 있고 `data/`에는 조회한 데이터가 있어 빠뜨리기 쉽습니다. 그래서 템플릿은 이 방법을 쓰지 않습니다.
  - Windows 에서는 읽을 폴더를 좁힌 프로필로 실행되지 않는 PC 가 있습니다 ([이유](../../docs/windows-platform-spec.md#13-cli-의-기본-제한은-env-읽기를-막지-않는다)).
- 작업 폴더의 `.env`를 스스로 읽지는 않습니다.

## 최종 응답 수집

stdout은 진행 신호로만 쓰고 파싱하지 않습니다. **최종 응답은 `--output-last-message`가 쓴 파일에서 읽습니다.**

```ts
let progressSent = false;

child.stdout!.on('data', () => {
  if (!progressSent) {
    progressSent = true;
    send('progress', '쿼리 생성 중...');
  }
});

child.on('close', (code, signal) => {
  const finalResult = fs.existsSync(outputPath)
    ? fs.readFileSync(outputPath, 'utf-8')
    : '';

  if (signal === 'SIGKILL' || signal === 'SIGTERM') {
    send('cancelled', '조회가 중지되었습니다.');
  } else if (code !== 0 && !finalResult) {
    send('error', 'Codex 프로세스 실행 실패: ' + stderr.slice(0, 200));
  } else {
    // JSON 추출 → 쿼리 실행 → result-data 전송
  }

  try { fs.unlinkSync(outputPath); } catch { /* 무시 */ }
});
```

- 최종 응답은 쿼리 JSON입니다. 서버가 읽어 실행하는 순서는 [Claude spawn.md](../claude/spawn.md#응답을-쿼리로-실행하기)와 같습니다.
- 세션 종료 후 임시 파일은 반드시 삭제합니다.

## SSE 프로토콜

Claude 템플릿과 같은 이벤트를 보냅니다 ([목록](../claude/spawn.md#sse-중계)).

## 취소 처리

`Map<requestId, ChildProcess>`에 프로세스를 등록해 두고 `POST /chat/cancel`에서 `child.kill()`:

```ts
const activeJobs = new Map<string, ChildProcess>();

if (requestId) activeJobs.set(requestId, child);

child.on('close', () => {
  if (requestId) activeJobs.delete(requestId);
  // ...
});
```

## 오류 처리

- `child.on('error', err)` — CLI 미설치 시 `err.code === 'ENOENT'`로 감지해 "Codex CLI가 설치되어 있지 않습니다." 반환.
- `stderr` 누적 후, exit code 0이 아니고 최종 결과도 비어 있으면 앞 200자를 클라이언트에 전달. Mac 템플릿은 업데이트 안내도 붙입니다.

## 새 DB 조합 템플릿 만들 때 체크리스트

1. `spawn(resolveCodexCli(), codexArgs)` 호출부와 CLI 경로 탐색 로직을 재사용합니다.
2. `buildSystemPrompt` + `buildCodexPrompt`만 해당 DB(SQL/NoSQL)에 맞춰 재작성 ([system-prompt.md](./system-prompt.md)).
3. `--output-last-message` 파일 기반 응답 수집과 SSE 프로토콜은 그대로 유지 — 프런트엔드가 이 형식을 전제로 합니다.
4. Claude 템플릿과 달리 stream-json 이벤트 핸들러는 필요 없습니다.
