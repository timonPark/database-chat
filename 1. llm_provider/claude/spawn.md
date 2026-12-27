# Claude CLI Spawn

서버가 Claude Code CLI를 자식 프로세스로 실행하는 방식과, 스트림 이벤트를 SSE로 중계하는 규약을 정리합니다.

## 왜 CLI를 스폰하는가

- **구독 인증 재사용.** 로컬 `claude` CLI에 로그인된 세션(구독)을 그대로 사용하므로 서버 코드에 API 키가 필요 없습니다.
- **출력 형식 제공.** CLI가 이벤트 스트림을 주므로 서버는 최종 텍스트만 꺼내면 됩니다. 도구는 쓰지 않습니다.

## 실행 인자

기준 구현: `templates/mac/claude-mongodb/server.ts`

```ts
const child = spawn(
  'claude',
  [
    '-p', promptText,                          // (최근 대화 메타 +) 사용자 메시지
    '--allowedTools', '__none__',              // 미리 허용하는 도구 없음 (Windows 는 아래의 CLAUDE_GUARD_ARGS)
    '--system-prompt', buildSystemPrompt(limit),
    '--output-format', 'stream-json',
    '--verbose',                               // stream-json 필수
    '--max-turns', '1',                        // 쿼리 JSON 한 번만 출력
    '--model', CLAUDE_MODEL,
  ],
  { stdio: ['ignore', 'pipe', 'pipe'], env: CLAUDE_CHILD_ENV },
);
```

