# #312 Windows 템플릿의 똑같은 파일을 한 벌로 줄이기

| 항목 | 값 |
|---|---|
| 이슈 | https://github.com/timonPark/database-chat/issues/312 |
| 브랜치 | issue/312-shared-windows-files |
| 이슈 카테고리 | REFACTOR |
| 시작 시간 | 2026-12-25 22:14 |
| 완료 시간 | 2026-12-26 09:53 |
| PR | https://github.com/timonPark/database-chat/pull/360 |

## 중단

| 중단 시간 | 중단 사유 | 재개 시간 |
|---|---|---|
| 2026-12-25 23:03 | after 3. PR 확인 대기 | 2026-12-26 09:47 |

## 이력

### 2026-12-25 22:14 before 5. 이슈 기록 생성 · 진행 표시

1~4 단계: 312번. OPEN, 라벨 `REFACTOR`, 막는 이슈 #308 과 #311 은 CLOSED, 댓글 없음, 부모는 에픽 #310. `origin/main`(6e67d46)에서 브랜치와 worktree 를 만들었다. 원래 폴더는 `C:/Project/database-chat`(main). 준비 명령이 성공했고 작업 폴더가 깨끗했다. Windows 11, Node v26.15.0. 이슈의 OS(Windows)와 이 PC 가 같다.
GitHub 프로젝트가 `없음` 이라 진행 표시는 건너뛰었다.

### 2026-12-25 22:15 before 6. 브레인스토밍

앞 항목의 커밋은 6e67d46 이 아니라 전체로 적는다: 6e67d46 으로 시작하는 `origin/main` 의 해시는 이 항목 끝에 있다.
- 읽은 것: 이슈, #311 의 기록, `src/compose-template.ts`, `src/index.ts` 의 만드는 단계, `src/line-endings.ts`, `scripts/check.sh`, `scripts/compose-template.mjs`, 템플릿 폴더를 가리키는 테스트, `docs/windows-platform-spec.md` 의 0, 1, 7, 8, 12절, README 의 "새 조합 템플릿 추가", `GLOSSARY.md`, `docs/adr/` 넷의 제목(닿는 결정 없음).
- 되짚기: Windows 템플릿 15개가 저마다 가진 같은 파일을 한 벌로 줄인다. 만든 앱은 바이트까지 전과 같아야 한다. 화면은 바뀌지 않는다.
- git blob 으로 비교한 것: `sql-analyze.ts`, `build-columns.ts`(SQL), `load-schema-index.ts`(SQL) 는 Windows 12개와 `shared/mac/sql` 이 같다. `pipeline-analyze.ts`, `build-columns.ts`, `load-schema-index.ts` 는 Windows MongoDB 3개와 `shared/mac/mongodb` 가 같다. `mysql-auth.ts` 는 Windows MySQL 3개와 `shared/mac/mysql` 이 같다. `find-cli.ts` 는 Windows 15개가 같다. 달라진 파일이 없어 이슈대로 모두 옮긴다.
- 화면: SQL 은 claude-mysql 과 codex-oracle, MongoDB 는 claude 와 gemini 를 비교해 `<title>` 과 `<h1>` 두 줄만 달랐다. 나머지는 옮길 때 만든 앱의 비교로 본다.
- 방법: `composeTemplate` 이 이미 `all` 과 `windows` 를 읽고 화면의 `{{PRODUCT_NAME}}` 을 채우므로 `src/` 는 고치지 않는다. 파일을 옮기고 자리표시만 넣는다.
- 함께 고칠 것: 템플릿 폴더를 직접 읽는 테스트 셋(`find-cli`, `windows-mysql-auth`, `windows-mongo-sensitive-fields`)은 합친 결과를 쓰게 한다. `check.test.sh` 는 `shared/mac/mysql` 의 경로를 쓴다. 문서는 `CLAUDE.md` 의 구조 절, README 둘, `windows-platform-spec.md` 의 0절(합친 결과를 새 템플릿으로 쓰면 공유 파일과 겹친다), 1절의 경로, 7절의 비교 명령. 7절의 규칙은 그대로 둔다.
- 고치지 않아도 되는 것: `windows-bat`(배치 파일과 `.env.example` 만 읽음), `windows-readme`(스캐폴더로 만듦), `dev-servers`(Mac 만), CLI 의 덮어쓰지 않는 규칙(만든 폴더에 파일이 있는지로 본다).
- 만들 것(내놓는 것): Windows 에서도 쓰는 `templates/shared/`. 만들지 않을 것: 이슈의 "범위 밖", Mac 템플릿의 다른 파일.
- 완료 기준: 이슈의 넷. 확인 수단: 바꾸기 전과 뒤의 CLI 로 만든 30개 조합의 `diff -r`, 기존 테스트, 실제 Windows 앱 둘(MySQL, MongoDB)의 서버와 화면. `windows-mysql-auth` 는 임시 MySQL 이 필요해 #299 처럼 8.0 zip 을 세션 임시 폴더에 받아 쓰고 지운다. Mac 은 파일 비교까지만 한다.
- 여쭐 것: 없음. 화면 두 벌과 `mysql-auth.ts` 는 사용자가 이미 정했다.
- 카테고리: REFACTOR.

