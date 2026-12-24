# #309 Gemini 설치 안내에서 API 키를 빼고 agy 로그인을 안내하기

| 항목 | 값 |
|---|---|
| 이슈 | https://github.com/timonPark/database-chat/issues/309 |
| 브랜치 | issue/309-gemini-agy-login |
| 이슈 카테고리 | FIX |
| 시작 시간 | 2026-12-24 15:41 |
| 완료 시간 | |
| PR | |

## 중단

| 중단 시간 | 중단 사유 | 재개 시간 |
|---|---|---|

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
