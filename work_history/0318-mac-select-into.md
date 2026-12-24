# #318 Mac 의 PostgreSQL, MSSQL 에서 테이블을 만드는 SELECT INTO 막기

| 항목 | 값 |
|---|---|
| 이슈 | https://github.com/timonPark/database-chat/issues/318 |
| 브랜치 | issue/318-mac-select-into |
| 이슈 카테고리 | FIX |
| 시작 시간 | 2026-12-24 06:26 |
| 완료 시간 | 2026-12-24 18:35 |
| PR | https://github.com/timonPark/database-chat/pull/325 |

## 중단

| 중단 시간 | 중단 사유 | 재개 시간 |
|---|---|---|
| 2026-12-24 08:00 | PR 확인 대기 | 2026-12-24 18:33 |

## 이력

### 2026-12-24 06:26 before 5. 이슈 기록 생성 · 진행 표시

1~4 단계: 에픽 #316 의 하위 이슈다. 사용자가 "적절만 이슈에 등록하시고 바로 작업진행해주세요"라고 했고, #317, #319, #321 을 머지하면 이어서 시작한다고 알린 뒤 머지 승인을 받아 시작했다. 막는 이슈가 없다. 원래 폴더는 `C:/Project/database-chat`. worktree 준비는 `npm ci` 종료 코드 0, `git status --short` 가 비었다.
#318 과 #320 은 고치는 파일이 겹치지 않아 한 세션에서 worktree 를 나눠 함께 처리한다.
GitHub 프로젝트 설정이 `없음` 이라 진행 표시는 건너뛰었다. 작업 PC 는 Windows 11 이라 Mac 에서는 돌릴 수 없다.

### 2026-12-24 06:26 before 6. 브레인스토밍