### 2026-12-25 22:15 before 7. 이슈 카테고리 확정

`REFACTOR`. 붙어 있는 라벨과 같다. 만든 앱의 동작은 바뀌지 않는다.
앞 항목에 빠진 시작 커밋: 6e67d46b2698fa6b2743a186458529b12a57e863.

### 2026-12-25 22:15 before 8. 과거 기록 확인

같은 카테고리의 기록은 `0311-shared-mac-files.md` 하나다. 방법(바꾸기 전과 뒤의 CLI 로 만든 앱을 `diff -r`)을 그대로 쓴다. `0072-windows-cli-lookup.md`(`find-cli.ts` 를 만든 일), `0299-windows-mysql-auth.md`(임시 MySQL 로 돌리는 테스트), `0308-windows-mongo-sensitive.md` 를 참고한다.

### 2026-12-25 22:16 before 9. 플랜 작성

1. 기준을 뜬다: 지금 코드로 검사와 테스트를 돌리고, 30개 조합 × (기존 DB, Docker 와 샘플) 60개 앱을 만든다. 확인: 두 번 만든 결과가 같다.
2. 파일을 `templates/shared/all/`, `templates/shared/windows/` 로 옮긴다. 확인: 60개 앱이 기준과 `diff -r` 로 같고, 옮긴 파일이 Windows 템플릿에 없다.
3. 템플릿 폴더를 읽는 테스트 셋과 `check.test.sh` 가 합친 결과를 쓰게 한다. 확인: 옮긴 뒤 고치기 전에는 실패하고, 고친 뒤 기준과 같은 개수로 통과한다.
4. `CLAUDE.md`, README 둘, `windows-platform-spec.md` 를 고친다. 확인: 0절과 7절에 적은 명령을 그대로 돌려 본다.
5. 실제 Windows 에서 새로 만든 claude-mysql 과 claude-mongodb 의 서버를 띄워 화면에서 질문한다. 확인: 조회 결과가 나온다.

### 2026-12-25 22:34 REFACTOR 1. 바꾸기 전 결과

