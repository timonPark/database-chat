# `agy` CLI Spawn

서버가 Antigravity CLI(`agy`)를 자식 프로세스로 실행하는 방식과, 응답을 SSE로 중계하는 규약을 정리합니다. 배경은 [README.md](./README.md) 참조.

## 왜 CLI를 스폰하는가

- **구독 인증 재사용.** `agy login` 또는 Antigravity IDE 로그인으로 keyring에 저장된 토큰을 `agy`가 그대로 사용하므로 서버 코드에 API 키가 필요 없습니다.
- **도구는 쓰지 않습니다.** 프롬프트에서 명령 실행을 금지하고, `--sandbox`로 셸을 제한합니다. 파일 읽기는 막지 않으므로 도구를 모두 거부합니다 ([막는 방법](#도구를-막는-방법)).

## 실행 인자 (`agy --help` v1.2.5 기준)

| 목적 | `agy` 인자 | 비고 |
| --- | --- | --- |
| 원샷 프롬프트 실행 | `-p, --print` | 프롬프트는 마지막 positional 인자로 전달 |
| 이벤트 스트림 | `--output-format stream-json` | NDJSON 이벤트 스트림 (Claude 스타일 파싱 가능) |
| 터미널 제한 | `--sandbox` | 항상 넣습니다. 도구를 자동 승인하는 `--dangerously-skip-permissions`는 **넣지 마세요** |
| 도구 거부 | `--settings <json>` | `--sandbox`와 함께 `AGY_GUARD_ARGS`로 넣습니다. 원본은 Mac이 `templates/shared/mac/gemini/scripts/cli-guard.ts`, Windows가 `templates/shared/windows/gemini/scripts/run-agy.ts`입니다. 하나를 고치면 다른 것도 맞는지 봅니다 |
| 모델 지정 | `--model <id>` | `agy models`로 목록 확인 ([models.md](./models.md)) |
| 추론 강도 | `--effort low\|medium\|high` | 모델별 지원 여부 상이 |
| 타임아웃 | `--print-timeout <duration>` | 서버는 `GEMINI_PRINT_TIMEOUT` (기본 `5m`) 을 넘김 |
| 대화 이어가기 | `-c, --continue` / `--conversation <id>` | 서버는 사용하지 않음 (매 요청 신규) |
| 시스템 프롬프트 | (없음) | **프롬프트 앞에 인라인** (Codex 스타일) — [system-prompt.md](./system-prompt.md) 참고 |
| 최대 턴 수 | (없음) | 프롬프트의 "JSON 하나만 출력하고 종료" 규칙으로 통제 |

## Spawn 뼈대 (Claude 스타일 · stream-json 파싱)

```ts
import { spawn, type ChildProcess } from 'node:child_process';

const child: ChildProcess = spawn(resolveAgyCli(), [
  '-p', buildGeminiPrompt(message.trim(), limit, recentContext),
  '--output-format', 'stream-json',
  '--model', GEMINI_MODEL,
  ...AGY_GUARD_ARGS,  // scripts/cli-guard.ts (Windows 는 scripts/run-agy.ts)
  '--print-timeout', GEMINI_PRINT_TIMEOUT,
], { stdio: ['ignore', 'pipe', 'pipe'], env: AGY_CHILD_ENV, cwd: CLI_WORKDIR });
```

`buildGeminiPrompt`는 [system-prompt.md](./system-prompt.md)의 인라인 방식을 사용합니다.

`CLI_WORKDIR`는 `.env`가 없는 빈 임시 폴더이고(#219), `AGY_CHILD_ENV`는 DB 접속 정보를 지운 환경변수입니다.

stdout을 개행으로 나눠 NDJSON 이벤트를 읽습니다. 이벤트 이름은 Claude와 다릅니다.

| `event` | 처리 |
| --- | --- |
| `init` | 진행 문구 전송 |
| `step_update` | 응답 작성이 시작되면 진행 문구 전송 |
| `result` | `result.status === 'SUCCESS'`일 때 `result.response`가 쿼리 JSON 텍스트 |

서버가 그 텍스트를 읽어 실행하는 순서는 [Claude spawn.md](../claude/spawn.md#응답을-쿼리로-실행하기)와 같습니다.

### 도구를 막는 방법

Mac 템플릿(#358)과 Windows 템플릿(#359)의 서버와 스크립트에 적용했습니다.

2026-12-25~26, agy 1.6.4, macOS 에서 확인했습니다 (#220, #358). Windows 11 에서는 2026-12-26, agy 1.6.4 로 확인했고(#359), 거기서 확인한 항목에는 "Windows 도 같음"을 적었습니다. 다른 버전은 확인하지 못했습니다. `--settings`가 없는 옛 버전에서는 실행이 실패하고, 앱은 업데이트를 안내합니다.

- `--sandbox`는 셸만 제한합니다. 파일 보기 도구는 작업 폴더 밖의 파일도 읽습니다. Windows 도 같음. Windows 에서는 셸 명령(`Select-String`)으로도 `.env` 의 값이 나온 적이 있습니다.
- `--settings '{"permissions":{"deny":["read_file(*)","write_file(*)","command(*)","read_url(*)","execute_url(*)","download_url(*)","mcp(*)"]}}'`를 주면 그 실행에서만 이 도구들이 막히고 전역 설정은 바뀌지 않습니다(Windows 도 같음). `--dangerously-skip-permissions`보다 deny 가 이깁니다.
- `read_file(.env)`만 막으면 셸의 `cat .env`로 읽힙니다. `command(*)`도 막습니다. Mac 에서는 `--sandbox`로도 막혔지만 Windows 에서는 `--sandbox`만으로 막히지 않습니다.
- 프로젝트 폴더의 `.agents/settings.json`, `.gemini/settings.json`에 넣은 권한 규칙은 듣지 않습니다.
- 거부 규칙은 하위 에이전트에도 적용됩니다. 막지 않으면 하위 에이전트가 읽고, 막으면 3번 모두 거부됐습니다. Windows 에서는 한 번 부탁했고 거부됐습니다.
- 브라우저 도구는 확인하지 못했습니다. 문서는 `execute_url`과 `download_url` 규칙을 따른다고 합니다.
- `agy`는 모르는 규칙 이름을 오류 없이 무시합니다([문서](https://antigravity.google/docs/cli/permissions)). 이름을 고치면 실제로 막히는지 다시 확인하세요.
- 작업 폴더의 `.env`를 스스로 읽지는 않습니다.

## SSE 프로토콜

Claude 템플릿과 같은 이벤트를 보냅니다 ([목록](../claude/spawn.md#sse-중계)).

## 취소 처리

`Map<requestId, ChildProcess>`에 프로세스를 등록해 두고 `POST /chat/cancel`에서 `child.kill()`. Claude/Codex 코드를 그대로 복제하세요.

## 오류 처리

- `child.on('error', err)` — CLI 미설치 시 `err.code === 'ENOENT'`로 감지해 안내 문구를 보냅니다.
- `stderr` 누적 후 실패 시 앞 200자를 클라이언트에 전달. Mac 템플릿은 업데이트 안내도 붙입니다.

## 새 DB 조합 템플릿 만들 때 체크리스트

1. Claude 템플릿의 `server.ts`를 복제해 spawn 대상을 `claude` → `agy`로 교체.
2. 위 [실행 인자] 표대로 인자 세팅 (`stream-json`, `--sandbox` 필수).
3. `buildSystemPrompt` → 인라인 방식으로 프롬프트 앞에 결합 ([system-prompt.md](./system-prompt.md)).
4. 해당 DB(SQL/NoSQL)에 맞춰 스키마 요약·출력 형식 재작성.
5. `activeJobs` 취소 로직과 SSE 프로토콜은 그대로 유지.