| 인자 | 목적 |
| --- | --- |
| `-p <message>` | 원샷 프롬프트 실행 (대화형 REPL 미사용) |
| `--allowedTools __none__` | (Mac) 미리 허용하는 도구가 없음. 도구를 끄는 것은 아닙니다 ([막는 방법](#도구를-막는-방법)) |
| `--tools "" --strict-mcp-config` | (Windows) `CLAUDE_GUARD_ARGS`. 내장 도구를 모두 끄고 사용자의 MCP 서버를 쓰지 않음 |
| `--system-prompt` | 스키마와 출력 형식 주입 ([system-prompt.md](./system-prompt.md)) |
| `--output-format stream-json` | 이벤트 단위 JSON 라인 출력 (`--verbose`와 함께 써야 함) |
| `--max-turns 1` | 한 번만 응답 |
| `--model` | 모델 ID (`CLAUDE_MODEL`로 변경) |

`CLAUDE_CHILD_ENV`는 `DB_HOST`, `DB_USER_PASSWORD` 같은 접속 정보를 지운 환경변수입니다.

Windows 템플릿은 `claude.exe` 절대경로로 실행하고 시스템 프롬프트를 `--system-prompt-file`로 넘깁니다 ([Windows 플랫폼 스펙](../../docs/windows-platform-spec.md)).

`stdio: ['ignore', 'pipe', 'pipe']` — stdin은 사용하지 않고 stdout/stderr만 캡처합니다. Windows 템플릿은 `['pipe', 'pipe', 'pipe']`로 열고 사용자 메시지를 stdin으로 보냅니다(명령줄 길이 제한).

### 도구를 막는 방법

2026-12-27에 Windows 11, Claude Code 2.1.356, `claude-haiku-4-5-20251001`에서 확인했습니다(#221, #367). Mac에서는 실행해 보지 않았습니다.

- `--allowedTools`는 묻지 않고 허용할 도구를 더하는 인자입니다. 없는 이름만 적어도 도구는 켜져 있고, 사용자가 `~/.claude/settings.json`에서 `Bash`를 허용했으면 채팅에서도 실행됩니다. `node`로 `.env`를 고치거나 옮길 수 있었습니다.
- `.claude/settings.local.json`의 거부 규칙은 `cat .env`처럼 적어 둔 모양만 막습니다. `--allowedTools Bash`로 돌면 `node`나 `grep -r`로 `.env`가 읽힙니다.
- **Windows**: `--tools ""`로 내장 도구를 모두 끄고 `--strict-mcp-config`로 사용자의 MCP 서버를 쓰지 않습니다. 원본은 `templates/shared/windows/claude/scripts/run-claude.ts`의 `CLAUDE_GUARD_ARGS`이고, 서버와 스크립트가 함께 씁니다. 사용자 설정이 `Bash`를 허용해도 도구가 없습니다. 스크립트는 LLM의 답을 받아 부탁한 파일만 씁니다.
- **Mac**: 채팅은 `--allowedTools __none__ --max-turns 1`, 스크립트는 `--allowedTools Bash`입니다. 위의 두 빈틈이 남아 있습니다.
- 거부 규칙 파일은 두 OS 모두 필요합니다. 질문에 적은 `@.env`는 도구가 아니라 Claude Code가 붙이는 것이라, 도구를 꺼도 이 규칙이 막습니다. 그래서 프로젝트 폴더에서 실행합니다. `@docker/docker-compose.yml`처럼 규칙에 없는 파일은 붙습니다.
- 이 옵션을 모르는 옛 CLI는 `unknown option` 오류로 끝납니다. 옵션을 빼고 다시 실행하지 않고 `claude update`를 안내합니다.
- 답이 출력 한도를 넘으면 Claude Code가 이어서 답하고, `result` 이벤트에는 마지막 조각만 남습니다. 긴 답을 받는 스크립트는 `assistant` 이벤트의 글을 모두 이어 씁니다.

## 이벤트 스트림 파싱

Claude CLI는 stdout에 **JSON Lines**를 출력합니다. 한 줄이 하나의 이벤트이며, 서버는 개행 기준으로 버퍼링해서 파싱합니다.

```ts
child.stdout!.on('data', (data: Buffer) => {
  lineBuffer += data.toString();
  const lines = lineBuffer.split('\n');
  lineBuffer = lines.pop() ?? '';       // 마지막 미완성 라인은 다음 청크로 이월
  for (const line of lines) {
    if (!line.trim()) continue;
    try {
      const event = JSON.parse(line) as ClaudeEvent;
      handleClaudeEvent(event);
      if (event.type === 'result' && event.subtype === 'success') {
        finalResult = event.result ?? '';
      }
    } catch { /* 파싱 불가 라인 무시 */ }
  }
});
```

### 이벤트 타입

| `type` | 의미 | 처리 |
| --- | --- | --- |
| `system` | 세션 시작 알림 | `progress: 준비 중...` 1회 전송 |
| `assistant` | 어시스턴트 응답 텍스트 | 진행 문구 전송 |
| `result` | 최종 응답 완료 | `subtype === 'success'`일 때 `result` 필드가 쿼리 JSON 텍스트 |

## 응답을 쿼리로 실행하기

프로세스가 끝나면(`close`) 서버가 최종 텍스트를 처리합니다. LLM은 다시 호출되지 않습니다.

1. `extractJsonFromText()`로 JSON 객체를 꺼냅니다.
2. `kind`가 `clarify`면 `message`를 그대로 보여 주고 끝냅니다. 쿼리 JSON이 아니면 `error`를 보냅니다.
3. 쿼리를 검사하고 실행합니다. SQL은 허용한 접두어로 시작하는지 확인하고, MongoDB는 쓰기 stage를 막습니다.
4. 결과를 `result-data`로 브라우저에 보냅니다.

## SSE 중계

서버는 아래 이벤트를 브라우저에 보내고, 마지막에 `data: [DONE]`으로 스트림을 닫습니다. 문자열은 `{ type, message }`, 객체는 `{ type, data }` 모양입니다.

| `type` | 내용 |
| --- | --- |
| `progress` | 진행 문구 |
| `query` | 실행할 쿼리 (`{ endpoint, requestBody }`) |
| `log` | 쿼리 JSON 원문 |
| `result-data` | 조회 결과 (행, 컬럼 정보, 건수). LLM을 거치지 않습니다 |
| `result` | 완료 신호. 되묻기(`clarify`)면 그 문장 |
| `error` / `cancelled` | 오류 / 사용자가 중지함 |
| `assistant-saved` / `export-promoted` | 채팅 세션 저장 알림 |

## 취소 처리

진행 중인 프로세스를 `Map<requestId, ChildProcess>`에 등록해 두고 `POST /chat/cancel`로 `child.kill()`을 호출합니다:

```ts
const activeJobs = new Map<string, ChildProcess>();
if (requestId) activeJobs.set(requestId, child);

child.on('close', (code, signal) => {
  if (requestId) activeJobs.delete(requestId);
  if (signal === 'SIGKILL' || signal === 'SIGTERM') {
    send('cancelled', '조회가 중지되었습니다.');
  } else if (code !== 0 && !finalResult) {
    send('error', 'Claude 프로세스 실행 실패: ' + stderr.slice(0, 200));
  } else {
    // JSON 추출 → 쿼리 실행 → result-data 전송 (위의 "응답을 쿼리로 실행하기")
  }
});
```

## 오류 처리

- `child.on('error', err)` — CLI 미설치 시 `err.code === 'ENOENT'`로 감지해 안내 문구 반환.
- `stderr` 누적 후, exit code 0이 아니고 `finalResult`도 비어 있으면 앞 200자를 클라이언트에 전달.

## 새 DB 조합 템플릿 만들 때 체크리스트

1. `spawn('claude', [...])` 호출부 재사용 — 인자·플래그를 임의로 바꾸지 않습니다. Windows는 `CLAUDE_GUARD_ARGS`를 씁니다.
2. `buildSystemPrompt`만 해당 DB(SQL/NoSQL)에 맞춰 재작성 ([system-prompt.md](./system-prompt.md)).
3. `activeJobs` 취소 로직과 SSE 프로토콜은 그대로 유지 — 프런트엔드가 이 형식을 전제로 합니다.