- 되짚기: Mac 의 PostgreSQL, MSSQL 템플릿 여섯은 `SELECT * INTO new_t FROM t` 를 막지 않는다. #317 이 Windows 에서 고친 것과 같은 빈틈이다.
- 닿는 곳: 여섯 `server.ts` 의 `BLOCKED_SQL_KEYWORDS` 와 시스템 프롬프트 금지 목록. `/chat` 과 `/db-query` 는 모두 `executeSqlInternal` → `validateSql` 을 지난다(코드로 확인).
- 이슈에 없던 것: MSSQL 의 숫자에 붙은 다른 금지 키워드(`SELECT 1DELETE FROM t`)와 PostgreSQL 의 `COPY` 우회도 같은 식에 있다. #317 에서 함께 고쳤고, Mac 도 여기서 막겠다고 PR 확인에서 사용자에게 알렸다.
- 여쭐 것: 없음. 용어집, 결정 기록과 어긋나는 것 없음.
- 구현 방법: Windows 템플릿의 차단식과 주석, 프롬프트를 그대로 쓴다.
- 만들 것: 차단식과 프롬프트, `scripts/tests/select-into.test.mjs` 의 템플릿 목록에 `mac/` 여섯. 내놓는 것: 없음.
- 만들지 않을 것: Windows 템플릿, MySQL(#320), Oracle, MongoDB, 데이터를 바꾸는 함수를 부르는 `SELECT`.
- 완료 기준: 이슈의 넷.
- 확인 수단: 가짜 DB 를 쓰는 위 테스트를 이 PC(Windows 11)에서 돌린다. Mac 템플릿의 서버가 이 PC 에서도 뜨는지는 FIX 1 에서 본다. Mac 에서 돌리는 것과, Mac 에서 새로 만든 앱의 `run-cases.mjs` 는 이 PC 에서 할 수 없어 확인하지 못한 것으로 적는다.
- 카테고리: FIX.

### 2026-12-24 06:26 before 7. 이슈 카테고리 확정

FIX. 등록 때 붙은 것과 같다.

### 2026-12-24 06:27 before 8. 과거 기록 확인

`0317-windows-select-into.md`(FIX): 같은 버그를 Windows 에서 고친 기록. 차단식, 프롬프트, 테스트를 그대로 이어 쓴다. 검토가 찾은 숫자에 붙은 다른 키워드와 `COPY` 우회도 함께 가져온다. `0306-block-mysql-file-write.md`(FIX): 테스트 구조의 처음.

### 2026-12-24 06:27 before 9. 플랜 작성

1. 테스트의 템플릿 목록에 `mac/` 여섯을 더해 고치기 전에 돌린다. 확인: 막을 쿼리는 실패, 조회는 통과. Windows 여섯은 모두 통과.
2. 여섯 템플릿의 차단식과 프롬프트를 고친다. 확인: 같은 테스트가 모두 통과, 여섯 프롬프트에 `INTO`, 그 줄이 같은 provider 의 Windows 템플릿과 같음.
3. `scripts/check.sh && scripts/check.sh templates`. 확인: 둘 다 통과. Mac 실행과 `run-cases.mjs` 는 확인하지 못함으로 적는다.

### 2026-12-24 06:28 FIX 1. 버그 재현

이슈가 테스트로 재현하라고 해 멈추지 않았다. 템플릿 목록에 `mac/` 여섯을 더해 고치기 전에 돌렸다(Windows 11, Node v26.15.0, 93초): 186건 중 111 통과, 75 실패, 건너뜀 0.
실패 75건은 Mac PostgreSQL 셋의 막을 쿼리 12건씩과 Mac MSSQL 셋의 13건씩으로, 막을 쿼리 전부다. Mac 의 조회 18건과 Windows 93건은 통과했다. Mac 템플릿의 서버는 이 PC 에서도 뜬다.

### 2026-12-24 06:32 FIX 2. 코드 수정

Mac 여섯 템플릿의 차단식과 주석, 프롬프트 금지 줄을 같은 provider 의 Windows 템플릿에서 그대로 옮겼다. 차이는 템플릿마다 세 줄(프롬프트의 `· INTO`, 주석, 차단식)뿐이다. Mac MSSQL 의 `result.columns` 타입은 이미 넓혀져 있어 고칠 것이 없다.
같은 테스트: 186건 중 186 통과, 0 실패, 건너뜀 0(84초).

### 2026-12-24 06:32 FIX 3. 테스트 · 검사 통과

Windows 11, Node v26.15.0 에서 돌렸다.
- `node --test scripts/tests/select-into.test.mjs`: 186건 중 186 통과, 건너뜀 0. 고치기 전에는 75 실패.
- `scripts/check.sh`: 종료 0. `scripts/check.sh templates`: Mac 여섯 모두 통과.

확인하지 못함: 실제 Mac 에서는 아무것도 돌리지 않았다. 새로 만든 Mac 앱의 `run-cases.mjs` 와 실제 DB 조회도 돌리지 않았다. 플랜의 조건은 이것을 뺀 나머지를 채웠다.

### 2026-12-24 06:32 after 1. 테스트 · 검사

검사 결과는 FIX 3 과 같다. 완료 기준: 1, 2 는 `/db-query` 테스트로 채움. 3 은 여섯 프롬프트에서 확인. 4 는 Windows 11 에서만 확인했다고 적음. `/chat` 이 같은 `validateSql` 을 지나는 것은 코드로만 확인했다. 지우거나 이름을 바꾼 것은 없다.

### 2026-12-24 07:58 after 1. 독립 검토와 반영

검토한 커밋: 644b97dfe3d723cc26c193e258d4e3f8e39f6358. 새 서브에이전트(Claude Opus 5.6), 약 1분 24초. 지적 5개: 적합 3개는 반영, 부적합 1개, 범위 밖 1개.

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| Claude Code | 커밋 644b97d 본문 | MSSQL 에서 숫자로 시작해 금지 키워드로 끝나는 말(`'2024UPDATE'`)도 새로 거절되는데 위험에 없다 | 적합 | PR 본문에 적는다. 커밋은 고치지 않는다 |
| Claude Code | work_history/0318-mac-select-into.md before 6 | 우회 둘도 Mac 에서 막겠다고 사용자에게 알렸다는 근거를 찾지 못했다 | 부적합 | 대화에서 알렸다: 세 PR 의 머지를 여쭌 메시지의 "위의 MSSQL·PostgreSQL 우회는 Mac 템플릿에도 있어 #318에서 함께 막겠습니다". 범위를 넘은 차단은 PR 본문에 분명히 적는다 |
| Claude Code | scripts/tests/select-into.test.mjs 의 `before` | 템플릿이 12개로 늘었는데 준비 제한 시간이 180초 그대로다 | 적합 | 300초로 늘렸다 |
| Claude Code | 테스트 | `/chat` 은 코드로만 확인했다 | 적합 | PR 본문에 적는다. 완료 기준이 `/db-query` 라 테스트는 더하지 않는다 |
| Claude Code | 여섯 `server.ts` 의 차단식 | 목록에 없는 문장을 이어 붙이면 지난다(PostgreSQL `SELECT 1; VACUUM`, `COMMENT ON`, `REFRESH MATERIALIZED VIEW`, MSSQL `BACKUP DATABASE`, `DENY`) | 사실, 범위 밖 | 전부터 있던 문제이고 Windows 도 같다. DB 가 실제로 실행하는지는 확인하지 않음. PR 확인에서 알린다 |

반영한 뒤(Windows 11, Node v26.15.0): `node --test scripts/tests/select-into.test.mjs` 186건 중 186 통과, 건너뜀 0(69초). `scripts/check.sh` 통과. 템플릿은 바뀌지 않아 `scripts/check.sh templates` 는 다시 돌리지 않았다.

### 2026-12-24 07:58 after 1. 복사한 Mac 템플릿으로 실제 DB 조회

#320 의 검토가 이 PC 에서도 할 수 있다고 한 확인을 여기서도 했다. 이 PC(Windows 11, Node v26.15.0)에서 Mac 템플릿 여섯을 복사해 띄우고, 사용자가 준 Mac 의 DB 에 `run-cases.mjs --skip-chat` 을 돌렸다.
- PostgreSQL `dvdrental`: claude, codex, gemini 각각 직접 조회 12건 중 12 통과.
- MSSQL `AdventureWorksLT2022`: 각각 16건 중 16 통과. 주소가 IP 이면 접속하지 못해 `localhost` 중계를 거쳤다.
이번에 막은 쓰기 쿼리는 실제 DB 로 보내지 않았다. 처음에는 접속이 시간 초과로 실패했다. 사용자: "아이피 변경되었어요". 새 주소로 다시 돌렸다.
FIX 3 의 "실제 DB 조회도 돌리지 않았다"는 이 항목으로 바뀐다. 여전히 확인하지 못한 것: 실제 Mac 에서 돌리는 것, CLI 로 새로 만든 Mac 앱, 자연어(`/chat`) 케이스.

### 2026-12-24 07:59 after 1. 뒤에 바뀐 것의 확인

새 서브에이전트(Claude Opus 5.6)가 `644b97dfe3d723cc26c193e258d4e3f8e39f6358` 과 `019f6ed56069cd37cd2fc4beb202fce335226dc6` 의 차이와 실제 DB 보고서를 읽었다. 지적 없음. 걸린 시간은 받지 못했다. 테스트는 다시 돌리지 않았다.
권한 한 줄을 여기 더한다: 실제 DB 조회에 쓴 Mac 템플릿 복사본에는 #317, #319 때 Windows 앱에서 만든 `tables`, `index.md`, `table-mapping.md` 를 넣었다. Mac 앱의 스키마 추출은 돌리지 않았다.

### 2026-12-24 08:00 after 2. 커밋 · 푸시 · PR

PR https://github.com/timonPark/database-chat/pull/325 를 만들었다. 바뀐 파일이 워크플로의 `paths` 에 들지 않아 CI 는 돌지 않는다. 뒤에 바뀐 것의 확인은 약 46초 걸렸다.

### 2026-12-24 08:02 after 3. PR 확인

사용자: 근데 본인이 맥도 아닌데 왜 해당 이슈를 했나요?
사용자: 우선 두고요 이건 맥에서 제가 검증할께요 다음부터는 본인이 하지 마세요
Mac 에서 확인할 수 없는 이슈를 여쭙지 않고 시작한 것이 잘못이다. PR 은 열어 두고 머지하지 않는다. 사용자가 Mac 에서 확인한다.
단계가 끝나지 않음.

### 2026-12-24 12:38 after 3. PR 확인

사용자가 병렬로 할 수 있는 Mac 이슈를 진행하라고 해, 사용자의 Mac(macOS, Node v24.22.1)에서 확인했다. 확인한 커밋: 7f67cee. 코드는 바꾸지 않았다.
- `node --test scripts/tests/select-into.test.mjs`: 186건 중 186 통과, 건너뜀 0. `scripts/check.sh`, `scripts/check.sh templates`: 통과(Mac 여섯).
- CLI 로 새로 만든 Mac 앱 여섯을 실제 DB 에 붙여 `run-cases.mjs` 를 돌렸다(Schema Index 는 원래 폴더의 `claude-postgresql`, `claude-mssql` 것). 자연어 포함: claude-postgresql 26건 중 26, claude-mssql 29건 중 29 통과. 직접 조회만: codex, gemini 의 PostgreSQL 각 12건 중 12, MSSQL 각 16건 중 16 통과.
- 여전히 확인하지 못한 것: codex, gemini 의 자연어 케이스. 막은 쓰기 쿼리는 실제 DB 로 보내지 않았다.
머지 승인을 기다린다. 단계가 끝나지 않음.

### 2026-12-24 18:33 after 3. PR 확인

사용자의 Mac 에서 화면을 시연했다. 임시 PostgreSQL 을 붙인 Claude 앱의 수정 전과 수정 후를 비교했다(커밋 01aa55a2c3977d17e70b98888f70181864f4e5f0).
- `SELECT * INTO copy_before FROM actor`: 수정 전 앱에서는 실행되어 테이블이 실제로 생겼다. 수정 후 앱은 400 "허용되지 않는 SQL 키워드가 포함되어 있습니다."로 거절했다.
- `SELECT 1INTO ...` 도 수정 후 앱이 거절했고, 정상 조회 3건은 정상이었다.
- 채팅에 말로 부탁하면 두 앱 모두 LLM 이 거절해 차이가 없었다.
- 시연하지 않은 것: MSSQL, codex, gemini. 띄운 앱과 임시 DB 는 껐다.
- 사용자: 이거 시연했나요?
- 시연한 범위와 하지 않은 범위를 알렸고, 사용자가 "네 머지하세요"로 승인했다.

### 2026-12-24 18:34 after 4. 추가 작업 또는 머지

`MERGEABLE` 을 확인하고 `gh pr merge 325 --squash` 로 머지했다. `MERGED`, 89aa2be79e3fa19731533a8a02070012d9e9c2e1. 바뀐 파일이 워크플로의 `paths` 에 들지 않아 CI 는 돌지 않았다. 검사는 그새 바뀐 `main` 과 합쳐서 다시 돌리지 않았다.

### 2026-12-24 18:35 after 5. 회고

머지한 `main`(89aa2be79e3fa19731533a8a02070012d9e9c2e1)에서 `node --test scripts/tests/select-into.test.mjs` 를 다시 돌렸다: 186건 중 186 통과, 건너뜀 0(macOS, Node v24.22.1).

겪은 일:
- 중단: PR 확인 대기: 올리지 않음, 정해진 멈춤
- 사용자: 근데 본인이 맥도 아닌데 왜 해당 이슈를 했나요? / 다음부터는 본인이 하지 마세요: 제안 1, 실수 문제집 항목 51
- 사용자: 아이피 변경되었어요: 올리지 않음, 사용자의 네트워크가 바뀐 것이다
- 사용자: 이거 시연했나요?: 올리지 않음, 질문이고 시연한 범위를 답했다
- 반영하지 않은 검토 지적(우회도 막겠다고 알린 근거가 없다): 올리지 않음, 부적합
- 범위 밖 지적(금지 목록에 없는 문장을 이어 붙이면 지남): PR 확인에서 알림
- 시연 결과를 읽는 스크립트를 고쳐 다시 돌림: 올리지 않음, 내 실수. 실수 문제집 항목 53
- 제안의 근거를 틀리게 적음: 이 이슈에서 고침. 실수 문제집 항목 52

제안:
1. 워크플로우: 한쪽 OS 의 템플릿만 고치는 이슈는 그 OS 의 PC 에서만 처리한다
   - 겪은 일: Windows PC 에서 Mac 이슈 #318, #320 을 시작해 PR 까지 만들었다 (before 5, after 3)
   - 고칠 곳: `CLAUDE.md` 의 "Mac과 Windows" 절에 한 줄. "한쪽 OS 의 템플릿만 고치는 이슈는 그 OS 의 PC 에서만 처리한다. 지금 PC 의 OS 가 다르면 이슈 본문이 허용해도 worktree 를 만들기 전에 그 이슈만 멈추고 알리며, 알린 뒤에 사용자가 이 PC 에서 하라고 답했을 때만 한다."
   - 이미 막는가: 아니다. brainstorming.md 의 "확인 수단"은 실제 기기가 모자라면 여쭈라고 하지만, 이슈의 완료 기준이 Mac 에서 돌리지 못한 것을 적으면 되게 해 막지 못했다
   - 환경 탓인가: 그렇다. 시작하지 말라는 규칙이 없다
   - 되풀이되는가: 사용자가 말로 부탁함. 열린 이슈도 Mac(#311, #313, #314)과 Windows(#308, #312)로 나뉘어 있다
   - 적절: 반박을 버팀. 이슈마다 한 번 보는 조건이라 비용이 작다. 반박이 찾은 허점(먼저 받은 "바로 진행해"를 답으로 읽음, 이슈 본문이 허용함, 양쪽 OS 를 고치는 이슈)을 문구에 반영했다

올리지 않는 것:
- 지워진 폴더를 가리킨 스크립트: 내 실수. 한 번 쓰고 버리는 스크립트라 검사로 막을 곳이 없다

### 2026-12-24 18:35 after 6. 최종 기록

결과: Mac 의 PostgreSQL, MSSQL 앱 여섯이 `SELECT INTO`, MSSQL 의 숫자에 붙은 금지 키워드, PostgreSQL 의 `COPY` 우회를 DB 로 보내지 않고 거절한다. Mac 과 Windows 11 에서 테스트로 확인했다.
확인하지 못함: codex, gemini 의 자연어 케이스, MSSQL 과 codex, gemini 의 화면 시연.
남은 것(이슈로 만들지 사용자에게 여쭐 것): 회고 제안 1, 금지 목록에 없는 문장을 `;` 로 이어 붙이면 지나는 것(DB 가 실행하는지는 확인하지 않음).
