# #408 [Windows] CLI 가 PATH 에 없어도 표준 설치 위치에 있으면 자동 실행이 이어지게 하기

| 항목 | 값 |
|---|---|
| 이슈 | https://github.com/timonPark/database-chat/issues/408 |
| 브랜치 | issue/408-auto-run-find-cli |
| 이슈 카테고리 | FIX |
| 시작 시간 | 2027-01-01 18:41 |
| 완료 시간 | 2027-01-01 19:24 |
| PR | https://github.com/timonPark/database-chat/pull/411 |

## 중단

| 중단 시간 | 중단 사유 | 재개 시간 |
|---|---|---|
| 2027-01-01 19:05 | PR 확인 대기 | 2027-01-01 19:21 |

## 이력

### 2027-01-01 18:43 before 1. 이슈 식별자 받기

이슈 번호 408. 사용자가 이 세션에 #408 만 맡겼다. 같은 때 #407, #409 는 다른 세션이 처리한다.

### 2027-01-01 18:43 before 2. 이슈 읽기

`gh issue view 408`, `gh issue view 406` 으로 본문, 라벨(FIX, platform:windows), 막는 이슈(없음), 댓글(없음)을 읽었다. 마일스톤과 관문은 없다. 이 PC 는 Windows 11 이라 이 OS 에서 처리할 이슈다.

### 2027-01-01 18:43 before 3. 브랜치 생성

`issue/408-auto-run-find-cli` 을 `origin/main`(7634fdc)에서 만들었다. 원래 폴더는 C:/Project/database-chat 이고 main 에 그대로 있다.

### 2027-01-01 18:43 before 4. worktree 로 들어가기

`npm ci` 와 예전 기록 복사를 돌렸고 `git status --short` 에 아무것도 나오지 않았다.

### 2027-01-01 18:43 before 5. 이슈 기록 생성 · 진행 표시

이 기록을 만들었다. GitHub 프로젝트는 쓰지 않아 진행 표시는 건너뛰었다.

### 2027-01-01 18:44 before 6. 브레인스토밍

되짚기: Windows 에서 프로젝트를 만들 때 자동 실행을 고르면 `src/index.ts` 의 `runAutoSetup` 이 `claude --version` · `codex --version` 을 PATH 에서만 찾는다. 만들어진 앱은 `scripts/find-cli.ts` 로 환경변수, `.env`, PATH, 표준 설치 위치를 차례로 본다. 그래서 같은 PC 에서 앱은 되고 자동 실행만 멈춘다. CLI 확인이 앱과 같은 결과를 내면 된다.

어긋남:
- 이슈와 문서, 결정 기록 0001 ~ 0004 가 부딪치는 곳은 없다. 이슈의 "앱", "자동 실행"은 에픽부터 쓰는 말이라 그대로 쓴다.
- `install.bat` 도 CLI 를 PATH 에서만 보지만 멈추지 않고 "PATH 에서 찾지 못했습니다"라고 사실대로 알린다. 이 이슈의 문제가 아니다.
- 준비 중 조합을 위한 두 번째 CLI 실행(`src/index.ts` 의 `buildDockerSeedPrompt` 를 쓰는 곳)은 15개 조합이 모두 있어 불리지 않는다. 고치지 않는다.

사용자만 정할 것: 없음. 멈추지 않는다.

구현 방법: 스캐폴더가 만들어진 앱 폴더에서 앱의 `scripts/find-cli.ts` 를 그대로 불러 명령과 안내 문구를 받고, 그 명령으로 `--version` 을 실행한다. 자동 실행은 패키지 설치가 성공했을 때만 시작하므로 앱의 `tsx` 와 `dotenv` 를 쓸 수 있다.
- 버린 대안: 찾는 코드를 `src/` 에 복사하기(앱과 갈라진다). 앱에 확인용 스크립트를 더하기(앱의 파일이 늘고, 앱은 쓰지 않는다).
- 결정 기록은 남기지 않는다(되돌리기 쉽다). 새 용어도 없다.

