# Codex 시스템 프롬프트

Codex CLI는 Claude의 `--system-prompt` 같은 별도 플래그가 없습니다. 대신 시스템 규칙을 사용자 메시지 앞에 인라인으로 붙여 하나의 positional 프롬프트로 전달합니다.

## 조립 방식

기준 구현: `templates/mac/codex-mongodb/server.ts`

```ts
function buildCodexPrompt(message: string, limit: number = 20): string {
  return `${buildSystemPrompt(limit)}

[사용자 질문]
${message}`;
}
```

- 앞부분: `buildSystemPrompt`가 만든 시스템 규칙(Claude 템플릿과 동일 구조).
- 마지막: `[사용자 질문]` 헤더 + 실제 사용자 메시지.

`spawn` 인자 끝에 이 문자열을 positional로 넘깁니다:

```ts
codexArgs.push('--model', CODEX_MODEL);
codexArgs.push(buildCodexPrompt(promptText, limit));
```

## 프롬프트 구조

`buildSystemPrompt`의 구조와 출력 형식(JSON)은 [`../claude/system-prompt.md`](../claude/system-prompt.md)와 같습니다.

## Claude 대비 유의점

- **도구 차단 방식이 다름.** Claude는 `--allowedTools __none__`으로 막지만 Codex는 그런 플래그가 없어 Mac 템플릿은 `--disable`로 도구를 하나씩 끕니다 ([spawn.md](./spawn.md)). Windows 템플릿은 아직 끄지 않습니다 ([#359](https://github.com/timonPark/database-chat/issues/359)). `--sandbox read-only`는 쓰기만 막고, 빈 작업 폴더는 상대 경로만 막습니다. 프롬프트의 "도구·명령 실행 없음" 규칙도 유지하세요.
- **최대 턴 인자가 없음.** "정확히 하나의 JSON 객체만 출력하고 종료" 규칙을 유지해 한 번에 끝나게 합니다.

## 커스터마이즈 지점

새 `codex-<db>` 템플릿을 만들 때 바꿔야 할 것:

1. `buildSystemPrompt`의 역할 한 줄과 DB 이름
2. 스키마 요약/가이드 소스 파서 (Mongo는 컬렉션, SQL은 테이블)
3. 출력 형식 (`collection`+`filter`/`pipeline` vs `sql`)
4. DB 방언별 규칙 (Extended JSON, EXPLAIN, `TOP` vs `LIMIT` 등)

`buildCodexPrompt` 래퍼, `spawn` 인자, 파일 기반 응답 수집, SSE 프로토콜은 절대 바꾸지 마세요. 프런트엔드가 그 계약에 의존합니다.

## 스키마 정보 소스

- **인덱스 파일**: `./index.md` — 자연어 키워드 → 이름 매핑 요약.
- **스키마 상세**: `./collections/<name>.md` (Mongo) 또는 `./tables/<name>.md` (SQL).
- **스키마 생성 프롬프트**: `seeds/mongodb/generate-schema-prompt.codex.md` — Codex `exec`로 스키마 문서를 자동 생성할 때 사용하는 프롬프트 (기존 `.claude.md` 버전과 짝).
