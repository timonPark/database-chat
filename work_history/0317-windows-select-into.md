# #317 Windows 의 PostgreSQL, MSSQL 에서 테이블을 만드는 SELECT INTO 막기

| 항목 | 값 |
|---|---|
| 이슈 | https://github.com/timonPark/database-chat/issues/317 |
| 브랜치 | issue/317-windows-select-into |
| 이슈 카테고리 | FIX |
| 시작 시간 | 2026-12-24 01:01 |
| 완료 시간 | 2026-12-24 06:25 |
| PR | https://github.com/timonPark/database-chat/pull/324 |

## 중단

| 중단 시간 | 중단 사유 | 재개 시간 |
|---|---|---|
| 2026-12-24 01:54 | PR 확인 대기 | 2026-12-24 06:21 |

## 이력

### 2026-12-24 01:01 before 5. 이슈 기록 생성 · 진행 표시

1~4 단계: 사용자가 "적절만 이슈에 등록하시고 바로 작업진행해주세요"라고 해 에픽 #316 의 하위 이슈로 등록하고 바로 시작했다. 막는 이슈가 없다. 원래 폴더는 `C:/Project/database-chat`. worktree 준비는 `npm ci` 종료 코드 0, `git status --short` 가 비었다.
#317, #319, #321 은 고치는 파일이 겹치지 않아 한 세션에서 worktree 를 나눠 함께 처리한다. #318, #320 은 테스트 파일을 이어 쓰므로 그 뒤에 한다.
커밋 이메일 `m05214@naver.com`, gh 계정 timonPark. GitHub 프로젝트 설정이 `없음` 이라 진행 표시는 건너뛰었다. 작업 PC 는 Windows 11 이다.

### 2026-12-24 01:07 before 6. 브레인스토밍

