# #311 Mac 템플릿의 똑같은 파일을 한 벌로 줄이기

| 항목 | 값 |
|---|---|
| 이슈 | https://github.com/timonPark/database-chat/issues/311 |
| 브랜치 | issue/311-shared-mac-files |
| 이슈 카테고리 | REFACTOR |
| 시작 시간 | 2026-12-25 17:45 |
| 완료 시간 | 2026-12-25 18:16 |
| PR | https://github.com/timonPark/database-chat/pull/352 |

## 중단

| 중단 시간 | 중단 사유 | 재개 시간 |
|---|---|---|
| 2026-12-25 18:05 | after 3. PR 확인 대기 | 2026-12-25 18:15 |

## 이력

### 2026-12-25 17:45 before 5. 이슈 기록 생성 · 진행 표시

1~4 단계: 311번. 사용자가 "네 311이랑 220 조사 병렬로 시작하세요"라고 했다. OPEN, 라벨 `REFACTOR`, 막는 이슈 #307 은 닫힘, 댓글 없음, 부모는 에픽 #310. `origin/main`(f58a4c8633bde6e1dcf86558e3a870cebd56aa33)에서 브랜치와 worktree 를 만들었다. 원래 폴더는 `/Users/2309-n0018/Project/database-chat`(main). 준비 명령이 성공했고 작업 폴더가 깨끗했다. macOS, Node v24.22.1. 이슈의 OS(Mac)와 이 PC 가 같다.
GitHub 프로젝트가 `없음` 이라 진행 표시는 건너뛰었다. #220 의 조사는 다른 worktree 에서 서브에이전트가 함께 한다.

### 2026-12-25 17:47 before 6. 브레인스토밍

- 되짚기: 같은 코드를 저장소에 한 벌만 두고 CLI 가 합친다. 만든 프로젝트는 전과 똑같아야 한다. 화면은 바뀌지 않는다.
- 확인한 사실: `history-db.ts` 15벌, `build-columns.ts` 와 `load-schema-index.ts` 는 SQL 12벌과 MongoDB 3벌, `sql-analyze.ts` 12벌, `pipeline-analyze.ts` 3벌, `mysql-auth.ts` 3벌이 이슈대로 모두 같다(md5). 화면 15개는 `<title>` 과 `<h1>` 의 제품 이름 두 줄만 다르다.
- 닿는 곳: `src/index.ts` 의 복사 단계, `scripts/check.sh templates`, 템플릿 폴더를 복사하는 테스트 넷(`mysql-auth`, `mongo-sensitive-fields`, `mysql-file-write`, `select-into`). `dev-servers.mjs` 는 CLI 로 프로젝트를 만들고, 템플릿에서는 옮기지 않는 `index.md` 등과 `server.ts` 만 읽어 고칠 것이 없다.
- 방법: `src/compose-template.ts` 가 합치는 순서와 겹침 검사를 맡고, 검사와 테스트도 같은 함수를 쓴다. `check.sh` 에 범위 규칙을 따로 적으면 어긋나므로 적지 않는다.
- 이름: 화면의 제품 이름 자리표시는 `{{PRODUCT_NAME}}`. 겹치면 아무것도 쓰기 전에 멈춘다.
- 만들지 않을 것: 이슈의 "범위 밖"과 Windows 템플릿. Windows 템플릿만 읽는 테스트 둘은 #312 가 옮길 때 바꾼다.
- 여쭐 것: 없음. 폴더 구조는 에픽 #310 에 정해져 있다. 용어집, 결정 기록과 어긋나는 것 없음.
- 완료 기준: 이슈의 일곱. 확인 수단: 바꾸기 전과 뒤의 CLI 로 만든 30개 조합을 파일마다 비교하고, 기존 테스트와 실제 확인용 서버를 돌린다. Windows 는 이 Mac 에서 플랫폼 값만 바꿔 합친 결과까지만 비교한다.

### 2026-12-25 17:47 before 7. 이슈 카테고리 확정

`REFACTOR`. 붙어 있는 것과 같다. 만든 프로젝트의 동작은 바뀌지 않는다.

### 2026-12-25 17:48 before 8. 과거 기록 확인