만들 것: Windows 자동 실행의 CLI 확인, 시험, README 둘과 WINDOWS_SETUP 둘의 안내.
만들지 않을 것: 이슈의 "범위 밖"(Mac 의 자동 실행, Gemini, 로그인 확인, 앱이 찾는 위치와 차례), 앱 템플릿의 변경.

완료 기준은 이슈의 8개 그대로다. 확인 수단:
- 찾는 위치, 환경변수, 공백과 한글, 없을 때의 안내: 진짜 스캐폴더를 흉내 CLI 로 끝까지 돌리는 시험
- `claude`, `codex` 를 PATH 에서 뺀 자동 실행: 이 PC 의 진짜 CLI 둘
- Docker 방식으로 스키마 생성까지: 진짜 `claude` 와 Docker(MySQL)로 한 번
- Mac: 바뀐 줄을 본다. 이 PC 에서 실행으로는 확인하지 못한다

판단한 카테고리: FIX. 설치된 CLI 를 찾지 못해 멈추는 결함이다.

### 2027-01-01 18:44 before 7. 이슈 카테고리 확정

FIX. 이슈에 붙은 라벨과 같다.

### 2027-01-01 18:44 before 8. 과거 기록 확인

`grep -ln "자동 실행\|find-cli\|runAutoSetup" work_history/*.md` 로 찾았다. 겹치는 것:
- 0072-windows-cli-lookup.md: `find-cli.ts` 를 만든 이슈. 찾는 순서와 안내 문구, 이름만 같은 다른 프로그램의 래퍼를 거르는 까닭.
- 0075-windows-e2e.md: 이 버그를 찾은 이슈. PATH 에서 CLI 폴더만 빼고 답을 대신 넣어 돌린 방법을 그대로 쓴다.

### 2027-01-01 18:44 before 9. 플랜 작성

1. `scripts/tests/windows-auto-run-cli.test.mjs` 를 쓴다. 답을 대신 넣는 도구(`scaffold-answers.mjs`)가 자동 실행까지 갈 수 있게 한다. 확인: 고치기 전에 실패한다.
2. `src/` 에서 앱의 `find-cli.ts` 를 불러 CLI 를 확인하게 고친다. 확인: 시험 통과.
3. 진짜 `claude`, `codex` 로 기존 DB 방식을, 진짜 `claude` 로 Docker 방식을 PATH 에 CLI 없이 돌린다. 확인: 출력과 스키마 문서.
4. README 둘과 WINDOWS_SETUP 둘을 고친다.
5. `scripts/check.sh && scripts/check.sh templates`, `scaffold-answers.mjs` 를 쓰는 다른 시험을 돌린다.

### 2027-01-01 18:44 FIX 1. 버그 재현 대기

직접 재현할 수 있는 버그라 멈추지 않았다. 고치기 전 코드에 `node --test scripts/tests/windows-auto-run-cli.test.mjs`(Windows 11, Node v26.15.0): 12건 중 3 통과, 9 실패, 건너뜀 0.
- 실패: 표준 설치 위치(.exe, npm), `CLAUDE_CLI_PATH`, 어디에도 없을 때의 설치 안내, 찾은 CLI 가 실패할 때. 본 출력: `[1/2] Claude CLI 확인 실패`, `Claude CLI를 찾을 수 없습니다.`(codex 도 같다)
- 통과: PATH 에 있을 때(둘 다)와 `CODEX_CLI_PATH`. 지금도 되는 것이라 고친 뒤 깨뜨려 실패할 수 있는지 본다.

### 2027-01-01 18:49 FIX 2. 코드 수정

- `src/windows-cli-check.ts`: 만들어진 앱 폴더에서 앱의 `scripts/find-cli.ts` 를 불러 명령과 안내 문구를 받고, 그 명령으로 `--version` 을 실행한다. 없으면 앱과 같은 설치 안내, 실행은 됐지만 실패하면 명령과 종료 코드를 알린다.
- `src/index.ts` `runAutoSetup`: Windows 면 위 함수를 부른다. Mac 이 지나는 줄은 바꾸지 않았다.
- `scripts/tests/scaffold-answers.mjs`: `toEnd` 를 더했다. 없으면 전처럼 파일을 만든 뒤 끝낸다.
- 문서: README 둘에서 제약 한 줄을 지웠고, WINDOWS_SETUP 둘의 4번과 `docs/windows-platform-spec.md` 1절, 스캐폴더 규칙 한 줄을 고쳤다.

