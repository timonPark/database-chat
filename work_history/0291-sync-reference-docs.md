# #291 기준 문서를 현재 코드에 맞추기

| 항목 | 값 |
|---|---|
| 이슈 | https://github.com/timonPark/database-chat/issues/291 |
| 브랜치 | issue/291-sync-reference-docs |
| 이슈 카테고리 | DOCS |
| 시작 시간 | 2026-12-23 15:21 |
| 완료 시간 | 2026-12-23 17:19 |
| PR | https://github.com/timonPark/database-chat/pull/295 |

## 중단

| 중단 시간 | 중단 사유 | 재개 시간 |
|---|---|---|
| 2026-12-23 15:23 | 질문의 답 대기: CLI 의 Gemini API 키 안내와 2. database 문서도 이번에 함께 고칠지 | 2026-12-23 15:34 |
| 2026-12-23 16:51 | PR 확인 대기 (#295) | 2026-12-23 17:18 |

## 이력

### 2026-12-23 15:21 before 1. 이슈 식별자 받기

#291. 사용자가 `/issue 291` 로 시작했다.

### 2026-12-23 15:21 before 2. 이슈 읽기

본문과 라벨(DOCS)을 읽었다. 댓글 0개. 에픽 #286, 막는 이슈 #287 은 CLOSED, 마일스톤 없음. 먼저 한 작업(worktree, 브랜치, 기록)은 없다.

### 2026-12-23 15:21 before 3. 브랜치 생성

origin/main 9b395dd 에서 `issue/291-sync-reference-docs` 를 worktree `../database-chat-291-sync-reference-docs` 에 만들었다.

### 2026-12-23 15:21 before 4. worktree 로 들어가기

준비 명령(`npm ci` 와 예전 기록 복사)이 성공했고 `git status --short` 가 비어 있다.

### 2026-12-23 15:21 before 5. 이슈 기록 생성 · 진행 표시

기록을 만들었다. 설정의 GitHub 프로젝트가 `없음` 이라 진행 표시는 건너뛴다.

### 2026-12-23 15:23 before 6. 브레인스토밍

읽은 것: README 두 개, WINDOWS_SETUP 두 개, ROADMAP, TODO, Windows 스펙, `1. llm_provider/` 15개, `GLOSSARY.md`, ADR 0002 · 0004, `docs/test-cases/README.md`, `src/index.ts`, Mac · Windows 템플릿의 LLM 호출부. `2. database/` 는 엔드포인트 · 템플릿 경로를 언급한 줄만 검색으로 보았다.

되짚기: LLM 은 쿼리 JSON 만 출력하고 서버가 읽어 실행한다. 문서는 아직 LLM 이 curl 로 내부 API 를 부른다고 적는다. 문서를 코드에 맞춘다.

코드와 대조해 확인한 사실
- claude 는 `--allowedTools __none__`, `--max-turns 1`. codex 는 `--sandbox read-only --ephemeral`. gemini 는 `--sandbox` 이고 `--dangerously-skip-permissions` 를 쓰지 않는다. codex 와 gemini 는 빈 임시 폴더에서 돈다.
- `CLAUDE_MAX_TURNS` 는 `.env.example` 에 있지만 서버가 쓰지 않는다. claude-mongodb 는 상수로 읽기만 한다.
- `/db-aggregate` 는 MongoDB 템플릿에만 있다. 세션 · Export · `definitions.md` · `/meta/table/:name` 은 Mac 템플릿에만 있다.
- npm 에 `create-database-chat` 과 `@anthropic-ai/agy` 가 없다 (`npm view` 가 404). README 는 0.1.0 이 배포돼 있다고, WINDOWS_SETUP 은 `@anthropic-ai/agy` 를 설치하라고 적는다.
- CLI 의 첫 인자는 프로젝트 이름이다. WINDOWS_SETUP 은 DB 종류라고 적는다. `codex auth status` 는 없는 명령이다 (`codex login status`).
- README 의 샘플 데이터 표가 `seeds/*/seed.sh` 와 다르다 (MySQL 은 Sakila, MongoDB 는 Atlas, MSSQL 은 AdventureWorksLT2022).
- `AGY_MIGRATION.md` 는 #255 에서 지워졌는데 `1. llm_provider/gemini/` 와 Mac gemini 템플릿 README 5개가 가리킨다.

이슈 밖에 있는 같은 문제 (여쭘)
- `src/index.ts` 가 Gemini 프로젝트에 만드는 `README.md` · `install.sh` · `install.bat` 이 `GEMINI_API_KEY` 를 발급받아 넣으라고 안내한다. 서버는 이 값을 쓰지 않는다. 이슈는 코드 변경을 범위 밖으로 뒀다.
- `2. database/` 가 없는 경로 `templates/claude-<db>/`, MySQL 의 없는 `/db-aggregate`, LLM 이 결과를 받는다는 설명을 담고 있다.

다른 결함: Mac codex 서버 5개와 `src/index.ts` 의 Codex 앱 대체 경로가 이 컴퓨터의 앱에 없다. 앱에는 `codex-cli/bin/codex` 가 있다. PATH 에 `codex` 가 있으면 영향이 없다.

사용자의 답을 기다린다. 단계가 끝나지 않음.

### 2026-12-23 15:32 before 6. 브레인스토밍

사용자: "무엇을 말하고 싶은거에요?" 질문이 길고 세부가 많아 뜻이 전해지지 않았다. 쉬운 말로 짧게 다시 여쭌다. 단계가 끝나지 않음.

### 2026-12-23 15:33 before 6. 브레인스토밍

사용자: "핵심이 모든 이슈를 순회하면서 고치거나 없애거나 하겠다는건가요?" 작업 대상이 이슈 전체로 읽혔다. #291 하나만 다룬다고 답한다. 단계가 끝나지 않음.

### 2026-12-23 15:33 before 6. 브레인스토밍

사용자: "이슈를 고치겠다?" "#291 에서 고친다"는 말이 이슈 글을 고친다는 뜻으로 읽혔다. 고치는 것은 저장소의 설명서 파일이라고 답한다. 단계가 끝나지 않음.

### 2026-12-23 15:34 before 6. 브레인스토밍

사용자: "아이씨 진짜" 같은 질문을 네 번 되풀이해 답답하게 했다. 질문을 거두고 이슈에 적힌 범위로 진행한다.

- 만들 것: 이슈의 "만들 것" 그대로. 내놓는 것: 없음.
- 만들지 않을 것: `src/index.ts` 의 Gemini API 키 안내, `2. database/` 문서. 사용자가 승인하지 않아 이슈의 범위를 따른다. 코드는 바꾸지 않는다.
- 완료 기준: 이슈의 완료 기준 다섯 그대로.
- 확인 수단: curl · API 키 · SDK · ROADMAP · TODO 는 `git grep`, Windows 스펙의 경로는 존재 확인, 두 README 는 나란히 비교, 빌드는 `npm run build`. 모자란 것 없음.
- 카테고리: DOCS. 문서만 고친다.

### 2026-12-23 15:34 before 7. 이슈 카테고리 확정

DOCS. 이슈의 라벨과 같다.

### 2026-12-23 15:36 before 8. 과거 기록 확인

겹치는 기록: 0287-issue-harness.md (LLM 호출 설명 수정을 #291 로 넘김), 274-user-definition-layer-docs.md (문서 작업).

### 2026-12-23 15:36 before 9. 플랜 작성

사용자: "무슨 의미냐고요?", "그러면 진작에 README를 이야기 하던가". 가장 쉬운 말인 README 를 먼저 말했어야 했다. 그 뒤 "네" 로 진행을 승인했다.

1. README 두 개와 `CLAUDE.md` → 확인: curl 설명 없음, 두 언어 나란히 비교
2. WINDOWS_SETUP 두 개 → 확인: 없는 패키지 · 명령 없음
3. `1. llm_provider/` 15개와 Mac gemini 템플릿 README 5개의 끊긴 링크 · API 키 문장 → 확인: 검색, 상대 링크 존재
4. Windows 스펙의 경로 → 확인: 경로 존재
5. ROADMAP · TODO 삭제 → 확인: 가리키는 링크 없음
6. `npm run build` 와 독립 검토

### 2026-12-23 16:45 DOCS 1. 문서 작성

- README 두 개, `CLAUDE.md`, WINDOWS_SETUP 두 개, `1. llm_provider/` 14개(gemini/models.md 는 고칠 것이 없었다), Windows 스펙, Mac gemini 템플릿 README 5개를 고쳤다. ROADMAP.md 와 TODO.md 를 지웠다. 코드는 바꾸지 않았다.
- Windows 스펙 6절은 저장소에 없는 루트 `claude-mongodb/` 만 다뤄 지웠다. 다른 절 번호는 그대로 두었다.
- 지운 두 문서의 남은 일: npm 배포와 `npm pack` 확인, 버전 배지는 #9, CI 는 #265 에 있다. 이슈로 없는 항목은 README 의 license 배지 하나다.
- 사용자: "지금 뭐하는 중이야?", "원래 하려고 했던일이 뭐였어?", "검토 하다가 멈춘거야?" 진행 상황이 전해지지 않아 다시 물었다.

### 2026-12-23 16:45 after 1. 테스트·검사와 검토

`npm run build` 통과. 고친 문서의 상대 링크와 Windows 스펙이 가리키는 저장소 안 경로가 모두 있다. ROADMAP · TODO · AGY_MIGRATION · wellcheck 를 가리키는 문서가 없다 (`2. database/` 는 검색에서 뺐다). 이어서 독립 검토를 받는다.

### 2026-12-23 16:49 after 1. 검토 결과 반영

독립 검토(Claude Opus 5.6, 새 서브에이전트): 높음 0, 중간 2, 낮음 7. 이슈의 확인 방법(README 만 읽고 서버가 실행한다고 답하기)은 통과했다.

- 고침: "도구 없이" 설명을 채팅으로 좁히고 schema · erd 스크립트는 다르다고 적음, codex · gemini 는 도구를 끄는 설정이 아직 없다고 적음(#220), codex 템플릿 README 5개의 옛 앱 경로, 최근 대화에 답변 문장도 들어감, `agy login` 안내, gemini README 5개의 자동 승인 옵션 삭제, Windows 에서 seed 가 안 되는 것
- 고치지 않고 PR 에서 알림: ① claude 의 MongoDB `generate-index.ts` · `generate-erd.ts` 가 `.env` 를 읽은 뒤 `DB_*` 를 지우지 않고 Bash 를 허용한 claude 를 실행한다(`seeds/mongodb/`, `templates/windows/claude-mongodb/scripts/`. 코드라 범위 밖) ② ADR 0004 의 "`/db-query` 만 거친다"가 새 설명과 다르다(ADR 은 범위 밖) ③ #76 의 할 일에 지운 `TODO.md` / `ROADMAP.md` 갱신이 있다

### 2026-12-23 16:50 after 1. 뒤에 바뀐 것의 확인 (1차)

새 서브에이전트(Claude Opus 5.6): 중간 1, 낮음 1. 둘 다 적합해 고쳤다.

- schema · erd 스크립트 설명이 틀렸다. SQL DB 의 erd 는 LLM 을 부르지 않고, gemini 는 LLM 이 파일을 쓰지 않는다. "LLM 이 도구를 쓸 수 있는 설정으로 실행한다"로 고침
- Mac gemini 템플릿 README 5개에 `agy login` 안내가 빠져 있었다

### 2026-12-23 16:51 after 1. 뒤에 바뀐 것의 확인 (2차)

새 서브에이전트(Claude Opus 5.6): 지적 없음. 검토를 마쳤다.

### 2026-12-23 16:51 after 2. 커밋 · 푸시 · PR

PR: https://github.com/timonPark/database-chat/pull/295 (`risk:low`)

### 2026-12-23 17:18 after 3. PR 확인

사용자: "네 머지해주세요". 머지를 승인했다. claude + MongoDB 스크립트의 환경변수 문제를 이슈로 만들지는 답이 없었다.

### 2026-12-23 17:19 after 5. 회고

겪은 일:
- 중단: 범위 질문의 답 대기: 실수 문제집 항목 9
- 중단: PR 확인 대기: 올리지 않음, 정해진 멈춤
- 사용자가 "무엇을 말하고 싶은거에요?" 등으로 네 번 되묻고 "그러면 진작에 README를 이야기 하던가"라고 했다: 실수 문제집 항목 9
- 사용자가 진행 중에 "지금 뭐하는 중이야?" 등 세 번 물었다: 올리지 않음, 물을 때 답했고 긴 작업에서 다시 물은 것이다
- 반영하지 않은 지적 둘(ADR 0004, #76)과 코드 문제 하나(claude + MongoDB 스크립트의 환경변수): PR 확인에서 알림
- 새로 쓴 설명이 코드와 달랐다: 실수 문제집 항목 10
- zsh 글롭 오류로 명령을 다시 돌렸다: 올리지 않음, 내 실수이고 결과에 영향이 없다

제안: 없음

올리지 않는 것:
- 항목 9, 10: 내 실수. 막는 규칙이 이미 있고 10 은 독립 검토가 잡았다

### 2026-12-23 17:19 after 6. 최종 기록

PR #295 를 머지했다 (591ccac2d0a5672173f7d636a073eacf3e4d3683). 머지된 `main` 에서 `scripts/check.sh && scripts/check.sh templates` 가 통과했다. 달라진 템플릿이 없다고 나와 템플릿 타입 검사는 돌지 않았다.
설명서가 실제 동작과 맞고 `ROADMAP.md` 와 `TODO.md` 가 없다. 에픽 #286 에는 #265 가 남아 있다.
