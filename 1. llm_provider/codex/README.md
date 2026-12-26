# Codex — LLM Provider 레퍼런스

`create-database-chat` 스캐폴딩이 생성하는 Codex 기반 템플릿(`codex-mongodb`, `codex-mysql`, `codex-postgresql`, `codex-oracle`, `codex-mssql`)이 OpenAI Codex CLI를 어떻게 사용하는지 기술한 참조 문서 세트입니다.

새로운 `codex-<db>` 조합 템플릿을 만들거나 기존 템플릿을 수정할 때 이 문서를 참고하세요.

## 핵심 원칙

- **인증은 Codex CLI에 위임한다.** 서버 코드에는 API 키가 들어가지 않습니다. ChatGPT Plus/Team 구독으로 로컬 `codex` CLI에 로그인한 상태를 전제로 하며, 서버는 `child_process.spawn`으로 CLI를 실행합니다.
- **LLM은 쿼리만 쓰고 서버가 실행한다.** 채팅에서 Codex는 도구 없이 쿼리 JSON 텍스트 하나만 출력하고, 서버가 그것을 읽어 검사한 뒤 DB를 조회해 결과를 브라우저로 보냅니다. LLM은 DB, 서버 엔드포인트, 조회한 데이터 행에 접근하지 않습니다. DB 자격증명은 서버에만 있고, 자식 프로세스의 환경변수에서도 `DB_*` 접속 정보를 지웁니다. Windows 템플릿은 채팅과 스크립트 모두 도구를 끄고 실행합니다. Mac 템플릿은 도구 자체를 끄는 설정이 아직 없어 채팅은 샌드박스, 빈 작업 폴더, 프롬프트 규칙으로만 막고, `npm run schema`와 MongoDB의 `npm run erd`는 LLM이 도구를 쓸 수 있는 설정(`--sandbox workspace-write`)으로 실행합니다 ([막는 방법](./spawn.md#도구와-읽기-범위를-막는-방법)). SQL DB의 `npm run erd`는 LLM을 부르지 않습니다.
- **최종 응답은 파일로 받는다.** `--output-last-message <path>` 플래그로 임시 파일에 최종 응답을 쓰게 하고, `close` 이벤트에서 그 파일을 읽어 SSE로 중계합니다.

## Claude와 다른 점

Claude 문서와 비교해 이해하면 빠릅니다:

| 항목 | Claude | Codex |
| --- | --- | --- |
| 서브커맨드 | `-p <message>` | `exec <positional message>` |
| 시스템 프롬프트 | `--system-prompt` 별도 인자 | 프롬프트에 인라인으로 붙임 (`buildCodexPrompt`) |
| 실시간 이벤트 | `--output-format stream-json` | 쓰지 않음 — stdout은 progress 신호로만 사용 |
| 최종 응답 | `result` 이벤트의 `result` 필드 | `--output-last-message`가 쓴 파일 |
| 툴 제한 | `--allowedTools __none__` | `--sandbox read-only`(쓰기만 막음) + 빈 임시 폴더에서 실행. Windows 는 도구도 끔(`--disable`, `--ignore-user-config`), Mac 은 아직 끄지 않음 |
| CLI 경로 탐색 | `claude` (PATH) | `CODEX_CLI_PATH` → `codex` → `/Applications/ChatGPT.app/Contents/Resources/codex` |

## 문서 구성

| 파일 | 내용 |
| --- | --- |
| [`spawn.md`](./spawn.md) | Codex CLI 프로세스 실행 인자·CLI 경로 탐색·취소 처리 |
| [`system-prompt.md`](./system-prompt.md) | 시스템 프롬프트 인라인 구조와 DB별 커스터마이즈 지점 |
| [`models.md`](./models.md) | 지원 모델 ID와 선택 기준 |
| [`env.md`](./env.md) | `.env` 변수와 기본값 |

## 참고 링크

- Codex CLI: <https://github.com/openai/codex>
- 기준 구현: [`templates/mac/codex-mongodb/server.ts`](../../templates/mac/codex-mongodb/server.ts)
- 자매 문서: [`../claude/README.md`](../claude/README.md)