`node --test scripts/tests/windows-auto-run-cli.test.mjs`: 12 통과, 0 실패, 건너뜀 0.
고치기 전에도 통과한 셋은 저장소 복사본에서 PATH 와 두 환경변수를 비워 넘기게 깨뜨려 봤다. PATH 에 있을 때와 환경변수의 시험 4건(claude, codex)이 모두 실패했다. 저장소의 파일은 바꾸지 않았다.

### 2027-01-01 18:49 FIX 3. 테스트·검사 통과

- `scripts/check.sh`: 통과(Windows 라서 첫 질문과 실행 권한은 확인하지 못함). `scripts/check.sh templates`: 달라진 템플릿이 없음.
- 관련 시험: `find-cli` 62, `compose-template` 10, `gemini-install` 21, `windows-readme` 17, `windows-seed` 35 모두 통과. `cli-guard` 42건은 Mac 용 앱을 돌리는 시험이라 모두 건너뜀. `scaffold-answers.mjs` 를 쓰지만 이 PC 에서는 돌지 않는다.

진짜 CLI(claude 2.1.356, codex 0.180.0)로 본 것. 빌드한 `dist/index.js` 에 답만 대신 넣고, `where.exe claude`, `where.exe codex` 가 모두 "없음"인 PATH 로 돌렸다:
- claude, 기존 DB 방식: `2.1.356 (Claude Code)`, `[2/2] .env 파일 생성 완료`. WinGet 의 `Packages` 폴더에 설치된 것이다.
- codex, 기존 DB 방식: `codex-cli 0.180.0`, `[2/2] .env 파일 생성 완료`. npm 전역 폴더에 설치된 것이다.
- claude, MySQL 을 Docker 로 새로 만들고 샘플 데이터를 넣는 방식: `설정이 완료됐습니다!` 까지 감(152초). 테이블 16개를 추출했고 `index.md`, `table-mapping.md`, ERD 가 만들어졌다. 상세 문서는 6/16 이다. 첫 묶음의 10개가 모두 `⚠ … 가 생성되지 않았습니다` 였고 둘째 묶음 6개는 만들어졌다. #407 의 증상과 같다. 그 묶음의 답은 저장하지 않아 원인은 확인하지 못했다.

확인하지 못함: Mac 에서의 실행, codex 의 Docker 방식, pnpm 과 yarn.

### 2027-01-01 18:58 after 1. 테스트·검사와 검토

`scripts/check.sh`, `scripts/check.sh templates` 통과. 시험 결과는 FIX 3 항목과 같다. 지우거나 이름을 바꾼 기존 파일과 함수는 없다. 내놓는 것(CLI 확인, 시험, 문서 넷)이 모두 있다. 커밋 `e1d90cd` 를 검토에 맡겼다.

