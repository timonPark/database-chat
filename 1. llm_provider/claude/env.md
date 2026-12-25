# Claude 환경 변수

`claude-<db>` 템플릿이 사용하는 Claude 관련 환경 변수입니다. DB 접속 변수(`DB_*`)는 각 DB 문서를 참고하세요.

## 변수 목록

| 변수 | 필수 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `CLAUDE_MODEL` | 아니오 | `claude-haiku-4-5-20251001` | `--model` 인자로 전달할 모델 ID. [models.md](./models.md) 참고. |
| `CLAUDE_MAX_TURNS` | 아니오 | `10` | **현재 쓰이지 않음.** `.env.example`에 남아 있지만 서버는 `--max-turns 1`로 고정해 실행합니다. |
| `CLAUDE_CLI_PATH` | 아니오 | — | `claude` 절대경로. **Windows 템플릿만 읽습니다.** 자동으로 찾지 못할 때 지정합니다 ([Windows 플랫폼 스펙](../../docs/windows-platform-spec.md) 1절). |

**API 키 변수는 없습니다.** 인증은 로컬 `claude` CLI에 로그인된 Claude 구독 세션이 담당합니다 (`claude` 명령을 한 번 실행해 OAuth 로그인 완료 상태 전제).

## `.env.example` 표준

```
# Claude 모델 (기본값: claude-haiku-4-5-20251001 / 고품질: claude-sonnet-4-6)
CLAUDE_MODEL=claude-haiku-4-5-20251001

# Claude 최대 턴 수 (기본값: 10)
CLAUDE_MAX_TURNS=10
```

기준 구현: [`templates/mac/claude-mongodb/.env.example`](../../templates/mac/claude-mongodb/.env.example).

## 서버 코드에서의 로딩

`templates/mac/claude-mongodb/server.ts`

```ts
const CLAUDE_MODEL: string = process.env.CLAUDE_MODEL ?? 'claude-haiku-4-5-20251001';
```

미설정 시 코드 내 기본값이 적용됩니다. `DB_*` 변수와 달리 부재 시 서버가 중단되지 않습니다.

## 인증 관련 트러블슈팅

`Claude 프로세스 실행 실패` 또는 `ENOENT`가 뜨는 경우:

1. `which claude` — CLI 설치 여부 확인.
2. `claude` (인자 없이) — 브라우저 OAuth로 로그인.
3. `claude -p "hello"` — 로그인 상태에서 원샷 응답이 나오는지 확인.

이 3단계가 통과되면 서버는 별도 인증 설정 없이 곧바로 동작합니다.

## 관련 문서

- [spawn.md](./spawn.md) — CLI를 실행하는 인자
- [models.md](./models.md) — `CLAUDE_MODEL`에 넣을 수 있는 값