같은 카테고리의 기록은 없다. `0073-line-endings.md`(`.bat` 을 CRLF 로 쓰는 단계를 복사 뒤에 둠), `268-mssql-platform-amd64.md` 와 `278-propagate-definitions-mac.md`(Mac 템플릿 15개에 같은 내용을 퍼뜨린 일)를 참고한다.

### 2026-12-25 17:48 before 9. 플랜 작성

1. 기준을 뜬다: 지금 CLI 로 30개 조합 × (기존 DB, Docker 와 샘플)을 만들고, 검사와 테스트의 결과를 적는다. 확인: 같은 CLI 로 두 번 만든 결과가 같다.
2. `src/compose-template.ts` 와 그 테스트를 쓰고 `src/index.ts` 의 복사를 바꾼다. 확인: 겹치면 아무것도 만들지 않고 파일 이름을 알리며 1 로 끝난다.
3. 이슈의 파일을 `templates/shared/mac/` 으로 옮긴다. 확인: 60개 결과가 기준과 모두 같다.
4. `check.sh templates` 와 템플릿을 복사하는 테스트 넷이 합친 결과를 쓰게 한다. 확인: 공유 파일에 타입 오류를 넣으면 실패하고, 기존 테스트가 기준과 같은 개수로 통과한다.
5. README 둘과 `CLAUDE.md` 의 "구조"를 고친다. `npm pack` 목록과 확인용 서버를 본다.

### 2026-12-25 17:49 REFACTOR 1. 바꾸기 전 결과

`main` f58a4c8633bde6e1dcf86558e3a870cebd56aa33 의 코드(macOS, Node v24.22.1)에서 돌렸다. 실패한 것은 없다.
- `scripts/check.sh`, `scripts/check.sh templates`(달라진 템플릿 없음), `scripts/tests/check.test.sh` 17개: 통과.
- `dev-servers` 10/10, `select-into` 186/186, `mysql-file-write` 78/78, `mongo-sensitive-fields` 21/21, `mysql-auth` 36/36, `gemini-install` 15 통과와 Windows 전용 6 건너뜀.
- 비교용 결과: Mac 과 Windows 의 30개 조합을 기존 DB 와 Docker(샘플 포함)로 하나씩, 60개 프로젝트를 만들었다. 같은 CLI 로 두 번 만들면 `diff -r` 이 같다.

### 2026-12-25 17:52 REFACTOR 1. 리팩토링

- `src/compose-template.ts`: 공유 폴더와 템플릿을 합치고, 같은 경로가 겹치면 쓰기 전에 실패한다. 이슈의 `composeTemplate(platform, provider, database, targetDir)` 그대로다. `src/index.ts` 의 복사를 이것으로 바꿨다.
- 파일 78개가 `templates/shared/mac/` 의 9개로 줄었다: `common`(history-db, 화면), `sql`(sql-analyze, build-columns, load-schema-index), `mongodb`(pipeline-analyze, build-columns, load-schema-index), `mysql`(mysql-auth).
- `scripts/compose-template.mjs`: `check.sh` 와 템플릿을 복사하는 테스트 넷이 CLI 와 같은 함수를 쓰게 한다. `check.sh templates` 는 공유 파일이 바뀌면 그것을 쓰는 템플릿을 모두 검사한다.
- 테스트: `compose-template.test.mjs` 5개와 `check.test.sh` 3개를 더했다. 합치는 코드는 테스트보다 먼저 썼다. 그래서 고치기 전 CLI 의 복제본에서 돌려 겹침 둘과 공유 폴더 고르기 하나가 실패하는 것을 봤다. 제품 이름과 `node_modules` 둘은 원래 동작을 지키는 것이라 고치기 전에도 통과한다. `check.sh` 의 셋은 고치기 전에 실패하는 것을 보고 고쳤다.
- `dev-servers.mjs` 는 고치지 않았다. CLI 로 프로젝트를 만들고, 템플릿에서는 옮기지 않은 파일만 읽는다.

### 2026-12-25 17:52 REFACTOR 2. 테스트·검사 통과