검토: Claude Code 서브에이전트(새 컨텍스트), Claude Opus 5.6(`claude-opus-5-6`). 걸린 시간은 재지 않았다. 지적 3건, 모두 낮음. 검토가 시험과 검사를 다시 돌려 기록의 숫자와 같다고 확인했다. 진짜 CLI 로 돌린 세 번은 다시 확인하지 않았다.

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| 서브에이전트 | `src/windows-cli-check.ts` `lookUpCli` | yarn 4 는 `node_modules` 를 만들지 않아(PnP) `tsx` 를 찾지 못하고 CLI 확인에서 멈춘다. 고치기 전에는 기존 DB 방식이 `.env` 생성까지 갔다 | 적합, 반영하지 않음. PR 확인에서 알린다 | 검토가 yarn 4.19.0 으로 재현했고 직접 다시 돌리지는 않았다. 그 앱은 `yarn run schema` 도 `npx --no-install tsx` 에서 실패해 이 확인만 고쳐도 쓸 수 없다. pnpm 10 과 yarn 1.22.22 는 검토가 돌려 통과했다 |
| 서브에이전트 | 없을 때의 안내 문구 | `.env` 에 적으라고 하지만 이때는 `.env` 가 아직 없다 | 부적합 | 이슈가 앱과 같은 안내를 정했다. 바로 아래 나오는 Next steps 가 `.env` 를 만들고, 거기 적은 경로는 직접 실행할 때 쓰인다. WINDOWS_SETUP 4번에도 적혀 있다 |
| 서브에이전트 | `src/windows-cli-check.ts` 의 `findAppCli`, `appDir` | 용어집이 피하라는 App 을 이름에 썼다. 다른 코드는 `targetDir` 로 부른다 | 적합, 고침 | `lookUpCli`, `targetDir` 로 바꿨다 |

반영한 뒤 다시 돌린 것: `scripts/check.sh`, `scripts/check.sh templates` 통과, `windows-auto-run-cli` 12 통과, 건너뜀 0.
앞 항목 FIX 3 의 "확인하지 못함: pnpm 과 yarn"은 위의 결과로 바로잡는다.

### 2027-01-01 19:01 after 1. 뒤에 바뀐 것의 확인

뒤에 바뀐 것의 확인: Claude Code 서브에이전트(새 컨텍스트), Claude Opus 5.6(`claude-opus-5-6`). `e1d90cd` 뒤의 `aee6de7` 을 봤다. 지적 없음. 걸린 시간은 알림에 나오지 않았다.
바로잡음: 앞 항목의 검토는 7분 47초 걸렸다(알림의 467093ms). 바뀐 문서는 README 둘, WINDOWS_SETUP 둘, `docs/windows-platform-spec.md` 로 다섯이다.

### 2027-01-01 19:02 after 2. 커밋 · 푸시 · PR

PR: https://github.com/timonPark/database-chat/pull/411 (`risk:low`. 근거: 파급 범위 하나, Claude · Codex 조합 10개의 Windows 자동 실행).

### 2027-01-01 19:05 after 3. PR 확인

CI(`check`) 통과, `MERGEABLE`. 바뀐 터미널 화면을 새 창으로 먼저 보였다. 진짜 `dist/index.js` 에 키를 자동으로 입력했다.
- claude: PATH 에 없고 표준 설치 위치에만 있을 때 `.env` 까지 만들어짐, 어디에도 없을 때 `.env` 를 만들지 않고 멈춤. codex: 표준 설치 위치에만 있을 때 `.env` 까지 만들어짐
- 세 번 띄웠다. 첫 창은 경우 둘을 `-File` 로 넘겨 하나로 읽혀, 제목이 틀리고 한 경우만 돌았다. 지우고 다시 보였다
- 창은 모두 맨 앞에 있었고 30초 뒤 닫혔다. 캡처가 화면 배율을 몰라 왼쪽 위 1280×800 만 찍혀, 결과 줄을 캡처로 보지는 못했다. 남은 프로세스 0개
알린 범위 밖 문제: 없음. yarn 4 에서 멈추는 것은 반영하지 않은 지적으로 알렸다.
단계가 끝나지 않음.

### 2027-01-01 19:21 after 3. PR 확인

사용자: "이거 시연 필요한가요?" → 더 필요하지 않다고 답했다. 이미 보였고, 바뀐 것은 터미널의 몇 줄이다. 머지 승인은 아니어서 멈춰 있는다.
단계가 끝나지 않음.

### 2027-01-01 19:21 after 4. 추가 작업 또는 머지

사용자: "네 머지하세요" → 머지 승인. 리뷰와 댓글은 `gh pr view 411 --json state,reviews,comments` 로 봤다.

### 2027-01-01 19:24 after 5. 회고

