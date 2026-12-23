# #317 Windows 의 PostgreSQL, MSSQL 에서 테이블을 만드는 SELECT INTO 막기

| 항목 | 값 |
|---|---|
| 이슈 | https://github.com/timonPark/database-chat/issues/317 |
| 브랜치 | issue/317-windows-select-into |
| 이슈 카테고리 | FIX |
| 시작 시간 | 2026-12-24 01:01 |
| 완료 시간 | |
| PR | |

## 중단

| 중단 시간 | 중단 사유 | 재개 시간 |
|---|---|---|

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
