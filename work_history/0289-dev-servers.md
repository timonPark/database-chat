# #289 확인용 서버 스크립트 추가

| 항목 | 값 |
|---|---|
| 이슈 | https://github.com/timonPark/database-chat/issues/289 |
| 브랜치 | issue/289-dev-servers |
| 이슈 카테고리 | CHORE |
| 시작 시간 | 2026-12-23 15:22 |
| 완료 시간 | 2026-12-23 17:18 |
| PR | https://github.com/timonPark/database-chat/pull/294 |

## 중단

| 중단 시간 | 중단 사유 | 재개 시간 |
|---|---|---|
| 2026-12-23 16:22 | PR 확인 대기 | 2026-12-23 17:15 |
| 2026-12-23 17:15 | 충돌 해결 뒤 PR 확인 대기 (머지 여부) | 2026-12-23 17:17 |

## 이력

### 2026-12-23 15:22 before 5. 이슈 기록 생성 · 진행 표시

- before 1: 289번.
- before 2: 본문, 라벨 CHORE, 댓글 0개를 읽음. 막는 이슈 #287 은 CLOSED, 마일스톤 없음. 부모 에픽 #286.
- before 3: `git worktree add -b issue/289-dev-servers ../database-chat-289-dev-servers origin/main` (HEAD 9b395dd). 원래 폴더는 `/Users/2309-n0018/Project/database-chat`.
- before 4: worktree 준비 명령 성공(`npm ci` 0, 예전 기록 복사 0). `git status --short` 출력 없음.
- before 5: 이 기록을 만듦. 설정의 GitHub 프로젝트가 `없음` 이라 진행 표시는 건너뜀.

### 2026-12-23 15:29 before 6. 브레인스토밍

- 되짚기: Mac 템플릿을 고친 이슈의 화면을, 실제 CLI 결과물로 띄워 보는 명령 하나가 필요하다. 지금은 손으로 만들고 설치하고 `.env` 를 옮긴다. 템플릿과 CLI 는 건드리지 않는다. 화면 변화 없음.
- 확인한 사실: CLI 는 TTY 가 아니어도 파이프 입력으로 조작된다(claude-mysql 로 끝까지 진행, `server.ts` 생성). 마지막 "자동으로 실행할까요?" 에 Ctrl-C 를 보내면 자동 실행 없이 취소되고, 입력을 닫아야 CLI 가 끝난다. 템플릿 서버는 EADDRINUSE 일 때만 `lsof -ti :<포트>` 의 프로세스를 SIGKILL 한다. dotenv 는 이미 있는 환경변수를 덮지 않아 `PORT` 는 환경변수로 넘기면 된다. 서버는 DB 에 연결된 뒤에만 listen 한다.
- 용어: 이슈의 "앱"은 용어집의 Scaffolded Project.
- 여쭐 것: 없음. 지원 범위, 화면, 인증, LLM 에 보내는 정보가 바뀌지 않는다.
- 만들 것: `scripts/dev-servers.sh start <llm>-<db>` / `scripts/dev-servers.sh stop` (본체는 Node), 테스트, `.gitignore` 의 `/.dev-servers/`, 설정 표의 "확인용 서버" 행.
- 만들지 않을 것: Windows 실행, DB 띄우기, CLI 옵션, 한 worktree 에서 서버 여러 개(다시 `start` 하면 앞의 것을 바꾼다), 테스트 폴더의 `definitions.md`·`.credentials` 복사.
- 구현 방법: Node 로 CLI 의 질문을 보고 키를 보낸다. expect 는 #270, #278 에서 pty 폭과 키 입력 문제가 되풀이돼 버렸다. 포트는 20000~29999 에서 무작위로 골라 비었는지 확인한다: 두 worktree 가 동시에 같은 포트를 골라 서로 죽이는 일을 줄이고, OS 가 임시로 나눠 주는 범위도 피한다. `stop` 은 저장한 pid 의 명령줄에 이 worktree 의 `server.ts` 절대경로가 있을 때만 끈다(pid 재사용 대비). 서버 오류를 보여 줄 때 `.env` 의 `DB_*` 값은 이름으로 바꾼다.
- 완료 기준과 확인 수단: 이슈의 다섯 항목. 화면과 문구 변경은 claude-mysql 을 띄워 HTTP 와 브라우저로, 3111 은 시험용 서버를 띄워 두고 전후 응답으로, 준비 안 된 조합은 테스트와 실제 조합(codex-mysql)으로, git 상태와 비밀번호는 전후 비교와 출력 검색으로 본다. claude-mysql DB 컨테이너는 지금 떠 있다.
- 카테고리: CHORE. 개발용 도구이고 제품 동작이 바뀌지 않는다.