겪은 일:
- 중단: PR 확인 대기: 올리지 않음, 정해진 멈춤
- 사용자: "이거 시연 필요한가요?": 올리지 않음, 아래
- 검토 지적(yarn 4 에서 CLI 확인이 멈춤): 반영하지 않음. PR 확인에서 알림
- 검토 지적(없을 때의 안내가 아직 없는 `.env` 를 말함): 올리지 않음, 부적합
- 시험 출력을 `head -30` 으로 잘라 합계를 보지 못하고 다시 돌림: 실수 문제집 항목 172
- 로그 폴더를 만드는 명령을 첫 묶음에만 이어 두어 시험 둘이 돌지 않아 다시 돌림: 실수 문제집 항목 173
- 완료 알림을 보기 전에 검토의 걸린 시간을 모른다고 두 번 적음: 이 이슈에서 고침(둘째 확인은 2분 52초, 알림의 171646ms), 실수 문제집 항목 174
- 시연 창에 인자를 연습과 다른 방법으로 넘겨 제목이 틀린 창을 보이고 다시 띄움: 실수 문제집 항목 175
- 시연 창의 사진이 화면 배율 때문에 왼쪽 위만 찍혀 결과 줄을 보지 못함: 제안 1, 실수 문제집 항목 176
- Docker 로 만든 앱의 상세 문서가 16개 중 6개: 올리지 않음, #407 이 다룬다. PR 확인에서 알림

제안:
1. 도구: 터미널 창을 시연하고 사진으로 확인할 때, 화면 크기를 읽기 전에 배율을 아는 프로그램으로 바꾸라고 문서에 적는다
   - 겪은 일: after 3 에서 1920×1200 화면을 1280×800 으로 읽어 결과 줄이 찍히지 않았고, 결과가 화면 안에 있는지 확인하지 못했다
   - 고칠 곳: `docs/windows-platform-spec.md` 12절의 시연 줄에 "사진으로 결과를 확인할 때는 화면 크기를 읽기 전에 `SetProcessDPIAware()` 를 부른다. 부르지 않으면 배율이 있는 화면의 왼쪽 위만 찍힌다"를 더한다
   - 이미 막는가: 아니다. 그 줄은 창이 맨 앞인지만 정하고, 문서에 배율이라는 말이 없다
   - 환경 탓인가: 그렇다. 그 줄대로 창을 띄우고 찍어도 생긴다. #70 회고는 연습하지 않은 내 실수로 걸렀지만, 다시 생겼고 해결법이 문서에 없다
   - 되풀이되는가: 그렇다. 실수 문제집 항목 166
   - 적절: 반박을 버텼다. 이 PC 에서 `SetProcessDPIAware()` 를 먼저 부르면 1920×1200, 부르지 않거나 크기를 읽은 뒤에 부르면 1280×800 으로 읽힌다. 비용은 필요할 때만 읽는 문서의 한 문장이다. 피해가 작아 심각도는 낮다

올리지 않는 것:
- "이거 시연 필요한가요?": 바로잡음이나 다르게 해 달라는 말이 아닌 질문이고 한 번에 답했다
- 잘린 출력, 로그 폴더, 걸린 시간, 다른 방법의 연습: 내 실수다. 걸린 시간은 code-review.md "기록"이 이미 정한다

실수 문제집에서 찾은 낱말: 배율·DPI·캡처(166), head·tail·잘려(120), 걸린 시간(154), 인자를 잘못·쉼표(없음), 로그 폴더·mkdir(없음).

### 2027-01-01 19:24 after 6. 최종 기록

결과: Windows 에서 프로젝트를 만들 때의 자동 실행이 만들어진 앱과 같은 곳(환경변수, PATH, 표준 설치 위치)에서 Claude 와 Codex 의 CLI 를 찾는다. 어디에도 없으면 멈추고 앱과 같은 설치 방법을 알린다. PR #411 을 `7da057216cc1b0dee71d7624c0900e40aa980941` 로 머지했다.
확인하지 못함: Mac 에서의 실행, codex 의 Docker 방식. yarn 4 에서는 이 단계에서 멈춘다.
