# #309 Gemini 설치 안내에서 API 키를 빼고 agy 로그인을 안내하기

| 항목 | 값 |
|---|---|
| 이슈 | https://github.com/timonPark/database-chat/issues/309 |
| 브랜치 | issue/309-gemini-agy-login |
| 이슈 카테고리 | FIX |
| 시작 시간 | 2026-12-24 15:41 |
| 완료 시간 | 2026-12-24 16:51 |
| PR | https://github.com/timonPark/database-chat/pull/337 |

## 중단

| 중단 시간 | 중단 사유 | 재개 시간 |
|---|---|---|
| 2026-12-24 16:02 | PR 확인 대기 | 2026-12-24 16:49 |

## 이력

### 2026-12-24 15:43 before 1. 이슈 식별자 받기

309번. `.claude/issue-briefs/issue-309.md` 로 넘겨받았다. 사용자가 이 PC(Windows)에서 진행하라고 했다고 적혀 있다.

### 2026-12-24 15:43 before 2. 이슈 읽기

OPEN, 라벨 `FIX`, 막는 이슈 없음, 댓글 없음, 마일스톤 없음. 부모는 에픽 #305(OPEN).

### 2026-12-24 15:43 before 3. 브랜치 생성

`origin/main`(78342c4)에서 `issue/309-gemini-agy-login` 을 만들었다. 원래 폴더는 `C:/Project/database-chat`(main).

### 2026-12-24 15:43 before 4. worktree 로 들어가기

준비 명령이 성공했고 `git status --short` 에 아무것도 나오지 않았다.

### 2026-12-24 15:43 before 5. 이슈 기록 생성 · 진행 표시

이 파일을 만들었다. GitHub 프로젝트가 `없음` 이라 진행 표시는 건너뛴다.

### 2026-12-24 15:43 before 6. 브레인스토밍

