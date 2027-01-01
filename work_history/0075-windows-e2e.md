# #75 [Windows] E2E 검증 — 15개 provider × DB 조합 스캐폴딩 → schema → start

| 항목 | 값 |
|---|---|
| 이슈 | https://github.com/timonPark/database-chat/issues/75 |
| 브랜치 | issue/75-windows-e2e |
| 이슈 카테고리 | RESEARCH |
| 시작 시간 | 2027-01-01 15:33 |
| 완료 시간 | 2027-01-01 16:45 |
| PR | https://github.com/timonPark/database-chat/pull/405 |

## 중단

| 중단 시간 | 중단 사유 | 재개 시간 |
|---|---|---|
| 2027-01-01 16:26 | 완료 확인 대기: 조사를 마쳤다고 볼지 | 2027-01-01 16:32 |
| 2027-01-01 16:39 | PR 확인 대기 | 2027-01-01 16:44 |

## 이력

### 2027-01-01 15:33 before 1. 이슈 식별자 받기

사용자: "#75 이슈 시작해 주세요". 이슈 #75 하나. 바로 앞에서 Windows 11 만 확인하고 Windows 10 은 확인하지 못했다고 적는 것을 추천했고, 사용자가 그 질문 뒤에 시작하라고 했다.

### 2027-01-01 15:33 before 2. 이슈 읽기

본문과 댓글 1개를 읽었다. 막는 이슈 없음, 마일스톤 없음, 라벨 `verification`, `platform:windows`(공통코드 라벨은 없음).

### 2027-01-01 15:33 before 3. 브랜치 생성

`origin/main`(159d8d4f21b76b01eeb32d253c1d8ce2e5c5959e)에서 `issue/75-windows-e2e` 와 worktree `../database-chat-75-windows-e2e` 를 만들었다.

### 2027-01-01 15:33 before 4. worktree 로 들어가기

`npm ci` 와 예전 기록 복사가 성공했고 `git status --short` 에 아무것도 나오지 않았다.

### 2027-01-01 15:33 before 5. 이슈 기록 생성 · 진행 표시

이 파일을 만들었다. GitHub 프로젝트는 설정이 `없음` 이라 건너뛰었다.

### 2027-01-01 15:34 before 6. 브레인스토밍

되짚기: Windows 앱 15개를 새로 만들어 DB 띄우기, 샘플 데이터, 스키마 인덱스, 서버, 질문까지 이어서 되는지 본다. 조각은 앞선 이슈들이 확인했지만 Docker 방식으로 처음부터 끝까지 이은 확인은 없다(README 는 "DB 기동과 샘플 데이터, 테이블 추출까지만 확인"이라고 적는다). 화면 변경 없음.

확인한 사실:
- claude 2.1.356, codex 0.180.0, agy 가 이 PC 에 있고 셋 다 로그인돼 있다. 기본 모델 `gemini-4-hydrogen-low` 가 `agy models` 에 있다.
- 앱마다 `docker-compose.yml` 의 포트가 DB 의 기본 포트로 고정이라 같은 DB 의 앱 셋은 함께 띄울 수 없다. 하나를 내린 뒤 다음을 띄운다.
- 표준 입력이 끝나 있으면 `npm run schema` 의 두 질문은 기본값을 고른다.

