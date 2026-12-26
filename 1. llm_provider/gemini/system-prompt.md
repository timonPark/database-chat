# Gemini 시스템 프롬프트

Gemini 템플릿의 시스템 프롬프트도 Claude/Codex와 동일한 구조를 따릅니다. `agy`는 `--system-prompt` 유사 플래그가 없으므로 **Codex 스타일(프롬프트 앞에 인라인)** 을 채택합니다.

## 주입 방식: 인라인

```ts
function buildGeminiPrompt(message: string, limit: number = 20, recentContext: string = ''): string {
  const userBlock: string = recentContext ? `${recentContext}\n\n${message}` : message;
  return `${buildSystemPrompt(limit)}

[사용자 질문]
${userBlock}`;
}
```

이 문자열을 `-p` 인자로 넘깁니다 ([spawn.md](./spawn.md)).

## 프롬프트 구조

`buildSystemPrompt`의 구조와 출력 형식(JSON)은 [`../claude/system-prompt.md`](../claude/system-prompt.md)와 같습니다.

## `agy` 관점의 유의점

- **도구 차단.** Mac 템플릿은 `--settings`로 도구를 모두 거부합니다 ([spawn.md](./spawn.md)). Windows 템플릿은 아직 거부하지 않습니다 ([#359](https://github.com/timonPark/database-chat/issues/359)). `--sandbox`는 셸만 제한하고, 빈 작업 폴더는 상대 경로만 막습니다. 프롬프트의 "도구·명령 실행 없음" 규칙을 유지하세요. `--dangerously-skip-permissions`는 도구를 자동 승인하므로 넣지 않습니다.
- **최대 턴 제한 없음.** "정확히 하나의 JSON 객체만 출력하고 종료" 규칙을 유지해 한 번에 끝나게 합니다.
- **사고 과정 섞임 방지.** Antigravity는 에이전트 성향이 강해 설명을 덧붙이기 쉽습니다. JSON 앞뒤에 아무것도 붙이지 말라는 규칙을 유지하세요.

## 커스터마이즈 지점

새 `gemini-<db>` 템플릿을 만들 때 바꿔야 할 것:

1. `buildSystemPrompt`의 역할 한 줄과 DB 이름
2. 스키마 요약/가이드 소스 파서 (Mongo는 컬렉션, SQL은 테이블)
3. 출력 형식 (`collection`+`filter`/`pipeline` vs `sql`)
4. DB 방언별 규칙 (Extended JSON, EXPLAIN, `TOP` vs `LIMIT` 등)

주입 방식(인라인)과 `spawn` 인자, SSE 프로토콜은 프로젝트 전역에서 일관되게 유지하세요.

## 스키마 정보 소스

- **인덱스 파일**: `./index.md` — 자연어 키워드 → 이름 매핑 요약.
- **스키마 상세**: `./collections/<name>.md` (Mongo) 또는 `./tables/<name>.md` (SQL).
- **스키마 생성 프롬프트**: `seeds/mongodb/generate-schema-prompt.<provider>.md` — Gemini용은 `.gemini.md` 파일을 `agy -p` 로 검증하며 작성 (#12 참조).
