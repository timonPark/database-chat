# #288 검사 명령 scripts/check.sh 추가

| 항목 | 값 |
|---|---|
| 이슈 | https://github.com/timonPark/database-chat/issues/288 |
| 브랜치 | issue/288-check-script |
| 이슈 카테고리 | CHORE |
| 시작 시간 | 2026-12-23 15:23 |
| 완료 시간 | 2026-12-23 17:06 |
| PR | https://github.com/timonPark/database-chat/pull/293 |

## 중단

| 중단 시간 | 중단 사유 | 재개 시간 |
|---|---|---|
| 2026-12-23 16:19 | PR 확인을 기다림 | 2026-12-23 17:05 |

## 이력

### 2026-12-23 15:23 before 1. 이슈 식별자 받기

#288.

### 2026-12-23 15:23 before 2. 이슈 읽기

본문, 라벨(CHORE), 댓글(없음)을 읽었다. 에픽 #286. 막는 이슈 #287 은 닫혔다. 마일스톤 없음. 내놓는 것을 쓰는 #265 도 읽었다.

### 2026-12-23 15:23 before 3. 브랜치 생성

origin/main 9b395dd 에서 `issue/288-check-script` 를 worktree `../database-chat-288-check-script` 에 만들었다.

### 2026-12-23 15:23 before 4. worktree 로 들어가기

준비 명령(`npm ci`, 예전 기록 복사) 성공. `git status --short` 출력 없음.

### 2026-12-23 15:23 before 5. 이슈 기록 생성 · 진행 표시

기록을 만들었다. GitHub 프로젝트 설정이 `없음` 이라 진행 표시는 건너뛴다.

### 2026-12-23 15:23 before 6. 브레인스토밍