어긋남:
- 이슈의 조합 목록에 gemini-mssql 이 빠져 14개다. `AVAILABLE_COMBOS` 에는 15개가 모두 있어 15개를 돌린다.
- 이슈는 Node 18 을 적었지만 템플릿은 22.13 이상을 요구한다. 이 PC 의 Node 26.15.0 으로 본다.
- 이슈는 PowerShell 7 을 적었지만 이 PC 에는 없다. Windows PowerShell 5.1 로 본다.
- Windows 10: 이 PC 는 Windows 11 이다. 확인하지 못함으로 적는다(사용자가 그렇게 추천받고 시작하라고 했다).
- `npx create-database-chat` 은 npm 에 배포되지 않아(#9) 돌릴 수 없다. 빌드한 `dist/index.js` 로 같은 CLI 를 돌린다.

만들 것:
- 15개 조합의 결과 표(이슈 댓글, `docs/test-cases/` 의 결과 문서는 바꾸지 않는다)
- 자동 실행(Confirm=Yes)이 끝까지 이어지는지, CLI 가 PATH 에 없을 때 자동 실행이 어떻게 되는지의 결과
- `README` 둘과 `WINDOWS_SETUP` 둘에서 Docker 방식의 확인 범위를 결과대로 고친다

만들지 않을 것: 코드 수정. `docs/test-cases/README.md` 5절대로 버그는 원인을 나눠 적고 별도 이슈로 알린다. Windows 10, PowerShell 7, pnpm 과 yarn.

방법: 세 길을 DB 마다 한 번씩 지나게 나눈다.

| DB | 자동 실행(Yes) | PowerShell 에서 README 대로 | cmd 에서 .bat |
|---|---|---|---|
| MySQL | claude | gemini | codex |
| PostgreSQL | codex | claude | gemini |
| Oracle | gemini | codex | claude |
| MSSQL | claude | gemini | codex |
| MongoDB | codex | claude | gemini |

완료 기준과 확인 수단(조합마다):
- CLI 가 0 으로 끝나고 `docker/docker-compose.yml` 이 있다
- 컨테이너가 뜨고 seed 가 0 으로 끝난다
- schema 가 0 으로 끝나고 `index.md`, 매핑 파일, 상세 파일 수가 DB 의 테이블(컬렉션) 수와 같다
- 서버가 뜨고 첫 화면이 200 이다. `run-cases.mjs` 의 직접 쿼리 모두와 자연어 2개(TC-01, TC-02)를 보낸다. 자연어를 2개만 보내는 것은 이슈가 스모크 테스트를 요구하고, 전체 자연어는 #191~#195 에서 이미 돌렸기 때문이다

카테고리: RESEARCH. 만들어 내는 것이 확인 결과와 그에 따른 문서다.

### 2027-01-01 15:34 before 7. 이슈 카테고리 확정

RESEARCH. 붙어 있던 공통코드 라벨이 없어 `RESEARCH` 를 붙였다.

### 2027-01-01 15:35 before 8. 과거 기록 확인

`grep -ln RESEARCH work_history/0*.md`, `grep -ln run-cases work_history/0*.md` 로 찾았다. 겹치는 것:
- 0070-seed-node.md: 앱 5개에서 Docker 로 seed 와 테이블 추출까지 확인. 이번은 그 뒤(schema, 서버, 질문)와 나머지 10개를 잇는다.
- 0076-windows-docs.md: README 대로 따라 하기. Docker 방식은 확인하지 못함으로 남겼다.
- 0378-mssql-ip-host.md, 0245-win-history-defs.md: `run-cases.mjs` 를 앱마다 돌린 방법을 그대로 쓴다.

### 2027-01-01 15:35 before 9. 플랜 작성

1. 확인 도구를 저장소 밖에 만든다: 빌드한 CLI 의 질문에 답만 대신 넣고 설치와 자동 실행은 그대로 돌린다. 앱 하나로 먼저 돌려 도구가 맞는지 본다.
2. 나머지 14개를 돌린다. 프로세스는 동시에 10개 이하. 확인: 조합마다 결과 JSON, 전체 출력, `run-cases.mjs` 보고서.
3. CLI 를 PATH 에서 뺀 자동 실행(claude, codex)을 본다. 확인: 출력.
4. 실패와 REVIEW 의 원인을 CLI, 템플릿, LLM 답으로 나눈다. 템플릿의 문제면 한 번 더 돌려 되풀이되는지 본다.
5. 결과 표를 이슈 댓글로 남기고 문서를 고친다. 띄운 컨테이너, 볼륨, 이미지, 받은 파일, 앱을 치운다.

### 2027-01-01 16:25 RESEARCH 1. 조사

도구: 빌드한 `dist/index.js` 의 질문에 답만 대신 넣어 앱을 만들고, 설치와 자동 실행은 그대로 돌렸다. 에이전트의 환경변수와 Git 의 유닉스 도구 폴더는 뺐다. 환경: Windows 11, Node 26.15.0, Windows PowerShell 5.1, cmd, claude 2.1.356, codex 0.180.0, agy(`gemini-4-hydrogen-low`). 직접 쿼리와 질문은 `run-cases.mjs --retry 0` 으로 보냈다(직접 쿼리 모두, TC-01, TC-02).

| 앱 | 방법 | CLI · DB 기동 · 샘플 데이터 | schema (상세/테이블) | 서버 | 직접 쿼리 | 질문 2개 |
|---|---|---|---|---|---|---|
| claude-mysql | 자동 실행 | 됨 | 16/16 | 됨 | 12/12 | 2/2 |
| codex-mysql | .bat | 됨 | 16/16 | 됨 | 12/12 | 2/2 |
| gemini-mysql | PowerShell | 됨 | 16/16 | 됨 | 12/12 | 2/2 |
| claude-postgresql | PowerShell | 됨 | 15/15 | 됨 | 12/12 | 2/2 |
| codex-postgresql | 자동 실행 | 됨 | 15/15 | 됨 | 12/12 | 2/2 |
| gemini-postgresql | .bat | 됨 | 15/15 | 됨 | 12/12 | 2/2 |
| claude-oracle | .bat | 됨 | 7/7 | 됨 | 13/13 | 2/2 |
| codex-oracle | PowerShell | 됨 | 7/7 | 됨 | 10/13 (아래 3) | 2/2 |
| gemini-oracle | 자동 실행 | 됨 | 7/7 | 됨 | 13/13 | 2/2 |
| claude-mssql | 자동 실행 | 됨 | **10/12 (아래 1)** | 됨 | 13/16 (아래 1) | 2/2 |
| codex-mssql | .bat | 됨 | 12/12 | 됨 | 16/16 | 2/2 |
| gemini-mssql | PowerShell | 됨 | 12/12 | 됨 | 16/16 | 2/2 |
| claude-mongodb | PowerShell | 됨 | 23/23 | 됨 | 11/11 | 2/2 |
| codex-mongodb | 자동 실행 | 됨 | 23/23 | 됨 | 11/11 | 2/2 |
| gemini-mongodb | .bat | 됨 | 23/23 | 됨 | 11/11 | 2/2 |

15개 모두 ERD 가 만들어지고 `/meta/erd` 와 첫 화면이 200 이었다. 자동 실행 5개는 `설정이 완료됐습니다!` 까지 갔다. 모두 222건 가운데 216건 통과, 6건 실패(위의 둘), REVIEW 0.

찾은 문제:

1. **Windows Claude 앱의 스키마 생성에서 상세 문서가 가끔 빠진다.** claude-mssql 에서 12개 중 `dbo.BuildVersion`, `dbo.ErrorLog` 가 빠졌는데 경고만 나오고 성공으로 끝났다. 그 두 테이블의 직접 쿼리 3개(D-03 ~ D-05)가 컬럼을 찾지 못했다. 같은 묶음을 20번 보내니 1번 되풀이됐고, 그 답은 끝 표시를 `<<<END_FILE>>>` 이 아니라 `>>>END_FILE>>>` 로 썼다. `templates/shared/windows/claude/scripts/run-claude.ts` 의 `contentOf` 가 이 표시를 알아보지 못한다.
2. **자동 실행이 CLI 를 PATH 에서만 찾는다.** `claude` 와 `codex` 의 폴더를 PATH 에서 빼면 `[1/2] Claude CLI 확인 실패`, `Claude CLI를 찾을 수 없습니다.` 로 멈춘다(codex 도 같다). 같은 환경에서 만들어진 앱의 `findCli` 는 둘 다 찾는다. 이 확인은 기존 DB 방식으로 했다. 자리는 `src/index.ts` 의 `runAutoSetup`.
3. **시험 케이스 oracle D-01 ~ D-03 은 가끔 틀린다(앱의 문제가 아니다).** 정렬 없는 `FETCH FIRST 5 ROWS ONLY` 에 `Steven King` 을 기대하는데, 데이터를 넣을 때마다 줄이 놓이는 자리가 달라진다. 그런 컨테이너에서 D-03 의 쿼리를 DB 에 직접 보내니 199 ~ 203번 직원이 나왔다.

문서: README 둘과 WINDOWS_SETUP 둘의 확인 범위를 고쳤다. README 둘의 "Docker 를 골랐다면 샘플 데이터는 No" 는 #70 뒤로 맞지 않아 앱의 README 를 따르라고 바꿨고, 제약에는 2번을 적었다.

돌리면서:
- 자동 실행은 확인 도구까지 합쳐 프로세스가 11개까지 떴다(앱의 명령이 겹겹이 띄우는 것). 그래서 앱을 겹쳐 돌리지 않았다.
- `.bat` 묶음이 메모리 부족으로 claude-oracle 의 seed 중에 멈췄다. Docker 가상 머신이 7GB 를 쓰고 있었다. 컨테이너를 지우고 가상 머신의 파일 캐시를 비운 뒤 그 앱부터 새로 만들어 돌렸다.
- Oracle 의 원인을 찾을 때 번호만 고르는 쿼리로 두 번 확인해 인덱스를 읽었고 차이가 보이지 않았다. 케이스와 같은 쿼리로 바꾼 뒤 드러났다.

확인하지 못함: Windows 10, PowerShell 7, `npx` 로 받은 배포판(#9), pnpm 과 yarn, `install.bat`, CLI 가 PATH 에 없을 때의 Docker 방식, 나머지 자연어 케이스.

치운 것: 컨테이너, 볼륨, 이미지 5개, 받은 샘플 파일 7개, 만든 앱 17개. 남은 프로세스와 3111 포트의 서버는 없다.

### 2027-01-01 16:26 RESEARCH 2. 완료 확인

판단: 조사를 마쳤다. 남은 것은 Windows 10, PowerShell 7, `npx` 로 받은 배포판인데 이 PC 에 없거나 아직 배포되지 않아 지금 확인할 수 없다. 결과 표는 이슈 댓글 https://github.com/timonPark/database-chat/issues/75#issuecomment-8275864686 에 남겼다. 단계가 끝나지 않음.

### 2027-01-01 16:31 RESEARCH 2. 완료 확인

사용자: "시연 할 내용인가요?", "pr 올렸어요?", "본인이 나에게 무엇을 하고 싶은지 정리해서 핵심만 보여주세요". 완료 확인을 부탁한 메시지가 길어 무엇을 정해야 하는지 드러나지 않았다. 단계가 끝나지 않음.

### 2027-01-01 16:32 RESEARCH 2. 완료 확인

사용자: "네". 조사를 완료로 보고 PR 을 올린다.

### 2027-01-01 16:36 after 1. 테스트·검사와 검토

검사: `scripts/check.sh`, `scripts/check.sh templates` 종료 0(템플릿은 달라진 것이 없음). 검토 전과 반영 뒤에 한 번씩 돌렸다.

검토: Claude Code 서브에이전트 1개, 모델 claude-opus-5-6, 2분 25초, 커밋 153f30fc19ddbc625cf24b7e315b12224ad63073. 중간 2건, 낮음 7건.

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| Claude Code | README 둘:189, WINDOWS_SETUP 둘:15 | claude-mssql 은 상세 10/12 인데 제약에 그 문제가 없다 | 적합, 반영 | 제약에 경고 문구와 2번 메뉴를 적었다. `generate-schema.ts` 의 `partial-missing` 이 `.md` 없는 것만 고르는 것을 mssql, mongodb 코드에서 봤다. 돌려 보지는 않았다 |
| Claude Code | 기록의 찾은 문제 1, 2 | 원래 출력이 남아 있지 않다 | 적합, 반영 | 되풀이 12번째 답(`raw-12.txt`)과 `nopath.mjs` 의 출력은 화면에서 봤고, 앞의 것은 앱과 함께 지웠고 뒤의 것은 저장하지 않았다. 처음 빠졌을 때의 답은 없어 같은 원인이라는 것은 추정이다. 댓글에 적었다 |
| Claude Code | 기록의 찾은 문제 3 | "넣을 때마다 달라진다"는 지나치다 | 적합, 반영 | 같은 컨테이너의 seed 4~12 는 배치가 같았다. "달라질 수 있다"가 맞다. 댓글을 고쳤다 |
| Claude Code | `cases/oracle.json` | D-04, D-06, D-11, D-12 도 정렬 없이 특정 값을 기대한다 | 사실, 범위 밖 | 케이스에서 확인했다. mysql, postgresql, mssql 에도 같은 모양이 있으나 실패한 적은 없다. 댓글과 PR 확인에 적는다 |
| Claude Code | 기록의 "돌리면서" | 번호만 고르는 쿼리로 확인한 것은 두 번이 아니라 세 번이다 | 적합, 반영 | 4번, 12번, 새 컨테이너 5번으로 세 번이다. 그 뒤 `SELECT *` 를 감싼 쿼리로 6번 더 했고 그때도 차이가 없었다 |
| Claude Code | README 둘:177 | Codex 는 `CODEX_CLI_PATH` 도 본다 | 적합, 반영 | `src/index.ts` 1880줄. "표준 설치 위치에서 찾지 않는다"로 바꿨다 |
| Claude Code | WINDOWS_SETUP 둘 6절 | `.env` 의 경로는 자동 실행에 듣지 않는다 | 범위 밖, 여기서 고침 | 직접 실행하라는 4번을 더했다 |
| Claude Code | 기록의 도구와 환경 | `.env` 비밀번호를 넣은 것과 Docker, agy 버전이 없다 | 적합, 반영 | `e2e.mjs` 가 PowerShell, .bat 방식의 PostgreSQL, MSSQL, MongoDB 앱에서 앱 README 가 시키는 `DB_USER_PASSWORD` 를 대신 적었다. Docker Desktop 4.103.0, agy 1.6.7. 각각 최신인지는 확인하지 않았다 |
| Claude Code | 기록의 "돌리면서" | 프로세스 11개는 규칙의 10개를 넘는다 | 적합, 고칠 것 없음 | 이미 사실대로 적혀 있다 |

### 2027-01-01 16:38 after 1. 뒤에 바뀐 것의 확인

Claude Code 서브에이전트 1개, 모델 claude-opus-5-6, 1분 6초. `git diff 153f30fc19ddbc625cf24b7e315b12224ad63073 48b3966c2dfaa6a04d7fd0b8557dfb622f05ada2`. 낮음 2건.

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| Claude Code | README 둘:177 | Codex 는 `CODEX_CLI_PATH` 가 있으면 PATH 에 없어도 멈추지 않는다 | 적합, 반영 | `codex` 를 PATH 에서 빼고 `CODEX_CLI_PATH` 에 `codex.cmd` 의 경로를 주어 자동 실행을 돌렸다 → `codex-cli 0.180.0`, `[2/2] .env 파일 생성 완료` |
| Claude Code | README 둘:178 | 예전 문서가 남아 있으면 2번은 대상이 없다고 끝난다 | 적합, 반영 | `run-claude.ts` 117줄이 하나도 쓰지 못한 묶음의 옛 파일을 남긴다. 3번은 이름으로 고르므로 이 경우에도 된다(코드로 확인, 돌려 보지는 않음) |

반영 뒤 `scripts/check.sh`, `scripts/check.sh templates` 종료 0.

### 2027-01-01 16:38 after 1. 뒤에 바뀐 것의 확인

두 번째 확인. Claude Code 서브에이전트 1개, 모델 claude-opus-5-6. `git diff 48b3966c2dfaa6a04d7fd0b8557dfb622f05ada2 7b886c6d254d5c28818a40cba6d653e00d13b684`. 지적 없음.

### 2027-01-01 16:39 after 2. 커밋 · 푸시 · PR

PR: https://github.com/timonPark/database-chat/pull/405 (라벨 RESEARCH, risk:low).

### 2027-01-01 16:39 after 3. PR 확인

사용자에게 PR 확인을 부탁하고 멈춘다. 화면 변경 없음. CI 는 바뀐 파일이 워크플로의 `paths` 에 들지 않는지 `gh pr checks 405` 로 봤다.
알린 범위 밖 문제: Windows Claude 앱의 상세 문서 빠짐(적절), 자동 실행의 CLI 찾기(적절), Oracle 시험 케이스의 정렬(적절).

### 2027-01-01 16:44 after 3. PR 확인

사용자: "범위 밖 문제는 회고제안인가요?", "적절/부적절로 표시 했을때 적절이에요?" → 아니라고, 셋 다 적절이라고 답했다.
사용자: "우선 pr 머지하시고요 3개는 이슈등록만 해주세요". 머지 승인. 범위 밖 문제 셋은 등록만 하고 처리는 시작하지 않는다.

### 2027-01-01 16:45 after 5. 회고

머지: PR #405 `MERGED`, e84cdc02e1c96c075bbffc7b4c6a9b1b423ea04b.

겪은 일:
- 중단: 완료 확인 대기, PR 확인 대기: 올리지 않음, 정해진 멈춤
- 사용자: "시연 할 내용인가요?", "pr 올렸어요?", "본인이 나에게 무엇을 하고 싶은지 정리해서 핵심만 보여주세요": 올리지 않음, 내 실수. 실수 문제집 항목 168
- 사용자: "범위 밖 문제는 회고제안인가요?", "적절/부적절로 표시 했을때 적절이에요?": 올리지 않음, 바로잡음이 아닌 질문이고 한 번에 답했다. 기록에서 "회고", "적절"로 찾으니 #339 의 비슷한 질문은 회고 제안의 판정을 적지 않아 나온 것으로 까닭이 다르다
- 반영하지 않은 지적, 나머지 Oracle 케이스도 정렬이 없음: PR 확인에서 알림
- 반영하지 않은 지적, 프로세스 11개: 올리지 않음, 내 실수. 실수 문제집 항목 169
- 메모리 부족으로 claude-oracle 에서 멈춤: 올리지 않음, 되풀이된 근거 없음(문제집에서 "메모리"로 찾음)
- Oracle 의 원인을 다른 쿼리로 찾음: 올리지 않음, 내 실수. 실수 문제집 항목 170
- 근거 출력을 지움: 올리지 않음, 되풀이된 근거 없음(문제집에서 "원래 출력", "남기지 않"으로 찾음). 실수 문제집 항목 171
- 앱에서 찾은 문제 셋: PR 확인에서 알림. 사용자가 이슈 등록을 부탁했다

제안: 없음

올리지 않는 것:
- 완료 확인 메시지가 길었던 일: 내 실수. `CLAUDE-snippet.md` 의 규칙이 이미 있다
- 프로세스가 11개였던 일: 내 실수. 규칙이 이미 있다
- 메모리 부족, 지운 출력: 한 번뿐이고 다시 생길 근거가 없다
- 다른 쿼리로 확인한 일: 내 실수. 실패한 케이스를 그대로 돌렸으면 생기지 않았다

### 2027-01-01 16:45 after 6. 최종 기록

결과: Windows 11 에서 15개 조합 모두 만들기부터 DB 기동, 샘플 데이터, 스키마 생성, 서버, 질문까지 이어진다. 그 범위와 알려진 제약 둘을 README 둘과 WINDOWS_SETUP 둘에 적었다. 결과 표: https://github.com/timonPark/database-chat/issues/75#issuecomment-8275864686

확인하지 못함: Windows 10, PowerShell 7, `npx` 로 받은 배포판, pnpm 과 yarn.

실수 문제집 168~171 을 더했다.