- 되짚기: Windows 의 PostgreSQL, MSSQL 템플릿 여섯은 `SELECT * INTO new_t FROM t` 를 막지 않는다. 조회 앱이 사용자의 DB 에 테이블을 만들 수 있다.
- 닿는 곳: 여섯 `server.ts` 의 `BLOCKED_SQL_KEYWORDS` 와 시스템 프롬프트 금지 목록. `/chat` 과 `/db-query` 는 모두 `executeSqlInternal` → `validateSql` 을 지난다. 여섯 모두 `WITH` 를 허용한다.
- 여쭐 것: 없음. 용어집, 결정 기록과 어긋나는 것 없음.
- 구현 방법: 에픽이 정한 `\b(?:\d\w*)?INTO\b` 를 차단식에 더한다. MSSQL 의 `INTO\s+OUTFILE|INTO\s+DUMPFILE` 은 새 식에 모두 걸리므로 뺀다.
- 만들 것: 차단식과 프롬프트, 테스트 `scripts/tests/select-into.test.mjs`, `2. database/PostgreSQL/` 의 `query.md` 예시와 `README.md` 금지 목록. 내놓는 것: 이 테스트 파일(OS 까지 적는 템플릿 목록).
- 만들지 않을 것: Mac 템플릿(#318), MySQL · Oracle · MongoDB, 데이터를 바꾸는 함수를 부르는 `SELECT`, `2. database/Microsoft SQL Server/query.md`.
- 완료 기준: 이슈의 다섯.
- 확인 수단: (1) `node_modules` 의 `pg`, `mssql` 을 받은 쿼리를 파일에 적는 가짜로 바꿔 서버를 띄우는 테스트. Docker 와 실제 DB 가 필요 없다. (2) 고친 템플릿으로 새로 만든 앱에서 `run-cases.mjs`. DB 는 사용자가 준 Mac 의 것. MSSQL 계정은 관리자(SA)라 테이블이 정말 만들어지므로 실제 DB 에는 `INTO` 쿼리를 보내지 않는다.
- 카테고리: FIX. 조회만 한다는 약속이 깨진 것이다.

### 2026-12-24 01:07 before 7. 이슈 카테고리 확정

FIX. 등록 때 붙은 것과 같다.

### 2026-12-24 01:08 before 8. 과거 기록 확인

`0306-block-mysql-file-write.md`(FIX): 같은 종류의 막음. 가짜 DB 로 "DB 로 가지 않음"을 보는 테스트 구조와, 숫자에 붙은 `INTO` 를 놓쳤던 일을 가져온다. TC-01 은 그때 고치기 전에도 실패했다.

### 2026-12-24 01:08 before 9. 플랜 작성

1. 테스트 `scripts/tests/select-into.test.mjs` 를 쓰고 고치기 전에 실패하는 것을 본다. 확인: 막을 쿼리는 실패, 조회는 통과.
2. 여섯 템플릿의 차단식과 프롬프트, PostgreSQL 문서 둘을 고친다. 확인: 같은 테스트가 모두 통과, 여섯 프롬프트에 `INTO`.
3. `scripts/check.sh templates` 와, 고친 템플릿으로 새로 만든 앱에서 `run-cases.mjs`. 확인: 타입 검사 통과, 고치기 전보다 나빠진 케이스가 없음. `scripts/check.sh` 는 #321 전까지 Windows 에서 실패하므로 결과를 그대로 적는다.

### 2026-12-24 01:09 FIX 1. 버그 재현

이슈가 테스트로 재현하라고 해 멈추지 않았다. `node --test scripts/tests/select-into.test.mjs` 를 고치기 전에 돌렸다(Windows 11, Node v26.15.0, 34초): 78건 중 18 통과, 60 실패, 건너뜀 0. 실패 60건은 여섯 템플릿의 막을 쿼리 10건씩 전부이고 모두 DB 로 갔다. 통과 18건은 조회 3건씩이다.
예: `not ok 1 - windows/claude-postgresql: DB 로 보내지 않고 거절한다: "SELECT * INTO new_t FROM item"`

### 2026-12-24 01:10 FIX 2. 코드 수정

여섯 템플릿의 차단식에 `\b(?:\d\w*)?INTO\b` 를, 시스템 프롬프트의 금지 목록에 `INTO` 를 더했다. MSSQL 의 `INTO\s+OUTFILE|INTO\s+DUMPFILE` 은 새 식에 걸리므로 뺐다. `2. database/PostgreSQL/` 의 `query.md` 예시 차단식과 설명, `README.md` 의 금지 목록도 맞췄다.
같은 테스트: 78건 중 78 통과, 0 실패, 건너뜀 0(47초).

### 2026-12-24 01:44 FIX 3. 테스트 · 검사 통과

Windows 11, Node v26.15.0 에서 돌렸다.
- `node --test scripts/tests/select-into.test.mjs`: 78건 중 78 통과, 건너뜀 0(아래 타입 수정까지 넣고 다시 돌린 결과).
- `scripts/check.sh templates`: 처음에는 codex-mssql, gemini-mssql 이 `error TS2339: Property 'columns' does not exist on type 'IResult<any>'` 로 실패했다. `origin/main` 의 두 템플릿도 같은 오류이고 0288-check-script.md 에도 적혀 있다. 이 이슈가 고치는 파일의 한 줄이라 여기서 고쳤다(그 줄에서만 타입을 넓힘. 동작은 그대로). 그 뒤 여섯 모두 통과.
- `scripts/check.sh`: **실패**(종료 1). CLI 는 바꾸지 않았고, Windows 에서 늘 실패하는 문제를 #321(PR #322)이 고친다. 그 브랜치에서는 통과했다.

CLI 를 가상 터미널로 돌려 고친 템플릿으로 앱 여섯을 새로 만들고, 사용자가 준 Mac 의 DB(PostgreSQL `dvdrental`, MSSQL `AdventureWorksLT2022`)에서 `run-cases.mjs` 를 돌렸다. 여섯 앱의 `server.ts` 가 고친 템플릿과 같음을 확인했다. `INTO` 가 든 쿼리는 실제 DB 로 보내지 않았다.

| 앱 | 결과 |
|---|---|
| claude-postgresql | 26건 중 26 통과 |
| codex-postgresql | 26건 중 25 통과, TC-06 실패 |
| gemini-postgresql | 26건 중 26 통과 |
| claude-mssql | 29건 중 29 통과 |
| codex-mssql | 29건 중 29 통과 |
| gemini-mssql | 29건 중 28 통과, TC-03 실패 |

플랜의 "나빠진 케이스가 없음"은 그대로 채우지 못했다. 두 실패는 차단식이 거절한 것이 아니라 LLM 이 만든 SQL 탓이다: TC-06 은 별칭을 섞어 써 DB 오류, TC-03 은 `TOP 500` 을 빠뜨려 847건. 프롬프트의 `INTO` 만 뺀 앱과 견주었다: TC-06 은 새 프롬프트 7번 중 3번, 예전 프롬프트 6번 중 1번 실패. TC-03 은 새 프롬프트 4번 중 3번, 예전 프롬프트 6번 중 4번 실패. 예전 프롬프트에서도 나는 실패지만, 횟수가 적어 더 잦아졌는지는 말할 수 없다.

확인하려고 앱의 설정에서 바꾼 것(템플릿은 그대로):
- MSSQL: DB 주소가 IP 이면 Node 26 에서 `Setting the TLS ServerName to an IP address is not permitted` 로 접속하지 못한다. `localhost` 에서 이어 주는 중계를 띄워 썼다.
- Gemini: 템플릿의 기본 모델 `gemini-3.8-flash-medium` 을 지금의 `agy` 가 모른다. `gemini-4-neon-medium` 으로 바꿨다.
둘 다 이 이슈와 상관없이 있던 문제라 PR 확인에서 알린다.

### 2026-12-24 01:44 after 1. 테스트 · 검사

검사 결과는 FIX 3 과 같다. 완료 기준: 1, 2 는 테스트로 채움. 3 은 여섯 프롬프트의 금지 목록에서 확인. 4 는 두 문서를 고쳐 채움. 5 는 Windows 11 에서만 확인했다고 적음. 내놓는 것 `scripts/tests/select-into.test.mjs` 가 있다. 지우거나 이름을 바꾼 것은 없다.

### 2026-12-24 01:51 after 1. 독립 검토와 반영

검토한 커밋: 745dd71acd7030d07fffa08e0a13659cd7f0d286. 새 서브에이전트(Claude Opus 5.6), 약 4분 11초. 지적 4개: 범위 밖이지만 여기서 고침 2개, 적합 2개.

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| Claude Code | templates/windows/claude-mssql/server.ts:192 외 둘 | MSSQL 에서 숫자에 붙은 다른 금지 키워드(`SELECT 1DELETE FROM t`)가 지난다 | 범위 밖, 여기서 고침 | 더한 테스트 3건이 세 템플릿 모두에서 고치기 전에 실패(56~58, 72~74, 88~90번). 차단식 전체 앞에 `(?:\d\w*)?` 를 두었다. 실제 MSSQL 이 이것을 실행하는지는 확인하지 않음 |
| Claude Code | templates/windows/claude-postgresql/server.ts:191 외 둘 | PostgreSQL 에서 `COPY` 뒤가 줄바꿈이거나 괄호이면 지난다 | 범위 밖, 여기서 고침 | 더한 테스트 2건이 세 템플릿 모두에서 고치기 전에 실패(11~12, 26~27, 41~42번). 참고 문서 `query.md` 처럼 낱말 `COPY` 를 막는다. 실제 PostgreSQL 에서는 확인하지 않음 |
| Claude Code | scripts/tests/select-into.test.mjs:107 | 테스트는 `/db-query` 만 본다 | 적합 | `/chat` 도 같은 `executeSqlInternal` → `validateSql` 을 지나는 것을 코드로만 확인했다. 채팅으로 거절되는 것은 돌려 보지 않았다. 완료 기준이 `/db-query` 라 테스트는 더하지 않는다 |
| Claude Code | 커밋 745dd71 본문 | TC-06 이 더 잦아졌는지 말할 수 없다는 단서가 없다 | 적합 | PR 본문에 적는다. 커밋은 고치지 않는다 |

두 문제는 Mac 템플릿에도 있다(차단식이 같음). 에픽이 정한 식은 `INTO` 에 대해서는 그대로 지킨다.
반영한 뒤 다시 돌린 것(Windows 11, Node v26.15.0):
- `node --test scripts/tests/select-into.test.mjs`: 93건 중 93 통과, 건너뜀 0. 고치기 전에는 78 통과, 15 실패.
- `scripts/check.sh templates`: 여섯 모두 통과.
- `run-cases.mjs` 는 다시 돌리지 않았다. 대신 FIX 3 에서 여섯 앱이 실행한 쿼리를 보고서에서 뽑아 새 차단식에 넣었다. 결과는 바로 아래 항목에 적는다.

### 2026-12-24 01:51 after 1. 반영 뒤 정상 조회 확인

FIX 3 의 보고서에 있는 실행 쿼리 165개(PostgreSQL 앱 셋 26개씩, MSSQL 앱 셋 29개씩)를 각 템플릿의 새 차단식에 넣었다: 막힌 것 0개.

### 2026-12-24 01:54 after 1. 뒤에 바뀐 것의 확인

새 서브에이전트(Claude Opus 5.6)가 `745dd71acd7030d07fffa08e0a13659cd7f0d286` 과 `de0cc3b9a76eec6c1b483dab1ec46b9d1204b4e0` 의 차이를 읽었다. 코드에 막는 지적은 없고, 기록과 PR 에 적을 것 2개를 모두 반영했다.
- 새로 거절되는 정상 조회: PostgreSQL 에서 낱말 `copy` 가 따로 든 조회(예: `ILIKE '%copy%'`, 별칭 `copy` 뒤에 쉼표). MSSQL 에서 숫자로 시작해 금지 키워드로 끝나는 값이나 이름(예: `'2024UPDATE'`, `[1st_create]`). `copy_no` 같은 이름은 지난다. 지금의 금지 키워드(`update`, `create`)와 같은 한계이고 `query.md` 의 식과도 맞아 그대로 둔다. PR 의 위험에 적는다.
- 바로잡음: 앞 표의 "`COPY` 뒤가 줄바꿈이거나 괄호이면 지난다"는 정확하지 않다. 지난 것은 `COPY item` 과 `FROM`/`TO` 사이에 줄바꿈이 있는 것과, 공백 없이 붙은 `COPY(` 이다.

그쪽에서도 93건 중 93 통과, 타입 검사 여섯 통과, 쿼리 165개 중 막힘 0개를 다시 봤다.
기록만 바뀌었고 새 결과가 없어 두 번째 확인은 돌리지 않았다.

### 2026-12-24 01:54 after 2. 커밋 · 푸시 · PR

PR https://github.com/timonPark/database-chat/pull/324 를 만들었다. 바뀐 파일이 워크플로의 `paths` 에 들지 않아 CI 는 돌지 않는다. 뒤에 바뀐 것의 확인은 약 2분 28초 걸렸다.

### 2026-12-24 05:49 after 3. PR 확인

사용자: 3건 관련해서 화면시연 볼 수 있?어
이 PC 의 Chrome 창(임시 프로필)에서 claude-postgresql 과 claude-mssql 을 보여 주었다. 채팅 화면(실제 DB)의 일반 조회는 각각 표 20행. `SELECT * INTO`, PostgreSQL `COPY(`, MSSQL `SELECT 1DELETE` 는 가짜 DB 를 붙인 서버로 비교했고, main 은 DB 로 전달, 고친 뒤에는 HTTP 400. codex, gemini 앱은 시연하지 않았다. 머지 승인은 아직 없다.
단계가 끝나지 않음.

### 2026-12-24 05:51 after 3. PR 확인

사용자: 실제 데이터로 시연을 보여주세요
고친 claude-postgresql, claude-mssql 앱을 실제 DB 에 붙여 보여 주었다. 조회는 실제 행이 나왔고, `SELECT * INTO`, `COPY(`, `SELECT 1DELETE`(없는 테이블 이름으로) 는 HTTP 400. 보내기 전과 뒤 모두 dvdrental 은 테이블 22개와 film 1000행, AdventureWorksLT2022 는 테이블 15개와 SalesLT.Product 295행. 차단식이 DB 에 보내기 전에 거절하는 것을 가짜 DB 로 먼저 확인한 같은 코드다. 고치기 전 앱은 실제 DB 에 붙이지 않았다. 머지 승인은 아직 없다.
단계가 끝나지 않음.

### 2026-12-24 06:21 after 4. 추가 작업 또는 머지

사용자: 앱 의응답 거절이 뭐에요?
사용자: 이해가 안가요 앱의 응답이 거절로 나와야 성공이라는거에요?
사용자: 그럼 그렇게 설명을 하던가
사용자: 지금 pr이 총 3개인데 테스트는 하나 아닌가?요
사용자: 네 3개 모두 머지하세요
PR #322, #323, #324 의 머지 승인을 받았다. 시연 창과 서버를 끄고 DB 비밀번호가 든 임시 `.env` 를 지웠다.

### 2026-12-24 06:25 after 4. 추가 작업 또는 머지

PR #324 를 squash 머지함. 상태 `MERGED`, 커밋 d9ab7189c344ad45322a56712c38ad3d712e98d5. 리뷰와 댓글은 없었다. 앞 PR 을 머지한 바로 뒤라 `mergeable` 이 `UNKNOWN` 이었는데 기다리지 않고 머지했다(그 전에는 `MERGEABLE`).
그 main 에서 다시 돌렸다(Windows 11): `node --test scripts/tests/select-into.test.mjs` 93건 중 93 통과, 건너뜀 0. FIX 3 에서 실패했던 `scripts/check.sh` 는 종료 0.

### 2026-12-24 06:25 after 5. 회고

겪은 일:
- 중단: PR 확인 대기: 올리지 않음, 정해진 멈춤
- 사용자: 화면 시연과 실제 데이터 시연 부탁: 올리지 않음, 이 이슈의 결과물에 관한 부탁. 직접 브라우저를 열어 보여 주었다
- 사용자: "앱 의응답 거절이 뭐에요?", "이해가 안가요 앱의 응답이 거절로 나와야 성공이라는거에요?", "그럼 그렇게 설명을 하던가": 제안 1, 실수 문제집 항목 28
- 사용자: "지금 pr이 총 3개인데 테스트는 하나 아닌가?요": 실수 문제집 항목 28
- 반영하지 않은 지적: 없음. `/chat` 으로 거절되는 것을 돌려 보지 않은 것은 기록에 적었다
- `scripts/check.sh templates` 가 기존 타입 오류로 실패함: 이 이슈에서 고침
- 숫자에 붙은 다른 키워드와 `COPY` 우회를 처음에 놓침: 이 이슈에서 고침. Mac 템플릿은 #318 에서 다룬다
- `COPY` 우회를 기록에 부정확하게 적음: 이 이슈에서 고침
- TC-06 이 잦아졌는지 알 수 없다는 말을 커밋에 적지 않음: 실수 문제집 항목 25
- `mergeable` 이 `UNKNOWN` 인데 머지함: 실수 문제집 항목 26
- before 7, 8 을 몰아 적음: 실수 문제집 항목 27
- 시연 스크립트를 다시 돌림: 실수 문제집 항목 29
- Gemini 기본 모델, MSSQL 의 IP 접속: PR 확인에서 알림
- `2. database/Microsoft SQL Server/query.md` 의 금지 키워드가 템플릿과 다름: 올리지 않음, 에픽 #316 의 참고에 적었다. 최종 알림에서 말한다

제안:
1. 안내 문서: 시연이나 확인 결과마다 성공인지 실패인지 적게 한다
   - 겪은 일: 시연 결과 표에 "거절 (HTTP 400)"이라고만 적어 사용자가 세 번 다시 물었다 (after 4)
   - 고칠 곳: `CLAUDE.md` "소통"에 한 줄. "시연이나 확인 결과를 보일 때는 결과마다 성공인지 실패인지 적고, 막혀야 성공인 시험은 그렇다고 먼저 말한다."
   - 이미 막는가: 아니다. CLAUDE-snippet.md 의 "멈출 때의 메시지"는 무엇을 먼저 적을지, "결과를 말할 때"는 근거와 날짜를 정할 뿐이다
   - 환경 탓인가: 그렇다. 문서에 없다
   - 되풀이되는가: 사용자가 말로 부탁함
   - 적절: 반박을 버팀(약 24초). 보내기 전에 눈으로 확인할 수 있는 규칙이고 한 줄이라 비용이 작다(두 파일 합쳐 150줄). 소통 규칙이 지켜지지 않은 적이 있다는 반박(항목 1, 4, 9, 14)은 그 규칙들이 순서와 길이를 다뤄 종류가 다르다. 반박이 권한 대로 두 문장을 한 문장으로 줄였다

올리지 않는 것:
- 테스트가 하나인 줄 안 것: 제안 1 이 막지 못한다. 세 PR 을 한 화면에 모아 보인 이번 일에만 해당한다
- 나머지 실수: 내 실수. 이미 규칙이 있거나 한 번뿐이다. 문제집에서 찾은 낱말: 성공, 쉬운(항목 1, 14 와 비슷하나 다름), 몰아(항목 11, 13, 15, 18), Python (없음)

### 2026-12-24 06:25 after 6. 최종 기록

결과: Windows 의 PostgreSQL, MSSQL 앱 여섯이 `SELECT INTO`, MSSQL 의 숫자에 붙은 금지 키워드, PostgreSQL 의 `COPY` 우회를 DB 로 보내지 않고 거절한다. Windows 11 에서 확인했다. Mac 템플릿은 #318 이 고친다.
남은 것(이슈로 만들지 사용자에게 여쭐 것): MSSQL 주소가 IP 이면 Node 26 에서 접속하지 못함, Gemini 템플릿의 기본 모델, 회고 제안 1.
