# Claude 시스템 프롬프트

`--system-prompt` 인자로 전달하는 프롬프트의 구조와 각 DB 템플릿의 커스터마이즈 지점을 설명합니다. Codex와 Gemini 템플릿도 같은 구조를 씁니다.

기준 구현: `templates/mac/claude-mongodb/server.ts`, `templates/mac/claude-mysql/server.ts` (`buildSystemPrompt`)

## 프롬프트 구조

```
1. 역할 한 줄      — "<DB> 조회 쿼리 생성기. ... 정확히 하나의 JSON 객체만 출력하고 종료."
2. 절대 규칙       — JSON 외의 글 금지, 도구·명령 실행 금지, 결과는 볼 수 없음
3. 출력 형식       — 쿼리 JSON, 되묻기 JSON
4. 스키마 요약     — 테이블/컬렉션 목록 + 한 줄 설명
5. 선택 가이드     — 이름 | 자연어 키워드 | 주요 필드 | 설명
6. 전체 컬럼/필드  — Mac 템플릿만. 민감 컬럼 이름은 제외
7. 비즈니스 정의   — Mac 템플릿만. definitions.md 원문 (파일이 있을 때)
8. 규칙            — 민감 컬럼 제외, 건수 제한, DB 방언 규칙
```

## 출력 형식

LLM은 아래 JSON 가운데 하나만 텍스트로 출력합니다. 서버가 이것을 읽어 실행합니다.

SQL (MySQL/PostgreSQL/Oracle/MSSQL):

```json
{"kind":"sql","sql":"SELECT ... LIMIT 20"}
```

MongoDB:

```json
{"kind":"query","collection":"<이름>","filter":{},"projection":{},"limit":20}
{"kind":"aggregate","collection":"<이름>","pipeline":[{"$match":{}},{"$limit":20}]}
```

스키마에 없는 개념을 물었을 때 (Mac 템플릿만):

```json
{"kind":"clarify","message":"무엇이 없는지와 대신 조회할 수 있는 것"}
```

## 규칙

모든 템플릿 공통:

- 비밀번호 같은 민감 컬럼은 조회에서 제외
- 건수는 사용자가 말한 수를 쓰되 서버가 넘긴 `limit` 이하

DB별:

- **MongoDB**: Extended JSON (`$date`, `$oid`, `$numberDecimal`), `$lookup` 뒤 중복 제거
- **SQL**: 조회 구문만 허용, DB 방언에 맞는 건수 제한 (`LIMIT`, `FETCH FIRST`, `TOP`)

프롬프트의 규칙만 믿지 않습니다. 쓰기 쿼리 차단과 민감 컬럼 제거는 서버도 합니다.

## 스키마 정보 소스

LLM은 파일을 열지 않습니다. 서버가 읽어 프롬프트에 넣습니다.

- `index.md` — 스키마 요약
- `collection-mapping.md` (MongoDB) / `table-mapping.md` (SQL) — 선택 가이드
- `collections/<name>.md` / `tables/<name>.md` — 전체 컬럼/필드, 결과 표의 컬럼 이름
- `definitions.md` — 비즈니스 정의 ([ADR 0004](../../docs/adr/0004-user-owned-business-definitions.md))

Mac 템플릿은 같은 Session의 최근 대화를 사용자 메시지 앞에 붙입니다. 질문, 쿼리, 컬럼, 건수, 되묻기 같은 답변 문장만 넣고 데이터 행은 넣지 않습니다 ([ADR 0002](../../docs/adr/0002-llm-session-memory-scope.md)).

## 커스터마이즈 지점

새 `claude-<db>` 템플릿을 만들 때 바꿔야 할 것:

1. 역할 한 줄의 DB 이름
2. 스키마 요약/가이드 소스 (MongoDB는 컬렉션, SQL은 테이블)
3. 출력 형식 (`collection`+`filter`/`pipeline` vs `sql`)
4. DB 방언별 규칙

도구 차단 인자, SSE 이벤트 형식, 취소 로직은 그대로 둡니다.
