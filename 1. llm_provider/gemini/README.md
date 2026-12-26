# Gemini — LLM Provider 레퍼런스

`create-database-chat` 스캐폴딩이 생성하는 Gemini 기반 템플릿(`gemini-mongodb`, `gemini-mysql`, `gemini-postgresql`, `gemini-oracle`, `gemini-mssql`)이 **Antigravity CLI(`agy`)** 를 어떻게 사용하는지 기술한 참조 문서 세트입니다.

## 배경: 왜 `gemini` CLI가 아니라 `agy`인가

Google이 개인 계정(Pro 포함)의 `@google/gemini-cli` 사용을 정책적으로 차단(`IneligibleTierError`)했고, 구독 기반 헤드리스 호출은 **Antigravity CLI(`agy`)** 로만 가능합니다.

## 핵심 원칙

- **인증은 `agy` CLI에 위임한다.** 서버 코드에는 API 키가 들어가지 않습니다. `agy login` 또는 Antigravity IDE에서 Google 계정으로 로그인해 발급된 keyring 토큰을 그대로 사용하며, 서버는 `child_process.spawn('agy', ...)`로 CLI를 실행합니다.
- **LLM은 쿼리만 쓰고 서버가 실행한다.** 채팅에서 `agy`는 도구 없이 쿼리 JSON 텍스트 하나만 출력하고, 서버가 그것을 읽어 검사한 뒤 DB를 조회해 결과를 브라우저로 보냅니다. LLM은 DB, 서버 엔드포인트, 조회한 데이터 행에 접근하지 않습니다. DB 자격증명은 서버에만 있고, 자식 프로세스의 환경변수에서도 `DB_*` 접속 정보를 지웁니다. Mac 템플릿은 채팅과 스크립트 모두 도구를 거부하므로 LLM이 절대 경로로도 `.env`를 읽거나 쓰지 못합니다 ([막는 방법](./spawn.md#도구를-막는-방법)). Windows 템플릿은 아직 샌드박스, 빈 작업 폴더, 프롬프트 규칙으로만 막고, `npm run schema`와 MongoDB의 `npm run erd`를 LLM이 도구를 쓸 수 있는 설정(`--dangerously-skip-permissions`)으로 실행합니다 ([#359](https://github.com/timonPark/database-chat/issues/359)). SQL DB의 `npm run erd`는 LLM을 부르지 않습니다.
- **SSE 프로토콜은 Claude/Codex 템플릿과 동일하게 유지한다.** 프런트엔드가 이 이벤트 형식과 `[DONE]` 마커를 전제로 합니다. 이벤트 목록은 [`../claude/spawn.md`](../claude/spawn.md#sse-중계) 참고.

## 네이밍 정책

- **템플릿 폴더 / 조합명 / 사용자 노출 문구**: `gemini-*` 유지
  - 이유: 사용자 관점에서 사용하는 모델은 Gemini 계열이고, `agy`는 내부 실행 도구일 뿐
- **내부 spawn 타겟**: `agy` (`spawn.md` 참고)
- **`.env` 변수 접두어**: `GEMINI_*` 유지 (모델 지정 등 의미상 Gemini)

## 자매 문서와의 관계

Gemini 템플릿은 구조적으로 Claude 템플릿을 기준으로 삼습니다:

- `agy`는 `--output-format stream-json` 을 지원하므로 **Claude 스타일(스트림 파싱 후 SSE 중계)** 을 선택합니다.
- 시스템 프롬프트 주입은 `agy`에 별도 플래그가 없으므로 **Codex 스타일(프롬프트 앞에 인라인)** 을 선택합니다.

## 문서 구성

| 파일 | 내용 |
| --- | --- |
| [`spawn.md`](./spawn.md) | `agy` 프로세스 실행 인자·이벤트 수집·취소 처리 |
| [`system-prompt.md`](./system-prompt.md) | 시스템 프롬프트 구조와 DB별 커스터마이즈 지점 |
| [`models.md`](./models.md) | 지원 모델 ID와 선택 기준 |
| [`env.md`](./env.md) | `.env` 변수와 기본값 |

## 참고 링크

- Antigravity: <https://antigravity.google>
- 기준 구현: [`templates/mac/gemini-mongodb/server.ts`](../../templates/mac/gemini-mongodb/server.ts)
- 자매 문서: [`../claude/README.md`](../claude/README.md), [`../codex/README.md`](../codex/README.md)
