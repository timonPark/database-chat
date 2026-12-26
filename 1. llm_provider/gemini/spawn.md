# `agy` CLI Spawn

서버가 Antigravity CLI(`agy`)를 자식 프로세스로 실행하는 방식과, 응답을 SSE로 중계하는 규약을 정리합니다. 배경은 [README.md](./README.md) 참조.

## 왜 CLI를 스폰하는가

- **구독 인증 재사용.** `agy login` 또는 Antigravity IDE 로그인으로 keyring에 저장된 토큰을 `agy`가 그대로 사용하므로 서버 코드에 API 키가 필요 없습니다.
- **도구는 쓰지 않습니다.** 프롬프트에서 명령 실행을 금지하고, `--sandbox`로 셸을 제한합니다. Windows 템플릿은 도구도 모두 거부합니다. Mac 템플릿은 아직 거부하지 않아 파일을 읽을 수 있습니다 ([막는 방법](#도구를-막는-방법)).

## 실행 인자 (`agy --help` v1.2.5 기준)

| 목적 | `agy` 인자 | 비고 |
| --- | --- | --- |
| 원샷 프롬프트 실행 | `-p, --print` | 프롬프트는 마지막 positional 인자로 전달 |
| 이벤트 스트림 | `--output-format stream-json` | NDJSON 이벤트 스트림 (Claude 스타일 파싱 가능) |
| 터미널 제한 | `--sandbox` | 항상 넣습니다. 도구를 자동 승인하는 `--dangerously-skip-permissions`는 **넣지 마세요** |
| 도구 거부 | `--settings <json>` | Windows 템플릿이 넣습니다(`AGY_BLOCK_ARGS`). [막는 방법](#도구를-막는-방법) |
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
  '--sandbox',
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

| OS | 적용 | 확인 |
| --- | --- | --- |
| Windows | 서버와 스크립트에 적용 (#359). `templates/shared/windows/gemini/scripts/run-agy.ts` | 2026-12-26, agy 1.6.4, Windows 11 |
| Mac | 아직 적용하지 않음 | 2026-12-25, agy 1.6.4 (#220) |

다른 버전은 확인하지 못했습니다. `--settings`가 없는 옛 버전에서는 실행이 실패합니다. Windows 템플릿은 이때 `agy update`를 안내하고, 옵션을 빼고 다시 실행하지 않습니다. 아래에서 OS 를 적지 않은 것은 두 OS 에서 같았습니다.

- `--sandbox`는 셸만 제한합니다. 파일 보기 도구는 작업 폴더 밖의 파일도 읽습니다.
- `--settings '{"permissions":{"deny":["read_file(*)","write_file(*)","command(*)","read_url(*)","execute_url(*)","download_url(*)","mcp(*)"]}}'`를 주면 그 실행에서만 이 도구들이 막히고 전역 설정은 바뀌지 않습니다. `--dangerously-skip-permissions`보다 deny 가 이깁니다(Mac 에서 확인).
- `read_file(.env)`만 막으면 셸의 `cat .env`로 읽힙니다(Mac 에서 확인). `command(*)`도 막습니다. Windows 의 `--sandbox`는 셸로 `.env` 를 여는 것을 거부할 때도 있고 셸 검색으로 값이 나올 때도 있었습니다.
- 프로젝트 폴더의 `.agents/settings.json`, `.gemini/settings.json`에 넣은 권한 규칙은 듣지 않습니다(Mac 에서 확인).
- 위 목록에 없는 파일 검색, 폴더 목록, 브라우저 도구는 Windows 에서 한 번씩 부탁했을 때 부를 수 있는 도구로 나오지 않았습니다. Mac 에서는 시험하지 않았습니다.
- 작업 폴더의 `.env`를 스스로 읽지는 않습니다(Mac 에서 확인).

## SSE 프로토콜

Claude 템플릿과 같은 이벤트를 보냅니다 ([목록](../claude/spawn.md#sse-중계)).

## 취소 처리

`Map<requestId, ChildProcess>`에 프로세스를 등록해 두고 `POST /chat/cancel`에서 `child.kill()`. Claude/Codex 코드를 그대로 복제하세요.

## 오류 처리

- `child.on('error', err)` — CLI 미설치 시 `err.code === 'ENOENT'`로 감지해 안내 문구를 보냅니다.
- `stderr` 누적 후 실패 시 앞 200자를 클라이언트에 전달.

## 새 DB 조합 템플릿 만들 때 체크리스트

1. Claude 템플릿의 `server.ts`를 복제해 spawn 대상을 `claude` → `agy`로 교체.
2. 위 [실행 인자] 표대로 인자 세팅 (`stream-json`, `--sandbox` 필수, Windows 는 `AGY_BLOCK_ARGS`).
3. `buildSystemPrompt` → 인라인 방식으로 프롬프트 앞에 결합 ([system-prompt.md](./system-prompt.md)).
4. 해당 DB(SQL/NoSQL)에 맞춰 스키마 요약·출력 형식 재작성.
5. `activeJobs` 취소 로직과 SSE 프로토콜은 그대로 유지.