| 명령 | 바꾸기 전 | 바꾼 뒤 |
|---|---|---|
| `scripts/check.sh` | 통과 | 통과 |
| `scripts/check.sh templates` | 통과(달라진 것 없음) | Mac 15개 통과 |
| `check.test.sh` | 17 | 20(더한 3) |
| `dev-servers` | 10/10 | 10/10 |
| `select-into` | 186/186 | 186/186 |
| `mysql-file-write` | 78/78 | 78/78 |
| `mongo-sensitive-fields` | 21/21 | 21/21 |
| `mysql-auth` | 36/36 | 36/36 |
| `gemini-install` | 15 통과, 6 건너뜀 | 같음 |
| `compose-template` | 없음 | 5/5 |

- 건너뛴 6개는 `cmd` 가 필요한 Windows 전용이고 바꾸기 전에도 건너뛰었다.
- 60개 프로젝트가 기준과 `diff -r` 로 같다. Windows 쪽 30개는 이 Mac 에서 플랫폼 값만 바꿔 만든 것이다. 실제 Windows 에서는 돌리지 않았다.
- `npm pack --dry-run` 목록에 `templates/shared/` 9개와 `dist/compose-template.js` 가 있다.
- `scripts/dev-servers.sh start claude-mysql` 이 뜨고, 화면의 `<title>` 과 `<h1>` 이 `Claude MySQL Chat` 이다.
- `templates/windows/` 는 달라지지 않았다.

### 2026-12-25 18:00 after 1. 독립 검토와 반영

검토: Claude Code 서브에이전트(claude-opus-5-6), 약 5분, 커밋 d12de2041f03366c16c7c3143d0e0bd1bac7a042. 지적 7개와 1부에서 짐작한 곳. 이슈의 확인 방법대로 만든 앱에 "테이블 하나를 골라 5건만 보여줘"라고 물어 5건 조회와 세션 저장을 봤다.

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| Claude Code | `src/compose-template.ts`, `scripts/compose-template.mjs` | `.DS_Store` 가 겹친 파일이나 템플릿으로 세어진다 | 적합, 반영 | 고치기 전에 "Finder 가 만든 .DS_Store…", "템플릿 옆의 .DS_Store…" 테스트가 실패하는 것을 봤다. 이제 가져오지 않고 폴더만 센다 |
| Claude Code | `docs/windows-platform-spec.md` 0절 | Mac 폴더만 복사하라는 안내가 틀리게 됐다 | 적합, 반영 | 합친 결과를 받는 명령으로 고쳤다 |
| Claude Code | `src/compose-template.ts` | 화면 이름을 빠뜨리면 `undefined` 가 나온다 | 부적합 | README 의 추가 순서에 적었고, 지금 있는 조합에서는 일어나지 않는다 |
| Claude Code | 이 기록 before 6 | #312 때 바꿀 테스트가 둘이 아니라 `find-cli.test.mjs` 까지 셋이다 | 적합, 여기서 바로잡음 | `scripts/tests/find-cli.test.mjs:11` 이 `templates/windows` 를 읽는다 |
| Claude Code | `scripts/dev-servers.mjs` `checkScaffolded` | #314 가 `server.ts` 를 옮기면 비교할 파일이 없다 | 사실, 범위 밖 | PR 확인에서 알린다 |
| Claude Code | `src/line-endings.ts` | `.bat` 을 공유 폴더에 두면 CRLF 처리가 빠진다 | 부적합 | #312 가 배치 파일을 범위 밖으로 두었다. 지금 닿지 않는다 |
| Claude Code | `src/index.ts` | Windows 템플릿이 없을 때 Mac 으로 대신하는 길에 테스트가 없다 | 적합, 반영 | `platform = 'mac'` 을 빼면 더한 테스트가 실패한다 |
| Claude Code | README | 한 조합만 달라야 할 때 어떻게 하는지 없다 | 적합, 반영 | 공유 폴더에서 빼서 쓰던 템플릿마다 둔다고 적었다 |

반영한 뒤 `scripts/check.sh`, `check.sh templates`(Mac 15개), `check.test.sh` 20, `compose-template` 8, `dev-servers` 10, `select-into` 186, `mysql-file-write` 78, `mongo-sensitive-fields` 21, `mysql-auth` 36 이 통과했다. `gemini-install` 은 15 통과, Windows 전용 6 건너뜀. 60개 비교도 다시 같다.