커밋 6e67d46b2698fa6b2743a186458529b12a57e863 의 코드, Windows 11, Node v26.15.0.
- 설정의 검사: `scripts/check.sh` 통과(시작 화면의 이름까지만), `scripts/check.sh templates` 통과(달라진 템플릿 없음).
- 모두 통과, 건너뜀 0: `compose-template` 8, `find-cli` 62, `windows-readme` 17, `line-endings` 3, `gemini-install` 21, `windows-bat` 105, `windows-mongo-sensitive-fields` 27, `mysql-file-write` 78, `select-into` 186, `windows-mysql-auth` 54(임시 MySQL 8.0.46, `mysqld.exe` 서명 Oracle America, Inc. 유효).
- `check.test.sh` 20개 중 19 통과, 1 실패: `test_overlapping_file_fails`. 겹침은 막히는데 Windows 의 메시지는 `scripts\history-db.ts` 이고 테스트는 `scripts/history-db.ts` 를 기대한다. 설정의 "실행과 검사"가 아니고 원인이 테스트의 기대 문구뿐이라 멈추지 않는다. 이 이슈가 고치는 파일이므로 함께 고친다. 20개를 한꺼번에 띄우는 테스트라 임시 사본에서 동시에 2개씩 돌렸다.
- 돌리지 못함: `dev-servers`(Mac 의 `.sh` 를 직접 띄우는 테스트라 Windows 에서 끝나지 않아 껐다), `mysql-auth`(Mac, Docker 필요). `mongo-sensitive-fields`(Mac)와 `claude-child-env`(`main` 에서 이미 실패한다고 #311 에 적힘)는 돌리지 않았다.
- 비교용 앱: 30개 조합 × (기존 DB, Docker 와 샘플) 60개를 두 번 만들어 `diff -r` 이 같았다. 파일은 1428개다. Mac 쪽 30개는 플랫폼 값만 바꿔 만든 것이다.

### 2026-12-25 22:43 REFACTOR 1. 리팩토링

- 옮김: `templates/shared/mac/` 의 `sql`, `mongodb`, `mysql` 폴더(파일 7개)를 `templates/shared/all/` 로 옮겼다. `templates/shared/mac/` 에는 `common` 의 둘(화면, `history-db.ts`)만 남았다. `find-cli.ts` 는 `templates/shared/windows/common/`, 화면은 `templates/shared/windows/sql/` 과 `mongodb/` 에 한 벌씩 두고 제품 이름 자리에 `{{PRODUCT_NAME}}` 을 넣었다.
- git 이 센 것: 이름 바꿈 10, 지움 75. Windows 템플릿에 옮긴 파일이 남은 것은 0개다. `src/` 는 고치지 않았다.
- 자리표시를 처음에 ` Chat` 까지 바꿔 넣었다가 비교하기 전에 바로잡았다.
- 테스트: `find-cli`, `windows-mongo-sensitive-fields`, `windows-mysql-auth` 가 합친 결과를 쓴다. 고치기 전에 돌려 `find-cli` 는 rc 1, `windows-mongo-sensitive-fields` 는 27개 모두 실패하는 것을 봤다. `windows-mysql-auth` 는 고치기 전에 돌려 보지 않았다(같은 복사 방법). `check.test.sh` 는 공유 파일이 바뀌면 두 OS 의 MySQL 템플릿 6개를 모두 검사하는지 보고, 겹침 테스트의 기대 문구가 Windows 에서도 맞게 했다.
- 문서: `CLAUDE.md` 의 구조 절, README 둘, `windows-platform-spec.md` 0절, 1절, 7절의 검증 명령. 7절의 규칙은 그대로다. 0절의 안내대로 임시 복제본에서 새 Windows 템플릿을 만들어 합쳐 보니 `server.ts` 가 쓰는 `scripts/` 파일 5개가 모두 있었다. 7절의 명령을 돌린 결과는 거기 적힌 허용 차이뿐이었다.

### 2026-12-25 22:51 REFACTOR 2. 테스트·검사 통과

Windows 11, Node v26.15.0. 바꾸기 전은 앞의 "바꾸기 전 결과"다.

| 명령 | 바꾸기 전 | 바꾼 뒤 |
|---|---|---|
| `scripts/check.sh` | 통과(시작 화면의 이름까지만) | 같음 |
| `scripts/check.sh templates` | 통과(달라진 것 없음) | 30개 템플릿 통과(Mac 15, Windows 15) |
| `check.test.sh`(임시 사본에서 동시에 2개씩) | 19 통과, 1 실패 | 20 통과 |
| `compose-template` | 8 | 8 |
| `find-cli` | 62 | 62 |
| `windows-readme` | 17 | 17 |
| `line-endings` | 3 | 3 |
| `gemini-install` | 21 | 21 |
| `windows-bat` | 105 | 105 |
| `windows-mongo-sensitive-fields` | 27 | 27 |
| `windows-mysql-auth`(임시 MySQL 8.0.46) | 54 | 54 |
| `mysql-file-write` | 78 | 78 |
| `select-into` | 186 | 186 |

- 건너뛴 테스트 0. 돌리지 못한 것은 바꾸기 전 결과에 적은 넷과 같다.
- 30개 조합 × 2방식 60개 앱(파일 1428개)이 바꾸기 전과 `diff -r` 로 같다. 저장소를 CRLF 로 푼 폴더와 LF 로 푼 폴더에서 각각 비교했다. Mac 쪽은 이 PC 에서 플랫폼 값만 바꿔 만든 파일의 비교이고 Mac 에서 실행하지 않았다.
- `npm pack --dry-run` 목록에 `templates/shared/` 파일 12개가 있다.
- 실제 Windows: 새로 만든 claude-postgresql 과 claude-mongodb 에서 `npm run schema`(테이블 15개, 컬렉션 23개)를 돌리고 서버를 띄웠다. 창을 숨긴 Chrome 의 화면에 "배우 5명만 보여줘", "영화 5편만 보여줘"를 넣어 둘 다 5건이 나왔고 화면 오류가 없었다. 제목은 `Claude PostgreSQL Chat`, `Claude Mongo Chat` 이다. DB 는 사용자의 시험 DB(조회만)다. 플랜의 claude-mysql 은 사용자 DB 의 비밀번호가 저장소에 없어 바꿨다. SQL 12개의 화면은 같은 파일이다.
- 확인용 스크립트가 화면이 열리기 전에 입력해 한 번 헛돌아 고쳐 다시 돌렸다.

### 2026-12-25 22:57 after 1. 독립 검토와 반영

검토: Claude Code 서브에이전트(claude-opus-5-6), 227초, 커밋 5f7f99093c24597dd6ec1157169db0028e1f315c. 지적 7개(중간 1, 낮음 6)이고 코드 버그는 없다. 반영 4, 사용자에게 여쭐 것 1, 범위 밖 2(그중 하나는 기록만 바로잡음). 검토도 30개 조합을 따로 합쳐(533개 파일) `origin/main` 과 같은 것을 봤다.

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| Claude Code | `CLAUDE.md` "Mac과 Windows" | `shared/all` 의 파일을 고치면 두 OS 가 함께 바뀌는데, 어느 PC 에서 하고 확인을 어떻게 하는지 규칙이 없다 | 적합, 반영하지 않음 | 규칙을 정하는 것은 사용자다. PR 확인에서 여쭌다 |
| Claude Code | `docs/windows-platform-spec.md` 0절 | 화면이 두 벌이라는 말이 없다(1부 3번에서 짐작) | 적합, 반영 | 두 경로를 적었다 |
| Claude Code | `scripts/tests/claude-child-env.test.sh` | Windows 템플릿의 파일을 직접 복사하는 넷째 테스트다 | 사실, 범위 밖 | before 6 과 커밋의 "셋"은 이 이슈가 고친 테스트의 수이고, 직접 읽는 것은 이것까지 넷이다. `find-cli.ts` 없이 스크립트만 복사해 `origin/main` 에서도 실패한다. #311 의 PR 확인에서 이미 알렸다 |
| Claude Code | 같은 0절의 `history-db.ts` | #245 가 이 파일을 옮기면 안내가 틀린다(놓을 자리도 없음) | 적합, 반영 | "`templates/shared/mac/` 에만 있는 것(지금은 …)을 `scripts/` 에" 로 고쳤다 |
| Claude Code | #245, #279 본문 | 템플릿마다 화면과 `history-db.ts` 를 둔다고 적혀 있다 | 사실, 범위 밖 | #245 의 체크리스트에서 봤다. PR 확인에서 알린다 |
| Claude Code | `find-cli.test.mjs` | "모든 템플릿에서 같다"는 이제 실패할 수 없다 | 적합, 반영 | "15개 템플릿에 모두 들어간다"로 바꿨다. 파일 이름을 잠시 바꾸니 이 테스트가 실패했다 |
| Claude Code | `compose-template.test.mjs` | Windows 화면의 제품 이름을 보는 테스트가 없다 | 적합, 반영 | Windows 의 SQL 과 MongoDB 를 하나씩 더했다. 두 화면의 `<h1>` 자리표시를 잠시 바꾸니 더한 둘이 실패했다(10개 중 8 통과, 2 실패) |

깨뜨린 파일은 복사본으로 되돌리고 `cmp` 로 같은 것을 봤다. 되돌린 뒤 `compose-template` 10 통과(8 에서 2 늘어남), `find-cli` 62 통과, `scripts/check.sh` 통과.
단계가 끝나지 않음. `scripts/check.sh templates` 를 다시 돌리는 중이고, 뒤에 바뀐 것의 확인이 남았다.

### 2026-12-25 23:00 after 1. 뒤에 바뀐 것의 확인

Claude Code 서브에이전트(claude-opus-5-6), 커밋 9c572a46ef8b6ac6d8bc212cb1a506d58264e1f7. 코드, 테스트, 스펙에는 지적이 없고 기록에 하나 있다.

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| Claude Code | 앞 항목의 "직접 읽는 것은 이것까지 넷" | `windows-bat.test.mjs` 도 `templates/windows` 를 직접 읽는다 | 적합, 여기서 바로잡음 | 직접 읽는 테스트는 다섯이고, 그 가운데 이번에 옮긴 파일이 필요한 것이 넷이다. `windows-bat` 은 `.bat` 과 `.env.example` 만 읽어 고칠 것이 없다 |

반영한 뒤의 결과: `scripts/check.sh` 통과, `scripts/check.sh templates` 30개 통과, `compose-template` 10, `find-cli` 62, `windows-readme` 17 통과. 나머지 테스트가 읽는 파일은 5f7f99093c24597dd6ec1157169db0028e1f315c 뒤로 바뀌지 않아 다시 돌리지 않았다.
내놓는 것(Windows 에서도 쓰는 `templates/shared/`)이 있다. 이름이 바뀐 옛 경로 `templates/shared/mac/` 의 `sql`, `mongodb`, `mysql` 과 `templates/windows/<조합>/scripts/find-cli.ts` 는 문서에 남아 있지 않다. 더한 결정 기록은 없다.

### 2026-12-25 23:01 after 2. 커밋 · 푸시 · PR

https://github.com/timonPark/database-chat/pull/360 , 라벨 `risk:medium`(파급 범위, 민감도). 바뀐 파일이 `check.yml` 의 `paths` 에 들지 않는다.

### 2026-12-26 09:48 after 3. PR 확인

사용자: "네 머지해주세요"

여쭌 것은 셋이고 "예"면 추천대로 한다고 알렸다. 그래서 답을 셋 모두의 승인으로 읽었다.
1. `templates/shared/all/` 을 고칠 때의 규칙을 이 PR 의 `CLAUDE.md` 에 넣는다.
2. #245, #279 에 새 구조를 알리는 댓글을 남긴다.
3. 1번을 넣은 뒤 PR #360 을 `main` 에 머지한다.

1번은 "Mac과 Windows" 절에 한 줄로 넣었다. `CLAUDE.md` 와 `CLAUDE-snippet.md` 는 합쳐 160줄이다(200줄 이하). 시연 서버 둘과 시연 화면을 닫았다.

### 2026-12-26 09:52 after 1. 더한 규칙의 검사와 확인

`scripts/check.sh` 통과, `scripts/check.sh templates` 30개 통과(Mac 15, Windows 15), 실패 0. 규칙 한 줄과 기록만 바뀌어 다른 테스트는 다시 돌리지 않았다.

뒤에 바뀐 것의 확인: Claude Code 서브에이전트(claude-opus-5-6), 63초, 커밋 aa582028105a8277eca697af6ec93d3992239b28. 지적 없음. `scripts/check.sh templates` 가 `templates/shared/all/` 의 파일이 바뀌면 그것을 쓰는 두 OS 의 템플릿을 모두 검사하는 것을 스크립트에서 봤다. PR 본문에 규칙이 없다고 알려 줘서 한 줄 더한다.

### 2026-12-26 09:53 after 5. 회고

겪은 일:
- 중단 2026-12-25 23:03, PR 확인 대기: 올리지 않음, 정해진 멈춤
- 사용자의 바로잡음이나 불평: 없음
- `shared/all` 을 고칠 때의 규칙이 없다는 지적: 이 이슈에서 고침(사용자가 정해 `CLAUDE.md` 에 더함)
- 반영하지 않은 지적 `claude-child-env.test.sh`: PR 확인에서 알림(#311)
- 반영하지 않은 지적 #245, #279 의 옛 구조: PR 확인에서 알림. 사용자가 받아들여 두 이슈에 댓글을 남김
- Windows 에서 돌 수 없는 `dev-servers.test.mjs` 를 시간 제한 없이 돌려 600초 멈춤: 실수 문제집 항목 98
- before 6~9 를 30초 사이에 적음: 실수 문제집 항목 99
- before 5, 6 에 커밋 해시를 줄여 적음: 실수 문제집 항목 100
- 템플릿을 직접 읽는 테스트의 수를 두 번 틀리게 적음: 실수 문제집 항목 101
- 일회용 스크립트를 고쳐 다시 돌림(`grep` 에 `-` 로 시작하는 패턴, 화면이 열리기 전 입력, `node_modules` 까지 복사, 띄운 스크립트와 함께 꺼진 시연 서버, 결과를 거르는 `grep` 의 빈 출력): 실수 문제집 항목 102
- 화면의 자리표시에 ` Chat` 까지 넣음: 이 이슈에서 고침(비교하기 전에 바로잡음)
- `check.test.sh` 의 겹침 테스트가 Windows 에서 실패: 이 이슈에서 고침

제안: 없음

올리지 않는 것:
- `dev-servers.test.mjs` 가 Windows 에서 멈춤: 한 번뿐이다. 앞선 기록에서 `dev-servers` 를 찾아보니 Windows 에서 돌린 일이 없고, `CLAUDE.md` 의 "확인용 서버"가 Mac 템플릿만 띄운다고 말한다. 테스트의 첫 줄을 읽고 시간 제한을 두었으면 멈추지 않았다. 내 실수
- 기록을 몰아 적음, 해시를 줄임, 개수를 틀림: 워크플로우의 "기록"과 `CLAUDE.md` 의 "소통"대로 했으면 생기지 않았다. 내 실수
- 일회용 스크립트: 원인이 저마다 다르고 모두 바로 드러나 고쳤다. 내 실수

실수 문제집에서 찾은 낱말: 시간 제한·멈출(8), 몰아(11 부터 96 까지 되풀이), 해시(16, 63, 78), 개수·세지(20, 70, 77, 95), 일회용(21, 24, 29, 30, 39, 47, 53).

### 2026-12-26 09:53 after 6. 최종 기록

PR #360 을 squash 로 `main` 에 머지했다(80487059b542a36152c4651a322b21454162be0e). 여러 템플릿이 똑같이 쓰던 Windows 의 파일이 `templates/shared/` 의 한 벌이 됐고, 만든 앱은 전과 같다. #245, #279 에 새 구조를 알리는 댓글을 남겼다. 에픽 #310 은 Mac 의 하위 이슈가 남아 있을 수 있어 닫지 않는다(이 PC 에서는 Mac 이슈의 상태를 조회하지 않는다).