- 만들 것(내놓는 것): `scripts/check.sh` (인자 없음 또는 `templates`, 성공하면 종료 코드 0). 설정 표의 "실행과 검사" 행, `CLAUDE.md` 코드 규칙 한 줄. 스크립트의 테스트 `scripts/tests/check.test.sh`.
- 만들지 않을 것: CI(#265), 자연어 질의 테스트, 템플릿에 타입 선언 더하기, 템플릿 수정.
- 완료 기준: 이슈의 5개 그대로. 수치 목표 없음.
- 확인 수단: 테스트가 임시 복제본에서 일부러 깨뜨려 본다. 진짜 저장소의 파일은 건드리지 않는다. 모자란 것 없음.
- 미리 본 사실
  - `dist/index.js` 가 이미 있으면 `tsc` 가 덮어써도 실행 권한이 남는다. 지우고 빌드해야 권한 누락을 잡는다.
  - 표준 입력이 `/dev/null` 이면 CLI 가 시작 화면 뒤에 TTY 오류로 1 로 끝나고, 빈 파이프면 첫 질문까지 보이고 0 으로 끝난다. 빈 파이프를 쓴다.
  - 시작 화면은 표준 출력에서만 찾는다. 오류 문구의 경로에 `create-database-chat` 이 들어갈 수 있다.
  - 템플릿 30개를 임시 폴더에 설치해 각자의 tsconfig 로 검사했다. 28개는 TS7016 말고 오류가 없다. `windows/codex-mssql`, `windows/gemini-mssql` 은 이미 TS2339 가 1건씩 있다(`server.ts` 의 `columns`).
  - Windows 템플릿의 `scripts/extract-schema.ts` 같은 파일은 tsconfig 의 `include` 에 없다. 넣어 보면 `windows` 의 claude-mssql, claude-oracle, codex-mssql, gemini-mssql 에서 기존 오류가 더 나온다.
- 구현 선택: 달라진 템플릿을 임시 폴더에 복사해 설치 스크립트 없이 `npm install` 하고 템플릿 자신의 tsconfig 와 tsc 로 검사한다. 저장소에 파일이 남지 않는다. 한 번에 4개씩 돌린다. tsconfig 밖의 파일까지 넓히면 기존 오류 때문에 통과할 수 없는 템플릿이 생겨, 넓히는 대신 달라졌는데 검사하지 못한 `.ts` 파일을 이름으로 알린다. 비교는 `origin/main` 과 갈라진 지점부터 한다: 그새 `main` 에 들어온 다른 이슈의 변경을 내 변경으로 세지 않는다.
- 카테고리: CHORE. 검사 도구를 갖추는 일이다.
- 여쭐 것 없음. 용어집, 결정 기록과 어긋나는 것 없음.

### 2026-12-23 15:23 before 7. 이슈 카테고리 확정

CHORE. 이슈의 라벨과 같다.

### 2026-12-23 15:23 before 8. 과거 기록 확인

같은 일을 한 기록은 없음. 같은 에픽의 0287-issue-harness.md(CHORE)에서 macOS 에 `timeout` 이 없다는 사실을 가져온다.

### 2026-12-23 15:23 before 9. 플랜 작성

1. `scripts/tests/check.test.sh` → 확인: 구현 전에 실패한다
2. `scripts/check.sh` → 확인: 테스트 통과
3. `CLAUDE.md` 두 곳 → 확인: 합계 200줄 이하
4. 이 저장소에서 두 명령 실행 → 확인: 통과하고 `git status --short` 가 같다

### 2026-12-23 15:25 CHORE 1. 환경설정

- 테스트를 먼저 썼다. 아무것도 하지 않고 0 으로 끝나는 `check.sh` 에서 10개 모두 실패했다.
- `scripts/check.sh` 를 쓰고 테스트 10개 통과(11초). 첫 실행에서는 3개가 실패했다: 스크립트의 임시 목록 파일 이름이 복사할 폴더(`templates`)와 겹쳤고, 테스트의 sed 가 `package.json` 을 바꾸지 못했다. 둘 다 고쳤다.
- `rm -f dist/index.js` 를 빼면 실행 권한 테스트만 실패한다(결과: pass). 앞선 빌드의 권한이 남는 경우를 테스트가 지킨다.
- Windows 템플릿 15개의 `server.ts` 를 모두 바꾼 복제본에서 24초. 13개 통과, `codex-mssql`, `gemini-mssql` 은 이미 있던 TS2339 로 실패.
- `CLAUDE.md` 의 "실행과 검사" 행과 코드 규칙 한 줄. `CLAUDE-snippet.md` 와 합쳐 149줄.

### 2026-12-23 15:25 CHORE 2. 완료 확인

사용자가 직접 할 일이 없어 멈추지 않는다.

### 2026-12-23 15:25 after 1. 테스트·검사와 검토

- `scripts/check.sh` 통과(종료 코드 0), `scripts/check.sh templates` 는 "달라진 템플릿이 없습니다"로 통과(0). 앞뒤 `git status --short` 가 같다.
- `scripts/tests/check.test.sh` 10개 통과. 하네스 테스트: issue-graph 50, project-status 127, work_history 35 통과, 실패 0. 건너뛴 테스트 없음.
- 지우거나 이름을 바꾼 것 없음. 내놓는 것 `scripts/check.sh` 의 두 쓰임이 모두 있다. 더한 결정 기록 없음.
- 단계가 끝나지 않음.

### 2026-12-23 15:31 after 1. 테스트·검사와 검토

검토: 새 서브에이전트(Claude Opus 5.6), 검토한 커밋 4b96350, 218초. 지적 5개와 1부에서 짐작한 곳.

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| Claude Code | scripts/check.sh:43 | tsconfig 밖의 `.ts` 에 타입 오류를 넣어도 통과한다 | 적합 | 달라진 `.ts` 를 tsconfig 의 `files` 로 더해 함께 검사한다. 알리기만 하던 함수는 지웠다. `-p tsconfig.check.json` 을 빼면 `test_error_outside_tsconfig_fails` 가 "결과: pass" 로 실패 |
| Claude Code | scripts/check.sh:47 | `.html`, `.sh` 만 바뀌어도 "통과"라고 한다 | 적합 | 문구를 "타입 검사 통과"로 바꿨다. 타입이 없는 파일의 검사는 이슈 범위 밖 |
| Claude Code | CLAUDE.md:33 | `windows/codex-mssql`, `windows/gemini-mssql` 은 기존 TS2339 로 통과할 수 없다 | 사실, 범위 밖 | 템플릿 수정은 에픽이 막는다. PR 확인에서 알린다 |
| Claude Code | scripts/tests/check.test.sh | 설치 실패, tsc 가 오류 줄 없이 실패하는 갈래의 테스트가 없다 | 적합 | 둘을 더했다. 설치 실패 처리를 `true` 로 바꾸면 `test_install_failure_fails`, 종료 코드 판단을 `false` 로 바꾸면 `test_missing_tsc_fails` 가 실패 |
| Claude Code | scripts/check.sh:33 | 지운 템플릿에 `node_modules` 가 남으면 실패한다 | 적합 | `package.json` 이 있는지로 본다. 폴더로 보게 되돌리면 `test_deleted_template_is_skipped` 가 "결과: fail" 로 실패 |
| Claude Code | 1부 상황 2 | 예전에 스캐폴드한 앱에서 run-cases 를 돌려도 되는지 짐작해야 한다 | 적합 | 규칙에 "고친 템플릿으로 새로"를 더했다 |
| Claude Code | 1부 상황 1, 2 | CLI 만 바꾼 경우, 돌리지 못하는 경우, REVIEW 등급 | 부적합 | 첫째는 이슈가 정한 문구가 템플릿의 동작만 말한다. 나머지는 after 1단계의 "확인하지 못함"과 docs/test-cases/README.md 의 판정 기준이 답한다 |

반영 뒤: `scripts/tests/check.test.sh` 13개 통과. 두 명령 통과(템플릿은 달라진 것이 없어 검사한 것 없음). `CLAUDE.md` 합계 149줄. 브레인스토밍의 "넓히는 대신 이름으로 알린다"는 이 반영으로 바뀌었다. 기존 오류가 있는 tsconfig 밖 파일(`windows` 의 claude-mssql, claude-oracle, codex-mssql, gemini-mssql)도 고치면 검사가 실패할 수 있다.

### 2026-12-23 15:35 after 1. 테스트·검사와 검토

뒤에 바뀐 것의 확인 1: 새 서브에이전트(Claude Opus 5.6), 4b96350 뒤의 차이, 175초. 지적 2개.

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| Claude Code | scripts/check.sh:38 | `package.json` 만 지워진 템플릿을 검사 없이 통과시킨다. 앞의 반영이 만든 문제다 | 적합 | `node_modules` 말고 남은 것이 있는지로 본다. 더한 `test_template_without_package_json_fails` 는 고치기 전 스크립트에서 "결과: pass" 로 실패했고 고친 뒤 통과 |
| Claude Code | scripts/tests/check.test.sh:88, 91 | 실패를 본 기록이 없는 기대 둘 | 적합 | 확인한 쪽이 깨뜨려 보았다: 파일 경로를 틀리게 하면 `test_changed_file_outside_tsconfig_passes`, 새 파일 찾기를 지우면 `new-file.ts` 기대가 실패 |

반영 뒤: `scripts/tests/check.test.sh` 14개 통과. 두 명령 통과(달라진 템플릿 없음).

### 2026-12-23 15:36 after 1. 테스트·검사와 검토

뒤에 바뀐 것의 확인 2: 새 서브에이전트(Claude Opus 5.6), bfa77f7 뒤의 차이. 걸린 시간은 적어 두지 못했다. 지적 1개.

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| Claude Code | scripts/check.sh:39 | 템플릿을 통째로 지웠는데 `.env`, `.DS_Store`, `pnpm-lock.yaml` 처럼 무시되는 파일이 남으면 실패한다 | 적합, 반영하지 않음 | 코드에서 `node_modules` 만 빼는 것을 확인했다. 잘못 통과시키는 쪽이 아니고 남은 폴더를 지우면 풀린다. 두 번째 확인이 찾은 것이라 PR 확인에서 알린다 |

### 2026-12-23 16:19 after 2. 커밋 · 푸시 · PR

PR https://github.com/timonPark/database-chat/pull/293 (`risk:low`). 푸시 전 `gh api user` 는 timonPark.

PR 에 넣을 실패 출력을 복제본에서 다시 얻었다: 타입 오류, 실행 권한 누락, 템플릿 타입 오류 모두 종료 코드 1.
임시 파일을 지우던 무렵 컴퓨터 부하가 193까지 올라 `gh pr list` 가 8분 넘게 멈췄다. 상위 프로세스는 Nod 업데이터와 Spotlight 였다. 부하가 내려간 뒤 다시 돌려 PR 을 만들었다.

### 2026-12-23 16:19 after 3. PR 확인

PR 주소, 남긴 지적 1개, 범위 밖의 사실 1개를 알리고 멈췄다. 단계가 끝나지 않음.

### 2026-12-23 17:00 after 3. PR 확인

사용자: 자꾸 뭘 정해달래
머지 말고 물었던 둘은 추천대로 내가 정한다: 지운 템플릿의 잘못된 실패는 고치지 않고, Windows 템플릿의 기존 타입 오류는 이 이슈에서 다루지 않고 PR 본문에 적힌 대로 둔다. 머지 승인은 아직 없다. 단계가 끝나지 않음.

### 2026-12-23 17:02 after 3. PR 확인

사용자: 아니 그럼 왜 물어본거야?
답이 정해져 있던 둘을 알리기만 하지 않고 질문으로 만든 것이 잘못이다. 단계가 끝나지 않음.

### 2026-12-23 17:05 after 4. 추가 작업 또는 머지

사용자가 PR #293 의 머지를 승인했다 ("네"). 더한 결정 기록 없음.

### 2026-12-23 17:06 after 5. 회고

바로잡음: 뒤에 바뀐 것의 확인 2 는 98초 걸렸다.

겪은 일:
- 중단 1건(PR 확인): 올리지 않음, 정해진 멈춤
- 사용자: "자꾸 뭘 정해달래", "아니 그럼 왜 물어본거야?": 제안 1 · 실수 문제집 항목 5 (찾아본 낱말: 질문, 여쭙. 비슷한 항목 1, 3, 4)
- 반영하지 않은 지적, 1부에서 짐작한 곳 셋: 올리지 않음, 부적합
- 반영하지 않은 지적, 기존 TS2339: PR 확인에서 알림
- 반영하지 않은 지적, 지운 템플릿에 무시되는 파일이 남은 경우: PR 확인에서 알림
- 첫 테스트 실행에서 3개 실패(임시 파일 이름 겹침, sed): 이 이슈에서 고침
- tsconfig 밖의 `.ts` 를 통과시킴: 이 이슈에서 고침 · 실수 문제집 항목 6 (찾아본 낱말: 완료 기준. 없음)
- `package.json` 이 지워진 템플릿을 통과시킴: 이 이슈에서 고침
- 따옴표 없는 파일 패턴으로 zsh 가 멈춤: 올리지 않음, 워크플로우의 "셸" 규칙이 이미 막는다
- 부하로 `gh pr list` 가 멈추고, PR 만들기가 권한 확인의 일시 오류로 한 번 실패해 다시 돌림: 올리지 않음, 한 번뿐이다

제안:
1. 안내 문서: PR 확인에서 답을 이미 아는 것은 질문으로 쓰지 않는다
   - 겪은 일: after 3. 머지 말고 둘을 더 물어 사용자가 두 번 불평했다
   - 고칠 곳: `CLAUDE.md` "소통"에 한 줄. "PR 확인에서 답을 이미 아는 것은 질문으로 쓰지 않는다. 남은 지적과 범위 밖의 사실은 내 판단을 한 줄로 알리고 머지 승인만 여쭌다. 머지 전에 고쳐야 한다고 보거나 이슈로 만들자고 할 때만 그것을 하나 여쭌다. (after 3단계보다 이 줄이 먼저다)"
   - 이미 막는가: 아니다. after 3단계는 고칠지, 이슈로 만들지를 추천과 함께 적으라고 해서 질문이 된다
   - 환경 탓인가: 그렇다. 문서대로 해도 생긴다
   - 되풀이되는가: 그렇다. 사용자가 바로잡았고, 실수 문제집 1번도 PR 알림에서 여러 질문을 늘어놓은 일이다
   - 적절: 처음 문구는 반박됐다. 추천대로 하겠다고 통보하면 실수 문제집 3번처럼 묻지 않고 이슈를 등록하게 되기 때문이다. 그 경우를 여쭙도록 좁힌 위의 문구는 버틴다고 답했다

올리지 않는 것:
- 위 목록에 적은 이유로 충분하다

### 2026-12-23 17:06 after 6. 최종 기록

PR #293 을 머지했다 (8789a49deac67a3f2ffcb3ce67d5cca435a6d8df). 머지된 `main` 에서 `scripts/check.sh` 통과.
완료 기준 5개를 모두 확인했다. 확인하지 못함: Linux, Windows 에서의 실행.