### 2026-12-25 18:04 after 1. 뒤에 바뀐 것의 확인

Claude Code 서브에이전트(claude-opus-5-6), 약 3분, 커밋 f210514ea61a86f002c226a4044fcfc015e64511. 코드와 문서에는 지적이 없고 기록에 하나 있다.

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| Claude Code | 앞 검증 표의 "셋" | #312 때 바꿀 테스트는 둘이다 | 부적합 | 셋이 맞다: `find-cli.test.mjs`, `windows-mysql-auth.test.mjs`, `windows-mongo-sensitive-fields.test.mjs`(107행이 Windows 템플릿 폴더를 통째로 복사한다). 지적은 마지막 것을 빠뜨렸다 |
| Claude Code | `scripts/tests/claude-child-env.test.sh` | Windows 템플릿 스크립트에서 이미 실패한다 | 사실, 범위 밖 | `main` f58a4c8 의 복제본에서도 같은 Windows 스크립트 넷이 실패한다. 이 이슈는 그 파일들을 바꾸지 않았다. PR 확인에서 알린다 |

### 2026-12-25 18:04 after 2. 커밋 · 푸시 · PR

https://github.com/timonPark/database-chat/pull/352 , 라벨 `risk:medium`(파급 범위, 오래 안정적이던 복사 단계).

### 2026-12-25 18:15 after 3. PR 확인

PR 의 코드로 만든 claude-mysql 앱을 사용자의 Chrome 에 띄워 "배우 5명만 보여줘"와 "영화 등급별로 영화가 몇 편인지 알려줘"를 화면에 입력했다. 둘 다 5건이 조회되고 대화가 저장됐다. 사용자가 "네 머지해주세요"라고 승인했다.

### 2026-12-25 18:16 after 5. 회고

겪은 일:
- PR 확인 대기로 중단: 올리지 않음, 정해진 멈춤
- 사용자: "정상 동작하는지 확인만 하면 되는거 아닌가요?": 실수 문제집 항목 81
- 사용자: "그럼 정상동작하는지 시연 한번 해주세요": 올리지 않음. 화면 변경이 없어 준비하지 않았던 시연이고 이 PR 에 관한 부탁이다. 바로 보였다
- 반영하지 않은 지적 "화면 이름을 빠뜨리면 undefined": 올리지 않음, 부적합
- 반영하지 않은 지적 "`.bat` 을 공유 폴더에 두면": 올리지 않음, 부적합
- 반영하지 않은 지적 "#312 때 바꿀 테스트는 둘": 올리지 않음, 부적합
- #314 때 확인용 서버 스크립트도 고쳐야 함: PR 확인에서 알림
- `claude-child-env.test.sh` 가 `main` 에서 이미 실패함: PR 확인에서 알림
- `.DS_Store` 가 겹친 파일로 세어짐: 이 이슈에서 고침
- 파일 개수를 63개로 적음: 이 이슈에서 고침 · 실수 문제집 항목 77
- 기록을 몰아 적고 해시를 줄여 적음: 실수 문제집 항목 78
- 구현을 테스트보다 먼저 씀: 실수 문제집 항목 79
- zsh 변수로 돌린 테스트가 돌지 않아 다시 돌림: 실수 문제집 항목 80
- 시연 창을 닫는 osascript 가 창을 찾지 못해 다시 돌림: 올리지 않음, 한 번뿐이고 바로 닫았다(문제집에서 "osascript" 를 찾았고 없음)

제안: 없음

올리지 않는 것:
- 항목 77, 78, 79, 81: 내 실수. 문서대로 했으면 생기지 않았다
- 항목 80: 일회용 명령의 실수이고 되풀이된 기록이 없다("zsh" 로 찾았고 없음)

### 2026-12-25 18:16 after 6. 최종 기록

PR #352 를 43e1d987b9a0a7e807b6e337f85aea8389cb1d42 로 머지했다. Mac 템플릿의 똑같은 파일 78개가 `templates/shared/mac/` 의 9개가 됐고, CLI 로 만든 프로젝트는 전과 같다. 확인하지 못함: 실제 Windows 에서의 실행.