### 2026-12-23 15:29 before 7. 이슈 카테고리 확정

CHORE. 이슈의 라벨과 같다.

### 2026-12-23 15:29 before 8. 과거 기록 확인

겹치는 기록: `270-pnpm-allow-builds.md`, `278-propagate-definitions-mac.md` (CLI 를 expect 로 조작하다 pty 폭 문제), `0287-issue-harness.md` (같은 CHORE, 설정 표). 같은 스크립트를 만든 기록은 없음 (찾은 낱말: dev-server, 스캐폴드, CHORE).

### 2026-12-23 15:29 before 9. 플랜 작성

1. 실패하는 테스트 `scripts/tests/dev-servers.test.mjs` → 실패 확인
2. `scripts/dev-servers.sh`, `scripts/dev-servers.mjs` → 테스트 통과
3. `.gitignore`, `CLAUDE.md` 설정 표 → `git check-ignore`, 줄 수 200 이하
4. 실제 claude-mysql 로 완료 기준 다섯 항목 확인
5. after: `npm run build`, 독립 검토, PR

### 2026-12-23 15:32 CHORE 1. 환경설정

- TDD: 테스트 파일을 먼저 쓰고 실패를 봄 (`ERR_MODULE_NOT_FOUND ... scripts/dev-servers.mjs`, fail 1). 구현 뒤 8개 통과.
- 첫 실제 시험에서 claude-mysql 이 뜨지 않음: `caching_sha2_password ... allowPublicKeyRetrieval`. 템플릿의 `"mysql2": "^3.0.0"` 이 새로 설치하면 3.27.0 을 받고, 이 버전은 TLS 없는 접속에서 공개키 받기를 기본으로 막는다. 원래 테스트 폴더의 3.24.5 는 같은 DB 에 접속된다. 그 접속 뒤(MySQL 이 인증을 캐시한 뒤)에는 3.27.0 도 접속됐다. 템플릿을 고치는 것은 이 이슈의 범위 밖이라 PR 확인에서 알린다.
- 완료 기준 확인 (claude-mysql, 2026-12-23):
  - `start` 0, 나온 주소의 title `Claude MySQL Chat`, 헤드리스 Chrome 화면 캡처로 채팅 화면 확인. `/chat` 질문 1개가 3건을 돌려줌.
  - 템플릿 `public/index.html` 의 title 을 바꾸고 다시 `start` → 바뀐 문구가 보임, 앞 서버는 꺼짐. 바꾼 것은 되돌림.
  - 3111 의 시험용 서버가 `start` 두 번과 `stop` 뒤에도 응답함.
  - `start codex-mysql`(테스트 폴더 없음) → 없는 것과 준비 방법을 알리고 1.
  - 이 worktree 와 원래 폴더의 `git status --short`, 원래 `claude-mysql/` 파일 해시(node_modules 제외)가 전후 같음. 출력에 DB 비밀번호 없음(claude-mysql 의 성공 출력, DB 연결 실패 출력 모두).
- 다른 조합: claude-postgresql, codex-mssql 도 `start` 0. 나머지 조합은 띄워 보지 않음. 스크립트는 Mac 에서만 돌려 봄.

### 2026-12-23 15:32 CHORE 2. 완료 확인

사용자가 직접 한 일이 없어 멈추지 않는다.

### 2026-12-23 15:32 after 1. 테스트·검사와 검토

- `npm run build` 0. `node --test scripts/tests/dev-servers.test.mjs` 8 통과, 0 실패, 0 건너뜀.
- 내놓는 것: `scripts/dev-servers.sh start <llm>-<db>`, `scripts/dev-servers.sh stop` 둘 다 있음. 지우거나 이름을 바꾼 파일 없음. 결정 기록 없음.
- 독립 검토는 이 커밋을 읽는다. 단계가 끝나지 않음.

### 2026-12-23 16:19 after 1. 테스트·검사와 검토

