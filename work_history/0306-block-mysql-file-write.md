# #306 Windows Claude, Codex MySQL 에서 파일을 쓰는 쿼리 막기

| 항목 | 값 |
|---|---|
| 이슈 | https://github.com/timonPark/database-chat/issues/306 |
| 브랜치 | issue/306-block-mysql-file-write |
| 이슈 카테고리 | FIX |
| 시작 시간 | 2026-12-24 00:12 |
| 완료 시간 | 2026-12-24 00:54 |
| PR | https://github.com/timonPark/database-chat/pull/315 |

## 중단

| 중단 시간 | 중단 사유 | 재개 시간 |
|---|---|---|
| 2026-12-24 00:34 | PR 확인 대기 | 2026-12-24 00:51 |

## 이력

### 2026-12-24 00:12 before 5. 이슈 기록 생성 · 진행 표시

1~4 단계: 번호 306 을 받았고(사용자가 #306 다음 #299 순서의 추천에 로그인으로 답함), 이슈를 읽었다. 막는 이슈와 댓글이 없다. 원래 폴더는 `C:/Project/database-chat`. worktree 준비는 `npm ci` 취약점 0 으로 끝났고 `git status --short` 가 비었다.
저장소 로컬 설정에 커밋 이메일이 없어 `m05214@naver.com`, 이름 `timonPark` 을 넣었다. gh 계정은 timonPark.
GitHub 프로젝트 설정이 `없음` 이라 진행 표시는 건너뛰었다.
작업 PC 는 Windows 11 이다. DB 는 사용자가 Mac 의 Docker 에서 제공한다.

### 2026-12-24 00:12 before 6. 브레인스토밍

- 되짚기: Windows 의 claude-mysql, codex-mysql 서버만 차단식에 `LOAD DATA`, `INTO OUTFILE`, `INTO DUMPFILE` 이 없다. DB 계정에 `FILE` 권한이 있으면 조회 앱이 DB 서버에 파일을 쓴다. 나머지 MySQL 템플릿 넷(Mac 셋, Windows gemini)의 차단식에는 있다(`server.ts` 를 grep 으로 확인).
- 닿는 곳: 두 `server.ts` 의 `BLOCKED_SQL_KEYWORDS` 와 시스템 프롬프트의 금지 목록. `/db-query` 와 `/chat` 은 모두 `executeSqlInternal` → `validateSql` 을 지나므로 고칠 검사는 한 곳이다.
- 여쭐 것: 없음. 용어집, 결정 기록과 어긋나는 것 없음. `2. database/MySQL/README.md`, `query.md` 는 이미 세 가지를 막는다고 적고 있어 고치지 않는다.
- 구현 방법: 다른 네 템플릿의 차단식을 그대로 쓴다. 버린 대안: 주석을 지운 뒤 검사하는 것(에픽이 범위 밖으로 정함).
- 만들 것: 두 템플릿의 차단식과 프롬프트, 테스트 `scripts/tests/mysql-file-write.test.mjs`. 내놓는 것: 없음(이슈에 적힌 대로).
- 만들지 않을 것: 다른 템플릿, `INTO/**/OUTFILE` 우회, 접속 문제(#299).
- 완료 기준: 이슈의 넷. 두 템플릿의 `/db-query` 가 세 가지를 HTTP 400 과 금지 키워드 오류로 거절하고 DB 로 보내지 않는다. 소문자, 줄바꿈, 여러 공백도 같다. `SELECT`, `WITH` 는 그대로다. 확인한 OS 를 적는다.
- 확인 수단: (1) 받은 쿼리를 적는 가짜 MySQL(`mysql2` 의 `createServer`)에 서버를 붙이는 테스트. Docker 없이 Windows 에서 돈다. (2) 사용자가 준 Mac 의 MySQL 8.0.46. 계정이 `sakila` SELECT 권한만 있어(`SHOW GRANTS` 로 확인) 파일은 써지지 않는다. 그래서 고치기 전에 파일이 실제로 생기는 것은 재현하지 않고, 쿼리가 DB 까지 가는 것으로 본다. 이슈가 말한 임시 MySQL 대신 이것을 쓰는 것은 사용자가 DB 를 정해 주었기 때문이다.
- 카테고리: FIX. 있던 막음이 두 템플릿에서 빠진 것이다.

### 2026-12-24 00:13 before 7. 이슈 카테고리 확정

FIX. 이슈의 라벨과 같다.

### 2026-12-24 00:13 before 8. 과거 기록 확인

같은 문제를 다룬 기록은 없음(`work_history/` 에서 찾은 낱말: outfile, 차단식, BLOCKED_SQL, validateSql). 테스트의 본보기는 `0298-mysql-auth.md` 의 `scripts/tests/mysql-auth.test.mjs` 다.

### 2026-12-24 00:13 before 9. 플랜 작성

1. 테스트 `scripts/tests/mysql-file-write.test.mjs` 를 쓴다 → 확인: 고치기 전 코드에서 막아야 할 쿼리가 가짜 MySQL 에 닿아 실패한다
2. 고치기 전 서버를 Mac 의 MySQL 에 붙여 `INTO OUTFILE` 을 보낸다 → 확인: DB 가 낸 권한 오류가 온다(쿼리가 DB 까지 갔다)
3. 두 `server.ts` 의 차단식과 프롬프트를 고친다 → 확인: 1번 테스트 통과
4. `scripts/check.sh`, `scripts/check.sh templates` → 확인: 통과
5. CLI 로 claude-mysql, codex-mysql 을 새로 만들어 Mac 의 MySQL 에 붙이고 세 쿼리와 `run-cases.mjs --db mysql` 을 돌린다 → 확인: 400, 케이스 결과가 2026-10 기록보다 나빠지지 않음
6. 독립 검토 → PR

### 2026-12-24 00:14 FIX 1. 버그 재현 대기

테스트로 재현하는 버그라 멈추지 않음. Windows 11 에서 고치기 전 코드로 돌렸다.
- `node --test scripts/tests/mysql-file-write.test.mjs`: 4 통과, 16 실패. 막아야 할 쿼리가 모두 가짜 MySQL 에 닿았다. 예: `actual: [ "SELECT 1 INTO OUTFILE '/tmp/probe' LIMIT 20" ], expected: []`. 통과한 4개는 `SELECT`, `WITH` 조회다.
- 두 템플릿의 서버를 Mac 의 MySQL 8.0.46 에 붙여 `/db-query` 로 보냄: `INTO OUTFILE`(소문자와 줄바꿈 포함), `INTO DUMPFILE` 은 HTTP 500 `Access denied; you need (at least one of) the FILE privilege(s) for this operation`. DB 가 낸 오류이므로 서버는 막지 않았다. `EXPLAIN LOAD DATA` 는 DB 의 문법 오류로 500.
- 계정에 `FILE` 권한이 없어 파일이 실제로 생기는 것은 재현하지 않았다.

### 2026-12-24 00:14 FIX 2. 코드 수정

- 원인: Windows 템플릿 14개를 만든 커밋 a4b804eccc878b3d7307cd759baa55d19c3f6723 의 두 템플릿 차단식에 세 가지가 빠져 있다.
- `templates/windows/{claude,codex}-mysql/server.ts` 의 `BLOCKED_SQL_KEYWORDS` 와 시스템 프롬프트 금지 목록에 `LOAD DATA`, `INTO OUTFILE`, `INTO DUMPFILE` 을 더했다. 파일마다 두 줄이다. 두 차단식은 Windows gemini-mysql 의 것과 같다(`diff` 로 비교).
- 테스트 `scripts/tests/mysql-file-write.test.mjs` 를 더했다.

### 2026-12-24 00:26 FIX 3. 테스트·검사 통과

모두 Windows 11, Node v26.15.0 에서 돌렸다.
- `node --test scripts/tests/mysql-file-write.test.mjs`: 20 통과, 0 실패, 0 건너뜀. 고치기 전에는 4 통과, 16 실패.
- `scripts/check.sh templates`: 통과. windows 의 claude-mysql, codex-mysql 타입 검사.
- `scripts/check.sh`: 실패. 빌드와 실행 권한은 지났고 시작 화면에서 `TTY initialization failed: uv_tty_init returned EBADF` 로 끝났다. 파이프를 표준 입력으로 주면 `node dist/index.js` 를 바로 돌려도 같다. `src/`, `package.json`, `scripts/check.sh` 는 origin/main 과 같으므로(`git diff origin/main --stat` 출력 없음) 이 변경 때문이 아니라 이 검사가 Windows 에서 통과하지 못하는 것이다. main 의 마지막 CI(Linux, 커밋 848df94bfc10e29e0e8381035b3b9937aa8ad73a)는 성공이다.
- 대신 가상 터미널(node-pty, 저장소 밖)로 `dist/index.js` 를 끝까지 돌렸다. 시작 화면이 나오고 claude-mysql, codex-mysql 프로젝트가 만들어졌다. 두 `server.ts` 는 고친 템플릿과 같다.
- 새로 만든 두 프로젝트에서 `npm run schema` 가 16개 테이블을 만들었고, Mac 의 MySQL 8.0.46 에 붙인 서버의 `/db-query` 가 `INTO OUTFILE`(소문자와 줄바꿈 포함), `INTO DUMPFILE`, `LOAD DATA` 를 HTTP 400 "허용되지 않는 SQL 키워드가 포함되어 있습니다."로 거절했다. `SELECT`, `WITH` 는 200.
- `run-cases.mjs --db mysql`: 두 템플릿 모두 26건 중 25 통과, TC-01 실패("영화 목록 5개 보여줘"에 500건). 고치기 전 `server.ts` 로 TC-01 만 3번씩 돌려도 claude 2번, codex 3번 실패한다. 고친 뒤 3번은 claude 0번, codex 3번 실패. 이 변경 때문이 아니다. 프롬프트의 "LIMIT 은 반드시 ${limit} 로 명시"와 질문의 5개가 부딪힌다. PostgreSQL 은 같은 케이스의 질문에서 개수를 뺐다(커밋 4045b737b528192bb8fb6fb19a8bcb0ba9d5822b).

### 2026-12-24 00:30 after 1. 테스트·검사와 검토

검토: Claude Code 서브에이전트(Claude Opus 5.6, claude-opus-5-6), 약 2분 30초, 커밋 5bc48e93404b28e842d0f7f6eb45fc787e63e78c. 지적 8개: 높음 0, 중간 3, 낮음 5. 내놓는 것은 이슈에 없고, 지우거나 이름을 바꾼 것도 없다.

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| Claude Code | claude-mysql/server.ts:191, codex-mysql/server.ts:193 | `SELECT 1.0INTO OUTFILE` 처럼 숫자에 붙은 `INTO` 가 차단식을 지난다 | 적합, 반영 | Mac 의 MySQL 8.0.46 에서 DB 의 FILE 권한 오류가 와 DB 까지 간 것을 확인. `INTO` 앞의 `\b` 를 뺐다. 더한 테스트 4개가 고치기 전에 실패(26 중 22 통과, 4 실패). 함께 지적된 `\NINTO` 는 이 MySQL 에서 문법 오류지만 이제 서버가 막는다. 다른 MySQL 템플릿 넷은 범위 밖 |
| Claude Code | 이 기록 FIX 3 | 2026-10 기록보다 나빠졌는데 적지 않음 | 적합, 여기서 바로잡음 | 2026-10-10 기록은 claude 26 통과, codex 25 통과 · 1 검토 필요이고 둘 다 TC-01 통과. 이번에는 둘 다 25 통과 · TC-01 실패. 플랜 5번의 "나빠지지 않음"은 채우지 못했다. 고치기 전 server.ts 로도 실패해 이 변경 탓은 아니다 |
| Claude Code | 이 기록 FIX 3 | 제목은 통과인데 `scripts/check.sh` 는 실패 | 적합, 여기서 바로잡음 | 검사가 모두 통과한 것이 아니다. `scripts/check.sh` 는 Windows 에서 실패한 채다. PR 확인에서 알린다. 이 PR 은 CI 의 `paths` 에 들지 않아 CI 도 돌지 않는다 |
| Claude Code | 이 기록 FIX 3, 테스트 | `LOAD DATA` 를 무엇으로 보냈는지 정확하지 않음 | 적합, 반영 | 금지 키워드 오류는 `EXPLAIN LOAD DATA` 의 결과다. `LOAD DATA` 로 시작하면 "…쿼리만 허용됩니다." 로 400. 둘 다 DB 로 가지 않는다. 테스트 2개를 더함(원래 막히던 동작이라 고치기 전에도 통과) |
| Claude Code | docs/windows-platform-spec.md | 새 Windows 특성을 적지 않음 | 적합, 반영 | 11절을 더함 |
| Claude Code | PostgreSQL · MSSQL 템플릿의 차단식 | `SELECT * INTO new_table` 로 테이블을 만드는 쿼리를 막지 않음 | 사실, 범위 밖 | 두 DB 의 차단식에 `INTO` 단독이 없는 것을 grep 으로 확인. 실제 DB 에서 돌리지 않음. PR 확인에서 알린다 |
| Claude Code | 테스트 | `/chat` 경로의 테스트가 없음 | 사실, 여기 적음 | 채팅은 같은 `executeSqlInternal` → `validateSql` 을 지나는 것을 코드로만 확인했다 |
| Claude Code | 테스트의 `received`, `servers` | 바뀌는 객체인데 이유 주석이 없음 | 적합, 반영 | 주석을 더함 |

반영 뒤(Windows 11):
- `mysql-file-write.test.mjs` 26 통과, 0 실패, 0 건너뜀. `scripts/check.sh templates` 통과. `scripts/check.sh` 는 같은 TTY 오류로 실패.
- 두 서버를 Mac 의 MySQL 에 붙여 `1.0INTO OUTFILE`, `into  outfile`, `LOAD DATA` 400, `SELECT`, `WITH` 200.
- `run-cases.mjs --skip-chat` 두 템플릿 모두 12 통과. 프롬프트는 검토 뒤에 바뀌지 않아 자연어 케이스는 다시 돌리지 않았다.
뒤에 바뀐 것의 확인을 맡긴다. 단계가 끝나지 않음.

### 2026-12-24 00:32 after 1. 테스트·검사와 검토

뒤에 바뀐 것의 확인: Claude Code 서브에이전트(Claude Opus 5.6, claude-opus-5-6), 커밋 7ed22b89dba7ecc2d362dbae6b5df44d40584ff4. 걸린 시간은 받지 못함. 낮음 3개이고 코드 지적은 없다. 테스트 26 통과와 새 테스트 4개가 앞 커밋에서 실패하는 것을 확인받았다.

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| Claude Code | docs/windows-platform-spec.md:259 | Windows 에서도 배너는 나온다. 차이는 첫 질문과 종료 코드다 | 적합, 반영 | FIX 3 에서 돌린 출력에도 배너가 있다. 문장을 고침 |
| Claude Code | 2. database/MySQL/query.md:33 | 예시 차단식이 `1.0INTO OUTFILE` 을 놓치는 예전 식이다 | 적합, 반영 | 새 템플릿이 베끼는 예시라 두 템플릿의 식으로 바꿈. before 6 의 "문서를 고치지 않는다"를 이 한 줄만 바꿈 |
| Claude Code | 이 기록의 검토 표 첫 행 | 다른 MySQL 템플릿 넷을 알린다는 말이 없다 | 적합, 여기서 바로잡음 | Mac 셋과 Windows gemini-mysql 은 `1.0INTO OUTFILE` 을 막지 않는다. PR 확인에서 알린다. FIX 2 의 "Windows gemini-mysql 의 것과 같다"는 첫 커밋까지만 맞다 |

바뀐 것은 문서뿐이라 테스트는 다시 돌리지 않았다. 이 차이를 한 번 더 확인받는다. 단계가 끝나지 않음.

### 2026-12-24 00:33 after 1. 테스트·검사와 검토

두 번째 확인: Claude Code 서브에이전트(Claude Opus 5.6, claude-opus-5-6), 커밋 dcd39b4316725baab4618926b641db574bb2a278. 반영한 지적은 모두 고쳐져 있다. 낮음 2개가 남았고, 두 번째 확인이 찾은 것이라 고치지 않고 PR 확인에서 알린다.

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| Claude Code | 2. database/MySQL/query.md:33 | 예시 차단식의 `INTO` 앞에 `\b` 가 없는 이유가 문서에 없다. 5행의 기준 구현 경로는 전부터 낡았다 | 적합, 반영하지 않음 | 이유는 두 템플릿의 주석에 있다 |
| Claude Code | docs/windows-platform-spec.md:259 | Linux 에서 첫 질문까지 나온다는 것은 CI 가 확인하지 않는다 | 적합, 반영하지 않음 | `scripts/check.sh` 는 종료 코드와 `create-database-chat` 만 본다 |

### 2026-12-24 00:34 after 2. 커밋 · 푸시 · PR

PR https://github.com/timonPark/database-chat/pull/315 을 만들었다. 라벨 `risk:low`(서버 내부 엔드포인트의 검사에 닿음). 처음 쓴 본문의 "5개 반영, 1개 바로잡음"은 틀려 "4개 반영, 2개 바로잡음"으로 고쳤다.

### 2026-12-24 00:34 after 3. PR 확인

PR #315 의 확인을 부탁한다. CI 는 바뀐 파일이 `paths` 에 들지 않아 실행되지 않았다.
단계가 끝나지 않음.

### 2026-12-24 00:46 after 3. PR 확인

사용자: 화면시연 가능한가요?
고친 템플릿으로 claude-mysql 을 새로 만들어 이 PC 에서 띄운다. 머지 승인은 아직 없다.
단계가 끝나지 않음.

### 2026-12-24 00:51 after 3. PR 확인

사용자: 본인이 브라우저 못열어?요
주소와 콘솔 명령만 알려 주고 브라우저 조작을 사용자에게 넘긴 것이 잘못이다. 이 PC 의 Chrome 창(임시 프로필)을 열어 직접 시연했다: 질문 "R 등급 영화 중 상영시간이 긴 순서로 제목, 상영시간, 등급 보여줘"에 표 20행, 같은 페이지에서 보낸 `INTO OUTFILE` 은 HTTP 400.
채팅에 `INTO OUTFILE` 을 그대로 써 달라고 하면 LLM 이 그 부분을 빼고 조회 SQL 을 내, 채팅으로 거절되는 화면은 보지 못했다. 머지 승인은 아직 없다.
단계가 끝나지 않음.

### 2026-12-24 00:51 after 3. PR 확인

사용자: 네 머지하세요
머지를 승인함.

### 2026-12-24 00:52 after 4. 추가 작업 또는 머지

PR #315 를 squash 머지함. 상태 `MERGED`, 커밋 0462cc39748333eb91bcce9a93adba077f7684e3. 리뷰와 댓글은 없었다.

### 2026-12-24 00:54 after 5. 회고

겪은 일:
- 중단: PR 확인 대기: 올리지 않음, 정해진 멈춤
- 사용자: "화면시연 가능한가요?", "본인이 브라우저 못열어?요": 실수 문제집 항목 17
- 반영하지 않은 지적: PostgreSQL · MSSQL 의 `SELECT INTO`, `/chat` 경로 테스트, 두 번째 확인의 문서 2개: PR 확인에서 알림
- 다른 MySQL 템플릿 넷의 `1.0INTO OUTFILE`, TC-01: PR 확인에서 알림
- `scripts/check.sh` 가 Windows 에서 늘 실패함: 제안 1
- 프로젝트 만들기, 서버 띄우기를 일회용 스크립트로 함: 제안 2
- 그 스크립트의 실수 둘(provider 순서, `.env` 줄바꿈): 실수 문제집 항목 21
- before 8, 9 를 몰아 적음: 실수 문제집 항목 18
- 실패한 검사와 나빠진 결과를 분명히 적지 않음: 실수 문제집 항목 19, 이 이슈에서 고침
- PR 본문의 개수가 틀림: 실수 문제집 항목 20, 이 이슈에서 고침
- 첫 수정이 다른 템플릿의 식을 그대로 베껴 `1.0INTO` 를 놓침: 이 이슈에서 고침
- 첫 확인의 걸린 시간을 나중에 받음(약 1분 43초), 두 번째 확인은 약 38초: 올리지 않음, 여기서 채움

제안:
1. 자동 검사: `scripts/check.sh` 의 시작 화면 확인이 Windows 에서도 판정되게 한다
   - 겪은 일: 변경과 무관하게 늘 실패해 원인을 따로 가렸다 (FIX 3, after 1)
   - 고칠 곳: `scripts/check.sh`. Windows 에서는 배너가 나왔고 오류가 `uv_tty_init ... EBADF` 일 때만 통과로 보고, "첫 질문은 확인하지 않음"을 출력한다. Mac 과 Linux 의 판정은 그대로 둔다. 새 의존성은 넣지 않는다
   - 이미 막는가: 아니다. 스펙 11절은 현상만 적고, CI 는 Linux 에서만 돈다
   - 환경 탓인가: 그렇다. 문서대로 돌려도 실패한다
   - 되풀이되는가: 그렇다. 열린 #299, #308, #70 등 Windows 이슈마다 난다
   - 적절: 반박을 버팀. 늘 실패하는 검사는 진짜 실패를 가린다. 반박대로 문구를 좁혔다
2. 도구: 확인용 서버 명령이 Windows 템플릿도 띄우게 한다
   - 겪은 일: `scripts/dev-servers.sh` 가 Mac 템플릿만 띄워 프로젝트 만들기와 서버 띄우기를 일회용 스크립트로 했고, 시연 때 다시 만들었다 (FIX 3, after 3)
   - 고칠 곳: `scripts/dev-servers.mjs` 와 `CLAUDE.md` 설정 표의 "확인용 서버". CLI 를 조작하는 방법은 그 이슈의 브레인스토밍에서 정한다. Mac 의 동작은 그대로여야 하고, 이 PC 에서는 Mac 을 확인할 수 없다
   - 이미 막는가: 아니다. 설정 표가 "Mac 템플릿만 띄운다"고 한다
   - 환경 탓인가: 그렇다. 쓸 명령이 없다
   - 되풀이되는가: 그렇다. #299, #308 은 템플릿 셋씩, #245 는 15개를 Windows 에서 확인해야 한다
   - 적절: 반박을 버팀. 다만 비용이 크다: 파이프로 CLI 를 조작할 수 없고 프로세스 종료 방식도 다르다. `.env` 쓰기는 이 명령이 하지 않아 막지 못한다

올리지 않는 것:
- 화면 시연을 넘긴 것: 내 실수. 이미 규칙이 있다. 문제집에서 찾은 낱말: 브라우저, 직접, 조작 (같은 실수 없음)
- 몰아 적은 기록: 내 실수. 항목 11, 13, 15 의 되풀이. 지금 규칙이 분명하고 이번에는 두 항목뿐이라 제안하지 않는다
- 통과로 읽히게 적은 기록, 틀린 개수: 내 실수. 이미 규칙이 있다. 문제집에서 찾은 낱말: 개수, 세어 (같은 실수 없음)
- 일회용 스크립트의 실수: 내 실수. 항목 10 과 비슷하다

### 2026-12-24 00:54 after 6. 최종 기록

결과: Windows 의 claude-mysql, codex-mysql 로 새로 만든 프로젝트는 DB 서버에 파일을 쓰는 쿼리를 DB 로 보내지 않고 거절한다. Windows 11 에서 확인했다.
남은 것(이슈로 만들지 사용자에게 여쭐 것): PostgreSQL · MSSQL 의 `SELECT INTO`, 다른 MySQL 템플릿 넷의 `1.0INTO OUTFILE`, MySQL TC-01, 회고 제안 1 과 2.