- 되짚기: `src/index.ts` 의 `buildReadme`, `buildInstallSh`, `buildInstallBat` 이 `GEMINI_API_KEY` 를 안내한다. 서버는 읽지 않는다. Windows 템플릿은 `install.bat` 이 있지만 `README.md` 는 없어, Windows 에서 만든 앱에도 스캐폴더의 `README.md` 가 들어간다.
- 이슈가 놓친 것: `install.sh` 는 `set -euo pipefail` 이라, `.env` 가 없거나 거기에 키가 없으면 `grep` 이 실패해 2단계에서 아무 말 없이 끝날 것으로 보인다. 재현에서 확인한다. 완료 기준 "설치가 이어진다"에 든다.
- 만들 것: Gemini 의 `README.md` 환경변수 표, `install.sh` 와 `install.bat` 의 2단계와 5단계 안내. 내놓는 것 없음.
- 만들지 않을 것: 로그인 여부 확인, Windows 템플릿의 `install.bat`, `templates/` 의 변경, Claude 와 Codex 가 함께 쓰는 줄의 변경(완료 기준이 "전과 똑같다"이다. 스캐폴더의 `install.bat` 에 이어진 한글 줄이 남는 것은 #331 의 PR 확인에서 이미 알렸다).
- 정한 것:
  - 찾는 방법은 서버의 `resolveAgyCli()` 처럼 후보마다 `--version` 이 성공하는지 본다. 파일이 있는지만 보면 서버와 결과가 다를 수 있다. 서버는 dotenv 를 써서 셸의 `AGY_CLI_PATH` 도 읽지만, 이슈가 정한 순서대로 `.env` 만 본다.
  - 5단계의 "입력하세요" 목록에는 Gemini 항목을 두지 않는다. 채울 것이 없고 `GEMINI_MODEL` 은 `.env.example` 에 값이 있다(Claude 와 같다).
  - 설치 안내는 `brew install --cask antigravity-cli`(`install.sh`)와 공식 문서 https://antigravity.google/docs/cli/install 이다. 2026-12-24 에 검색으로 두 가지가 있는 것을 확인했다. `agy login` 은 이 PC 의 `agy` 1.6.3 도움말에 있다.
- 완료 기준: 이슈의 다섯 가지 그대로. 수치 목표 없음.
- 확인 수단: `process.platform` 과 `@clack/prompts` 만 대신한 진짜 CLI 로 프로젝트를 만들어 파일을 보고, 가짜 node·npm·agy 로 `install.sh`(Git Bash)와 `install.bat`(cmd)을 돌린다. Claude 와 Codex 는 `origin/main` 으로 만든 것과 견준다. 진짜 Mac 은 없어 `install.sh` 는 "Mac 에서 확인하지 못함"으로 적는다.
- 카테고리: `FIX`. 틀린 안내를 고친다.
- 사용자만 정할 것은 없었다.

### 2026-12-24 15:43 before 7. 이슈 카테고리 확정

`FIX`. 붙어 있던 것과 같다.

### 2026-12-24 15:43 before 8. 과거 기록 확인

`install.sh`, `install.bat`, `agy`, `README` 로 찾았다. 겹치는 것은 `0331-install-bat.md`(`.bat` 의 한글 줄과 이스케이프, 가짜 명령으로 한 번에 하나씩 돌리는 시험)와 `0073-line-endings.md`(스캐폴더의 `toCrlf`)다. 세 자리 번호 기록은 원래 폴더에 없어 보지 못했다.

### 2026-12-24 15:43 before 9. 플랜 작성

1. `scripts/tests/gemini-install.test.mjs` 로 재현한다: 실패를 본다 2. `origin/main` 의 스캐폴더로 Claude, Codex 프로젝트를 만들어 둔다 3. `src/index.ts` 를 고친다: 테스트 통과 4. 만들어 둔 것과 견준다: 차이 0건 5. 진짜 `agy` 로 `install.bat` 과 `install.sh` 의 2단계를 돌린다 6. "실행과 검사"

### 2026-12-24 15:46 FIX 1. 버그 재현 대기

스캐폴더를 돌려 재현하는 버그라 멈추지 않았다. 고치기 전 `node --test scripts/tests/gemini-install.test.mjs`: tests 18, pass 0, fail 18.
- 만든 Gemini 프로젝트 10개(DB 5개 × Mac·Windows 템플릿)의 `README.md`, Mac 용의 `install.sh`, `install.bat` 에 `GEMINI_API_KEY` 가 나왔다(파일 20개).
- `install.sh` 는 `.env` 가 없으면 `[2/5] GEMINI_API_KEY 확인...` 뒤에 아무 말 없이 코드 1 로 끝났다. 의존성 설치까지 가지 못한다. 이슈에 없던 증상이다.
- 이때 `install.bat` 의 `npm install 실패` 는 가짜 npm 이 종료 코드를 정하지 않은 시험의 잘못이라 고쳤다. 고친 뒤에도 `install.bat` 4개는 실패했다.

### 2026-12-24 15:46 FIX 2. 코드 수정

- `src/index.ts`: 2단계를 `buildAgyCheckSh()`, `buildAgyCheckBat()` 으로 나눠 `agy` 를 찾게 했다. `README.md` 표에 변수 셋을 적고, 5단계의 API 키 줄을 없앴다.
- 처음 쓴 `install.sh` 는 `tr` 의 따옴표를 잘못 이스케이프해 테스트 4개가 실패했고, 고쳤다.
- 테스트 `scripts/tests/gemini-install.test.mjs` 와, 질문에 답을 대신 주는 `scripts/tests/scaffold-answers.mjs` 를 더했다.

### 2026-12-24 15:46 FIX 3. 테스트·검사 통과

- `gemini-install.test.mjs`: tests 18, pass 18, fail 0, skipped 0.
- 고치기 전과 뒤의 스캐폴더로 30개(provider 3 × DB 5 × OS 2, 기존 DB 연동)를 만들어 `diff -rq` 로 견줬다. Claude 와 Codex 20개는 차이 0건. Gemini 는 20개 파일이 달라졌고 `GEMINI_API_KEY` 는 0건.
- 진짜 node, npm, `agy` 1.6.3 으로 gemini-mysql 의 `install.bat`(cmd)과 `install.sh`(Git Bash)를 돌렸다. 둘 다 `Antigravity CLI(agy) 1.6.3` 을 알리고 5단계를 지나 서버를 시작했다. DB 가 없어 서버는 `MySQL 연결 실패` 로 끝났다(앱의 원래 동작).
- 그때 `install.bat` 의 표준 오류에 `'사용되는' is not recognized` 가 나왔다. 세 provider 가 함께 쓰는 "DB 조회 최적화 팁" 주석이 한글로 이어진 탓이고 고치기 전에도 나왔다. Claude 와 Codex 의 파일을 바꾸게 되므로 고치지 않았다.
- `scripts/check.sh` 통과(Windows 라서 첫 질문과 실행 권한은 확인하지 못함). `scripts/check.sh templates` 는 달라진 템플릿 없음. `line-endings.test.mjs` 3개 통과.
- 확인하지 못함: 진짜 Mac 에서의 `install.sh`, Homebrew 위치(`/opt/homebrew/bin/agy`)로 찾는 갈래.

### 2026-12-24 15:52 after 1. 테스트·검사와 검토

독립 검토: Claude Code 서브에이전트(claude-opus-5-6), 커밋 4ecb9bf0fa0ef5ae6102bb2b2cbf4b4d24783e79, 약 4분 27초(267039ms). 지적 8건(중간 1, 낮음 7).

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| Claude Code | src/index.ts:1542 | `agy --version` 에 `)` 같은 글자가 있으면 `install.bat` 이 2단계에서 끝난다 | 적합, 반영 | 가짜 버전을 `1.2.3 (abc) x64` 로 바꾸니 `x64 was unexpected at this time.`, 코드 255. 블록 안에서 `%%v` 로 출력하게 고쳤다 |
| Claude Code | src/index.ts:1351,1531 | `install.bat` 은 실패한 후보도 찾은 것으로 친다 | 적합, 반영 | `boom` 을 내고 코드 1 로 끝나는 가짜로 실패를 봤다. 서버처럼 종료 코드로 정한다 |
| Claude Code | src/index.ts:1356,1531 | `.env` 를 읽는 방식이 dotenv 보다 좁다 | 적합, 일부 반영 | 줄 앞의 공백은 `.env.example` 의 `# ` 에서 `#` 만 지우면 생겨 받아들인다. 실패를 봤다. 작은따옴표, 값 뒤의 주석, `=` 앞뒤의 공백은 넣지 않았다: 드물고, 안내만 틀리며 설치는 이어진다 |
| Claude Code | gemini-install.test.mjs:19 | 쓰지 않는 `dbMode` 인자 | 적합, 반영 | 지웠다 |
| Claude Code | gemini-install.test.mjs:85 | 표준 오류를 보지 않는다 | 적합, 반영 | 한계를 주석에 적고, 2단계에 한글 줄이 이어지지 않는지 보는 테스트를 더했다. `rem` 을 빼면 실패하고, 되돌린 파일은 `cmp` 로 같았다 |
| Claude Code | 이 기록의 FIX 3 | `install.bat` 의 오류를 gemini-mysql 의 하나로만 적었다 | 적합, 바로잡음 | gemini-mysql 의 오류는 둘이다(다른 하나는 깨진 글자). DB 5개 모두에서 난다는 것은 검토한 쪽이 돌린 결과다 |
| Claude Code | 커밋 4ecb9bf 의 작동 증거 | 서버가 `MySQL 연결 실패` 로 끝난 것과 표준 오류를 적지 않았다 | 적합, 반영 | PR 본문에 둘 다 적는다 |
| Claude Code | 이 기록의 before 2~9, FIX 1~3 | 몰아서 적었다 | 적합, 반영하지 않음 | 사실이다. before 1~7, before 8~9, FIX 1~3 을 각각 한 번에 덧붙였다. 앞의 항목은 고칠 수 없어 실수 문제집에 적는다 |

반영 뒤:
- `gemini-install.test.mjs`: tests 19, pass 19, fail 0, skipped 0. `line-endings.test.mjs` 3개 통과.
- 30개를 다시 만들어 견줌: Claude 와 Codex 차이 0건, Gemini 20개 파일, `GEMINI_API_KEY` 0건.
- 진짜 `agy` 1.6.3 으로 `install.bat`(cmd)과 `install.sh`(Git Bash)를 다시 돌림: 둘 다 서버를 시작했고, 서버는 DB 가 없어 `MySQL 연결 실패` 로 끝났다. 3111 포트에 남은 것은 없었다.
- `scripts/check.sh` 통과(Windows 라서 첫 질문과 실행 권한은 확인하지 못함), `scripts/check.sh templates` 는 달라진 템플릿 없음.
- 단계가 끝나지 않음. 뒤에 바뀐 것의 확인이 남았다.

### 2026-12-24 15:57 after 1. 테스트·검사와 검토

뒤에 바뀐 것의 확인(`git diff 4ecb9bf`, 커밋 c7f4913a2a145df713eddae8d6e689d57acde090): Claude Code 서브에이전트(claude-opus-5-6), 약 3분 38초(217981ms). 지적 2건, 모두 낮음.

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| Claude Code | src/index.ts:1532,1542 | `AGY_CLI_PATH="..." # 주석` 이고 그 CLI 가 모르는 인자를 무시하면 `install.bat` 이 2단계에서 끝난다. c7f4913 에서 생겼다 | 적합, 반영 | 테스트를 먼저 더해 `install.bat` 이 코드 255 로 끝나는 것을 봤다. 경로를 `for` 가 띄우는 cmd 가 펼치게 했다. 앞 항목의 "안내만 틀리며 설치는 이어진다"는 c7f4913 의 `install.bat` 에서는 틀린 말이었다 |
| Claude Code | gemini-install.test.mjs:127 | "실패하는 후보"의 실패를 `install.sh` 에서 봤다는 기록이 없다 | 적합, 바로잡음 | 앞 항목의 실패는 `install.bat` 에서만 봤다. `install.sh` 는 고치기 전에도 통과했다. 확인한 쪽이 사본에서 종료 코드를 무시하게 바꿔 실패를 봤다. 새 "값 뒤의 주석" 테스트도 `install.sh` 는 처음부터 통과했다 |

반영 뒤:
- `gemini-install.test.mjs`: tests 21, pass 21, fail 0, skipped 0. `scripts/check.sh` 통과(Windows 라서 첫 질문과 실행 권한은 확인하지 못함). 템플릿은 바뀌지 않아 `scripts/check.sh templates` 는 다시 돌리지 않았다.
- 30개를 다시 만들어 견줌: Claude 와 Codex 차이 0건, Gemini 20개 파일, `GEMINI_API_KEY` 0건.
- 진짜 `agy` 1.6.3 으로 새 `install.bat`(cmd)과 `install.sh`(Git Bash): 둘 다 서버를 시작했고 서버는 DB 가 없어 `MySQL 연결 실패` 로 끝났다. 처음 한 번은 예전에 만든 `install.bat` 을 돌려 버리고 다시 돌렸다.

### 2026-12-24 16:00 after 1. 테스트·검사와 검토

두 번째(마지막) 확인(`git diff c7f4913`, 커밋 9686036e2786c283dceb07df9d9334434432260f): Claude Code 서브에이전트(claude-opus-5-6). 지적 없음. 걸린 시간은 알림에 아직 없어 적지 못함.
- 그쪽에서 `gemini-install.test.mjs` 21개 통과, 30개 견줌(Claude 와 Codex 차이 0건), `AGY_CLI_PATH` 값 16가지로 전과 뒤의 `install.bat` 을 견줘 새로 깨진 것이 없음을 봤다.
- `.env` 의 값 뒤 주석에 `&` 가 있으면 그 뒤의 낱말이 명령으로 실행되려 하지만 설치는 끝까지 간다. 고칠 필요는 없다고 했고, 두 번째 확인 뒤라 고치지 않는다.
- 내놓는 것 없음. 결정 기록과 용어집에 더한 것 없음. 지우거나 이름을 바꾼 파일과 함수 없음.

### 2026-12-24 16:01 after 2. 커밋 · 푸시 · PR

PR: https://github.com/timonPark/database-chat/pull/337 (라벨 `FIX`, `provider:gemini`, `risk:low`)
앞 항목에서 적지 못한 두 번째 확인의 시간은 약 2분 53초(172755ms)다.

### 2026-12-24 16:44 after 3. PR 확인

- PR 주소, 확인 결과, Mac 에서 확인하지 못한 것과 돌릴 명령, 범위 밖의 사실 둘(Windows 템플릿 `install.bat` 의 `antigravity.dev` 주소, 스캐폴더 `install.bat` 의 이어진 한글 줄)을 알렸다.
- 사용자: 이거 시연 했었나요? / 시연 보여주세요
- 단계가 끝나지 않음.

### 2026-12-24 16:47 after 3. PR 확인

- 창 하나에서 고치기 전 `install.sh`, 고친 두 스크립트(`agy` 있음과 없음), `README.md` 표를 시연했다. 6개 모두 성공. DB 가 없어 서버는 `MySQL 연결 실패` 로 끝났다.
- 사용자: 안닫은거 같은데요
- 시연 결과를 알리면서 창을 사용자의 다음 말까지 열어 두었고, 이 말을 듣고 닫았다.
- 단계가 끝나지 않음.

### 2026-12-24 16:49 after 3. PR 확인

- 사용자: 코드 리뷰는 잘 하고 있는거 맞?죠
- 검토 세 번의 지적 수와 처리, 한계(같은 모델, Mac 에서 확인하지 못함, GitHub 에는 리뷰로 남기지 않음)를 알렸다.
- 사용자가 "머지해주세요"로 승인했다. `antigravity.dev` 주소를 이슈로 등록할지는 답이 없었다.

### 2026-12-24 16:50 after 4. 추가 작업 또는 머지

마지막 커밋 6b0954ce14b73b6c85e68f6c6e48cbb73171878b 의 CI(`check`)가 통과했고 `MERGEABLE` 이었다. `gh pr merge 337 --squash` 로 머지했다. `MERGED`, 9c992a219fb8bf9d05f04eec06354d1edd2c0274.

### 2026-12-24 16:51 after 5. 회고

겪은 일:
- PR 확인 대기로 멈춤: 올리지 않음, 정해진 멈춤
- 사용자: 이거 시연 했었나요? / 시연 보여주세요: 제안 1
- 사용자: 안닫은거 같은데요: 올리지 않음, CLAUDE.md "소통"의 "사용자의 다음 말이 오면 닫고"가 이미 정한 대로 했다
- 사용자: 코드 리뷰는 잘 하고 있는거 맞?죠: 올리지 않음, 이 이슈의 검토에 관한 질문이다. 지적 수와 한계를 알렸다
- 반영하지 않은 검토 지적(단계 기록을 몰아 씀): 실수 문제집 항목 37
- 일부만 반영한 지적(`.env` 의 드문 모양): 올리지 않음, 안내만 틀리고 설치는 이어진다
- 지적을 고치다 새 오류를 만듦: 이 이슈에서 고침, 실수 문제집 항목 38
- `tr` 의 따옴표를 잘못 이스케이프함, 가짜 npm 이 종료 코드를 정하지 않음: 이 이슈에서 고침. 테스트가 바로 잡았다
- 일회용 스크립트와 시연 도구를 고쳐 다시 돌림: 실수 문제집 항목 39
- 시연 부탁의 횟수를 잘못 알림: 실수 문제집 항목 40
- 이슈에 없던 `install.sh` 의 멈춤: 이 이슈에서 고침
- Windows 템플릿 `install.bat` 의 `antigravity.dev` 주소, 스캐폴더 `install.bat` 의 이어진 한글 줄: PR 확인에서 알림

실수 문제집에서 찾은 낱말: 몰아(11, 13, 15, 18, 27), 되풀이·반영(고치다 새 오류를 만든 것은 없음), 일회용(21, 24, 29), 시연(17, 28, 33, 35), 넓게·세지(20, 36).

제안:
1. 안내 문서: `CLAUDE.md` 의 "소통" 절에 PR 확인을 부탁할 때 실제로 돌린 모습을 붙인다는 한 줄을 적는다
   - 겪은 일: after 3 에서 숨긴 창으로 돌린 결과를 표로만 알렸고, 사용자가 시연했는지 묻고 보여 달라고 했다
   - 고칠 곳: "지금 쓰는 PC 에서 돌려 볼 수 있는 변경이면 PR 확인을 부탁하기 전에 실제로 돌려 보고, 그 알림에 본 화면이나 출력을 결과마다 성공인지 실패인지와 함께 붙인다. 고치기 전 모습은 안전하게 돌릴 수 있을 때만 함께 보인다. 창은 닫아 두고 '말씀하시면 바로 띄워 보이겠다'고 적고, 부탁받으면 바로 보이는 창이나 브라우저로 시연한다. 문서만 바꿨거나 돌릴 수 없으면 그렇다고 한 줄로 적는다."
   - 이미 막는가: 아니다. 82~83행은 시연을 준비하고 치우는 법만, after 3단계는 화면이 바뀌었을 때 띄워 볼 수 있다고 알리는 것만 정한다
   - 환경 탓인가: 그렇다. 문서대로 해도 생긴다
   - 되풀이되는가: 그렇다. 돌려 볼 수 있는 변경에서 부탁받은 것이 #306, #307, #317(#319, #321 과 같은 부탁), #331, #309 의 다섯 번이다. 사용자가 말로 부탁함
   - 적절: 서브에이전트가 처음 문구("PR 확인 전에 시연부터 한다")는 반박했고(사용자가 자리에 없으면 창이 몇 시간 남고, 고치기 전 앱을 늘 돌리는 것은 위험하다) 고친 이 문구는 버텼다. 시연 부탁이 없어진다는 뜻은 아니다. #317, #307 회고의 시연 제안과 한 번에 합쳐 등록하는 것이 낫다

올리지 않는 것:
- 단계 기록을 몰아 씀: 문서대로 했으면 생기지 않았다. 내 실수

### 2026-12-24 16:51 after 6. 최종 기록

결과: Gemini 로 새로 만든 프로젝트의 `README.md`, `install.sh`, `install.bat` 에 API 키 안내가 없고, 설치 2단계가 `agy` 를 찾아 알리거나 설치와 `agy login` 을 안내한다. `.env` 가 없을 때 `install.sh` 가 멈추던 것도 고쳤다. 테스트 `scripts/tests/gemini-install.test.mjs`(21개)를 더했다.
확인하지 못함: 진짜 Mac 에서의 `install.sh` 와 `/opt/homebrew/bin/agy` 로 찾는 갈래, Docker 방식으로 만든 Claude·Codex 프로젝트의 비교.