검토: Claude Code 서브에이전트 (Claude Opus 5.6), 약 3분, 커밋 52fbf44d33a89bf015f9b82e22fbc0c8e638a4e6. 지적 9개, 높음 없음.

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| Claude Code | CLAUDE.md:34 | Mac 템플릿만 띄운다는 말이 설정 표에 없음 (1부의 짐작한 곳과 같음) | 적합, 반영 | 행에 "Mac 템플릿만 띄운다" 를 더함 |
| Claude Code | dev-servers.mjs:134 | 만든 프로젝트의 `.env` 에 `PORT=3111` 이 남아 run-cases.mjs 가 다른 서버로 감 | 적합, 반영 | `withPort` 로 고른 포트를 씀. 그 줄을 빼면 테스트 ".env 의 PORT 만 고른 포트로 바꾼다" 실패 |
| Claude Code | dev-servers.mjs:13, CLAUDE.md:34 | 끄지 않고 worktree 를 지우면 끌 수 없는 서버가 남음 | 적합, 반영 | 행에 "worktree 를 지우기 전에 stop 한다" 를 더함 |
| Claude Code | dev-servers.mjs:180 | 이스케이프된 비밀번호를 가리지 않음 | 적합, 반영 | JSON 이스케이프 모양도 찾음. 그 부분을 빼면 테스트 "이스케이프된 비밀번호도 가린다" 실패 |
| Claude Code | dev-servers.mjs:137 | `.env` 가 심볼릭 링크면 원본 권한이 바뀜 | 적합, 반영 | `dereference: true` 로 복사. 테스트는 더하지 않음 |
| Claude Code | dev-servers.mjs:200 | stop 이 서버의 자식(LLM CLI)을 끄지 않음 | 적합, 반영 | 프로세스 그룹에 신호를 보냄. pid 하나로 되돌리면 테스트 "stop 은 저장된 서버와 그 자식 프로세스를 끈다" 실패 |
| Claude Code | dev-servers.test.mjs | start 성공 경로 등의 자동 테스트가 없음 | 일부 반영 | 위 세 테스트를 더함. start 성공 경로는 DB 와 실제 CLI 설치가 필요해 손으로 확인. 테스트를 검사 명령에 넣는 것은 #288 의 일 |
| Claude Code | dev-servers.mjs | 용어집의 피할 말: appDir, 스키마 파일 | 적합, 반영 | `projectDir`, `schemaIndexFiles`, Schema Index 로 바꿈 |
| Claude Code | CLAUDE.md:34 | #288 브랜치가 윗줄을 고쳐 머지 충돌이 남 | 사실, 범위 밖 | 나중에 머지하는 쪽이 두 줄을 모두 살림. PR 확인에서 알림 |

반영 뒤: `npm run build` 0, 테스트 10 통과, 0 실패, 0 건너뜀. claude-mysql 로 화면(HTTP title), 바뀐 문구, 3111 의 다른 서버, git 상태와 원래 폴더 해시, 비밀번호 없음을 다시 확인해 모두 맞음. 만든 프로젝트의 `.env` PORT 가 실제 포트와 같음. `/chat` 과 다른 조합은 반영 뒤 다시 돌리지 않음.

돌리다 멈춘 명령: 셸 오타(`$=true 2>/dev/null` 을 zsh 가 입력을 기다리는 명령으로 실행)로 확인 명령이 멈춰, 끄고 파일로 써서 다시 돌림. 그 전 CLI 조작 시험도 stdin 을 닫지 않아 5분 멈췄음.

뒤에 바뀐 것의 확인을 맡긴다. 단계가 끝나지 않음.

### 2026-12-23 16:21 after 1. 테스트·검사와 검토

뒤에 바뀐 것의 확인 1: Claude Code 서브에이전트 (Claude Opus 5.6), 약 1분, 커밋 891488f6045c5121501012c506463475bafd6ad3. 지적 3개, 모두 낮음.

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| Claude Code | dev-servers.mjs:192 | 역슬래시와 큰따옴표가 함께 든 비밀번호가 `util.inspect` 모양이면 가려지지 않음 | 적합, 반영 | 그 모양도 찾음. 빼면 테스트 "이스케이프된 비밀번호도 가린다" 실패 |
| Claude Code | dev-servers.mjs:149 | 원래 `.env` 가 읽기 전용이면 쓰기가 EACCES 로 실패 | 적합, 반영 | chmod 를 쓰기 앞으로 옮김. 테스트는 더하지 않음 |
| Claude Code | 이 기록의 앞 검토 표 | "위 세 테스트를 더함"이 정확하지 않음 | 적합, 바로잡음 | 새로 더한 테스트는 2개(이스케이프, PORT)이고 stop 테스트는 있던 것을 넓힘. 8개에서 10개가 됨 |

반영 뒤: `npm run build` 0, 테스트 10 통과, 0 실패, 0 건너뜀. claude-mysql `start` 0, 화면 title 확인, `stop` 확인. 두 번째 확인을 맡긴다. 단계가 끝나지 않음.

### 2026-12-23 16:22 after 1. 테스트·검사와 검토

뒤에 바뀐 것의 확인 2: Claude Code 서브에이전트 (Claude Opus 5.6), 커밋 d2a77e3a792a8b3de7964ea49178a0e4d7b9b85c. 걸린 시간은 재지 않음. 지적 없음.

### 2026-12-23 16:22 after 2. 커밋 · 푸시 · PR

PR https://github.com/timonPark/database-chat/pull/294 를 만듦. 라벨 `risk:low`.

### 2026-12-23 17:14 after 3. PR 확인

사용자: 하나식 물어보세요
머지 여부와 MySQL 이슈 등록을 한 메시지에서 함께 여쭌 것에 대한 지적. 단계가 끝나지 않음.

### 2026-12-23 17:15 after 4. 추가 작업 또는 머지

머지 충돌: #288 이 먼저 머지돼 `CLAUDE.md` 설정 표의 "실행과 검사"(#288)와 "확인용 서버"(#289) 행이 충돌. origin/main 을 merge 하고 두 행을 모두 살림 (3a0d827a406c4e81f5f695346e2d7ce0dca53291).
다시 검사: `scripts/check.sh` 0, `scripts/check.sh templates` 0 (달라진 템플릿이 없어 타입 검사는 돌지 않음), 테스트 10 통과, 0 실패, 0 건너뜀, claude-mysql `start` 와 화면 title, `stop` 확인.
해결한 부분의 확인: Claude Code 서브에이전트 (Claude Opus 5.6), 지적 없음. PR 확인을 다시 받는다.

### 2026-12-23 17:17 after 3. PR 확인

사용자가 머지를 승인함: "네 머지하세요".

### 2026-12-23 17:18 after 4. 추가 작업 또는 머지

PR #294 를 squash 머지함. 상태 `MERGED`, 커밋 2c2cfac4e5b8489157cdf313410c9a787d4038cb.

### 2026-12-23 17:18 after 5. 회고

겪은 일:
- 중단: PR 확인 대기 두 번: 올리지 않음, 정해진 멈춤
- 사용자: "하나식 물어보세요": 실수 문제집 항목 7
- 반영하지 않은 지적: `start` 성공 경로의 자동 테스트: 올리지 않음, DB 와 실제 설치가 필요해 손으로 확인
- 반영하지 않은 지적: #288 과의 머지 충돌: 이 이슈에서 고침 (after 4)
- 다시 돌린 명령: 입력을 닫지 않은 CLI 시험, 셸 오타로 멈춘 확인 명령: 실수 문제집 항목 8
- 다시 돌린 명령: 상대경로 `require` 와 `node -e` 에서 부른 import 가 실패한 확인용 코드: 올리지 않음, 일회용 확인 코드의 작은 실수
- 빈틈: 새로 설치한 mysql2 3.27.0 이 로컬 MySQL 인증에 실패함: PR 확인에서 알림
- 검토가 찾은 버그(남은 PORT, 자식 프로세스, 비밀번호 이스케이프, `.env` 권한 등): 이 이슈에서 고침

제안: 없음

올리지 않는 것:
- 질문 둘을 한 번에 여쭌 일: 환경 탓이 아님. 하나씩 여쭈라는 메모리가 이미 있었는데 따르지 않은 내 실수. 문제집에서 찾은 항목: 5
- 명령이 멈춘 일: 환경 탓이 아님. 내 실수. 문제집에서 찾은 낱말: 멈, 시간 제한, 입력 (같은 실수 없음)

### 2026-12-23 17:18 after 6. 최종 기록

결과: `scripts/dev-servers.sh start <llm>-<db>` / `stop` 이 main 에 들어감. 설정 표의 "확인용 서버"를 채움.
