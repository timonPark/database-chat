# #72 [Windows] LLM CLI 탐색 로직에 Windows 경로 후보 추가 (claude / agy / codex)

| 항목 | 값 |
|---|---|
| 이슈 | https://github.com/timonPark/database-chat/issues/72 |
| 브랜치 | issue/72-windows-cli-lookup |
| 이슈 카테고리 | FEAT |
| 시작 시간 | 2026-12-25 13:04 |
| 완료 시간 | 2026-12-25 14:13 |
| PR | https://github.com/timonPark/database-chat/pull/351 |

## 중단

| 중단 시간 | 중단 사유 | 재개 시간 |
|---|---|---|
| 2026-12-25 13:06 | 브레인스토밍 질문의 답 대기 (CLAUDE_CLI_PATH, 채팅 화면 문구) | 2026-12-25 13:11 |
| 2026-12-25 14:09 | PR 확인 대기 (#351, 이슈를 닫을지) | 2026-12-25 14:11 |

## 이력

### 2026-12-25 13:06 before 1. 이슈 식별자 받기

72번. `.claude/issue-briefs/issue-72.md` 로 넘겨받았다. 사용자가 이 PC(Windows)에서 Windows 부분만 하라고 정했다고 적혀 있다.

### 2026-12-25 13:06 before 2. 이슈 읽기

OPEN, 라벨 `platform:windows`(공통코드 라벨 없음), 막는 이슈 없음, 댓글 없음, 마일스톤 없음. 부모는 본문의 에픽 #2(OPEN).

### 2026-12-25 13:06 before 3. 브랜치 생성

`origin/main`(5502e2f)에서 `issue/72-windows-cli-lookup` 을 만들었다. 원래 폴더는 `C:/Project/database-chat`(main).

### 2026-12-25 13:06 before 4. worktree 로 들어가기

준비 명령이 성공했고 `git status --short` 에 아무것도 나오지 않았다.

### 2026-12-25 13:06 before 5. 이슈 기록 생성 · 진행 표시

이 파일을 만들었다. 처음에 이슈 주소의 저장소 이름을 틀리게 적어, 커밋하기 전에 지우고 다시 만들었다. GitHub 프로젝트가 `없음` 이라 진행 표시는 건너뛴다.

### 2026-12-25 13:06 before 6. 브레인스토밍

- 되짚기: Windows 앱은 PATH 에 있는 CLI 만 찾는다. 설치했지만 PATH 에 없으면(설치한 뒤 터미널을 다시 열지 않은 때 포함) "설치되어 있지 않습니다"라고만 나온다. 이슈 본문의 `.sh` 는 Windows 템플릿에 없고 `.ts` 만 있다.
- 지금 코드(`grep`, 함수 본문의 md5 비교): 탐색 함수가 파일 33곳에 복사돼 있다(`server.ts` 15, `generate-schema.ts` 15 가운데 모두, MongoDB 의 `generate-erd.ts`·`generate-index.ts` 는 provider 마다 하나씩).
- 이슈와 브리프에 없던 것:
  - `generate-schema.ts` 15개는 `.env` 를 읽지 않아, `.env` 에 적은 `CODEX_CLI_PATH`·`AGY_CLI_PATH` 가 스키마 생성에서는 듣지 않는다.
  - Claude 의 `generate-schema.ts` 5개에 금지된 `process.platform` 분기가 있다.
  - Gemini `install.bat` 의 `https://antigravity.dev` 는 2026-12-25 에 받아 보니 nginx 기본 화면이다. 공식 안내는 `https://antigravity.google/docs/cli/install`.
- 표준 설치 위치(공식 문서와 공식 설치 스크립트를 받아 읽음. 실행하지 않음):
  - claude: 설치 스크립트 `%USERPROFILE%\.local\bin\claude.exe`(code.claude.com 의 troubleshoot-install), WinGet `Anthropic.ClaudeCode`(portable), npm `%APPDATA%\npm\claude.cmd`
  - codex: 설치 스크립트 `%LOCALAPPDATA%\Programs\OpenAI\Codex\bin\codex.exe`(chatgpt.com/codex/install.ps1), WinGet `OpenAI.Codex`(zip 안의 portable, 별칭 `codex`), npm `%APPDATA%\npm\codex.cmd`
  - agy: 설치 스크립트 `%LOCALAPPDATA%\agy\bin\agy.exe`(antigravity.google/cli/install.ps1), WinGet `Google.AntigravityCLI`(portable)
- 여쭐 것: Windows Claude 에 `CLAUDE_CLI_PATH` 를 둘지(#213 의 답을 미리 정한다), 채팅 화면의 못 찾음 문구.

단계가 끝나지 않음.

### 2026-12-25 13:06 before 6. 브레인스토밍

바로잡음: 앞 항목의 "파일 33곳"은 세지 않고 적은 틀린 수다. `grep -rlE` 로 세면 36곳이다(`server.ts` 15, `generate-schema.ts` 15, `generate-erd.ts` 3, `generate-index.ts` 3).

단계가 끝나지 않음.

### 2026-12-25 13:11 before 6. 브레인스토밍

- 사용자 답(2026-12-25): 둘 다 추천대로("네"). ① Windows Claude 앱의 `.env` 에 `CLAUDE_CLI_PATH`(선택)를 둔다. #213 의 이 부분을 Windows 에서는 먼저 정한 것이다. ② 채팅 화면의 못 찾음 문구를 "찾지 못했습니다 + PowerShell 설치 명령 + 로그인 + 이미 설치했다면 .env 경로"로 바꾼다.
- 만들 것:
  - `scripts/find-cli.ts` 하나를 Windows 템플릿 15개에 같은 내용으로 둔다. `.env` 의 경로 → PATH → 표준 설치 위치 순서로 찾고, 못 찾았을 때의 문구도 여기에 둔다. 36곳의 복사본은 지우고 이것을 부른다.
  - `generate-schema.ts` 에서도 `.env` 의 경로 설정이 듣게 한다(그 변수만 읽고 DB 자격증명은 환경변수로 올리지 않는다).
  - `install.bat` 15개의 설치 안내와 틀린 주소, `.env.example` 의 경로 예시, `docs/windows-platform-spec.md` 와 `1. llm_provider/` 의 관련 설명.
- 만들지 않을 것: Mac·Linux 경로와 `.sh`, `src/index.ts`(#71), 공용 폴더(#312), README(#76), 기본 모델 바꾸기, 로그인 확인.
- 정한 것:
  - PATH 는 `where` 를 부르지 않고 폴더를 차례로 본다. 터미널에서 이름을 쳤을 때와 같은 것이 잡힌다. 지금은 `.cmd` 를 모두 `.exe` 보다 먼저 봐서, 둘 다 있으면 터미널과 다른 것이 실행될 수 있다.
  - `.cmd` 래퍼는 `%*` 앞에 적힌 파일을 꺼내 실행한다. 세 CLI 가 같은 방법을 쓴다. `.js` 면 지금의 node 로 실행한다.
  - agy 의 경로를 질문마다 `--version` 으로 확인하던 것은 파일이 있는지만 보는 것으로 바꾼다.
  - 버린 대안: provider 마다 다른 파일 셋(같은 코드가 세 벌이 되고 #312 에서 한 벌로 줄이기 어렵다).
- 완료 기준:
  1. 표준 설치 위치에만 있고 PATH 에 없는 CLI 를 세 provider 모두 환경변수 없이 찾는다.
  2. `.env` 의 경로 설정이 서버와 스키마 생성에서 모두 PATH 보다 먼저 쓰인다.
  3. 어디에도 없으면 채팅, 스키마·ERD 생성, `install.bat` 이 설치 방법을 알려 준다.
  4. 지금 되던 설치(이 PC 의 WinGet claude, npm codex, 설치 스크립트 agy)로 채팅이 그대로 된다.
- 확인 수단: 1~3 은 가짜 폴더와 실행 파일로 하는 테스트, 1·4 는 이 PC 의 진짜 CLI 를 PATH 에서 뺀 시험 프로세스와 뺴지 않은 프로세스로 채팅까지. npm 의 claude, 설치 스크립트의 claude·codex, WinGet 의 codex·agy 는 이 PC 에 없어 위치만 문서로 확인하고 가짜로 시험한다. 진짜 DB 는 `.env` 에 넣을 비밀번호가 저장소 폴더에 있는지 보고 정한다.
- 카테고리: `FEAT`. 새로 찾는 위치와 새 설정이 생긴다.

### 2026-12-25 13:11 before 7. 이슈 카테고리 확정

`FEAT`. 이슈에 공통코드 라벨이 없어서 붙였다. 표준 위치 탐색과 `CLAUDE_CLI_PATH` 가 새 동작이다.

### 2026-12-25 13:11 before 8. 과거 기록 확인

`grep` 으로 `CLI_PATH`, `resolveClaudeBin`, `resolveAgy`, `resolveCodex`, `FEAT` 를 찾았다.
- `0309-gemini-agy-login.md`: `agy` 설치 안내의 공식 주소와 `install.bat` 의 `.env` 읽기. 안내 문구의 본보기로 쓴다.
- `0331-install-bat.md`, `0073-line-endings.md`: `.bat` 의 CRLF 와 한글 줄 규칙. `install.bat` 을 고칠 때 따른다.
- `0308-windows-mongo-sensitive.md`: 가짜 CLI 를 서버 안에서 바꿔치기하는 방법. 이 테스트가 `claude`, `agy` 라는 이름으로 끝나는 명령을 가로채므로 바꾼 뒤에도 통과하는지 본다.

### 2026-12-25 13:11 before 9. 플랜 작성

1. `scripts/tests/find-cli.test.mjs` 를 먼저 쓰고 실패를 본다. 확인: 실패 출력.
2. `scripts/find-cli.ts` 를 쓴다. 확인: 위 테스트 통과.
3. 36곳의 복사본을 지우고 부르게 바꾼다. 확인: 옛 이름 `grep` 0건, 템플릿 타입 검사, 안 쓰는 import 0건.
4. `install.bat`, `.env.example` 을 고친다. 확인: `windows-bat.test.mjs`(문구를 먼저 바꿔 실패를 본다).
5. 있던 Windows 테스트를 모두 돌린다.
6. 문서: `docs/windows-platform-spec.md`, `1. llm_provider/*/env.md`, `TROUBLESHOOTING.md`.
7. 실제 확인: 새로 스캐폴드한 앱에서 진짜 claude, codex, agy 로 채팅한다. PATH 에서 뺀 상태와 빼지 않은 상태 모두.

### 2026-12-25 13:29 FEAT 3. 실제 확인

Mac 의 DB(10.1.203.224)에 연결되지 않아 흉내 DB 로 준비하던 중에 사용자가 새 주소를 알려 주었다.

사용자: 192.168.0.100

단계가 끝나지 않음.

### 2026-12-25 13:34 FEAT 1. TDD

- 실패를 먼저 봤다: `find-cli.test.mjs` 는 모듈이 없어 통과 0, 실패 16, 취소 34(50개). 모듈을 쓴 뒤 34 통과, 템플릿을 보는 16개 실패. 복사본을 바꾼 뒤 50개 모두 통과.
- `windows-bat.test.mjs` 는 "LLM CLI 가 없으면" 15개의 문구를 먼저 바꿔 15개 모두 실패하는 것을 보고 `install.bat` 을 고쳤다. 105개 모두 통과.
- 36곳의 복사본을 `scripts/find-cli.ts` 호출로 바꿨다. `.ts` 36개는 227줄 더하고 996줄 뺐다(새 파일은 세지 않음).
- Claude 의 `generate-schema.ts` 에 있던 `process.platform` 분기는 복사본과 함께 없어졌다.
- 하면서 안 것: dotenv 는 큰따옴표 안의 `\n` 을 줄바꿈으로 바꿔 `"C:\...\npm\codex.cmd"` 를 망가뜨린다(직접 돌려 확인). `.env.example` 과 스펙에 "따옴표 없이"라고 적었다.
- 문서: `docs/windows-platform-spec.md`(§0, §1, §5, §8), `1. llm_provider/*/env.md`, `TROUBLESHOOTING.md`, `WINDOWS_SETUP` 두 벌의 codex 경로 설명 한 줄, `src/index.ts` 의 주석에 있던 옛 이름.

### 2026-12-25 13:34 FEAT 2. 테스트·검사 통과

2026-12-25 이 PC 에서 돌림. 건너뛴 테스트 없음.
- `scripts/check.sh`: 통과(Windows 라 첫 질문과 실행 권한은 확인하지 못함). `scripts/check.sh templates`: Windows 템플릿 15개 타입 검사 통과.
- `find-cli` 50, `windows-bat` 105, `windows-mongo-sensitive-fields` 27, `select-into` 186, `mysql-file-write` 39, `gemini-install`+`line-endings` 24. 모두 통과.
- `windows-mysql-auth` 는 이 PC 에 MySQL zip 이 없어 돌리지 않았다. 접속 코드는 바꾸지 않았다.

### 2026-12-25 13:38 FEAT 3. 실제 확인

2026-12-25 이 PC(Windows 11, Node v26.15.0). 스캐폴더로 새로 만든 `claude`·`codex`·`gemini-postgresql` 앱, 진짜 CLI, 사용자가 알려 준 주소의 PostgreSQL(dvdrental, 저장소 Docker 설정의 시험용 계정, `default_transaction_read_only=on`)로 돌렸다. 처음에 계정 이름을 저장소 값을 보기 전에 `postgres` 로 잘못 넣어 인증이 한 번 실패했고, 저장소의 `dbuser` 로 고쳤다.

채팅 "영화 제목 3개만 보여줘":

| 상황 | claude | codex | agy |
|---|---|---|---|
| 고치기 전, PATH 에 CLI 없음 | 설치되어 있지 않습니다 | 설치되어 있지 않습니다 | 설치되어 있지 않습니다 |
| 고친 뒤, 평소 PATH | 3건 | 20건 | 3건 |
| 고친 뒤, PATH 에 CLI 없음 | 3건 | 20건 | 3건 |
| 고친 뒤, 표준 위치에도 없고 `.env` 에 경로 | 3건 | 20건 | 3건 |
| 고친 뒤, 어디에도 없음 | 새 안내 문구 | 새 안내 문구 | 새 안내 문구 |

- codex 의 20건은 고치기 전 서버도 같다(평소 PATH 에서 20건).
- 스키마 생성: PATH 에 CLI 가 없는 상태에서 claude 전체 15개, codex 와 agy 는 `film` 하나를 만들었다. codex 는 표준 위치에도 없을 때 `.env` 에 경로가 없으면 새 안내로 끝나고(종료 코드 1), 있으면 만들었다.
- `docs/test-cases/run-cases.mjs --db postgresql`: PATH 에 CLI 가 없는 상태에서 세 앱 모두 26개 통과, REVIEW 0, FAIL 0. codex 와 agy 는 claude 가 만든 스키마 인덱스를 썼다.
- agy 는 기본 모델 `gemini-3.8-flash-medium` 을 이 PC 의 `agy` 가 몰라 `gemini-4-carbon-low` 로 바꿔 돌렸다.
- 확인하지 못함: 설치 스크립트의 claude·codex, npm 의 claude, WinGet 의 codex·agy 는 설치해 보지 않았다(가짜 파일로만 시험). 진짜 CLI 로 돌린 DB 는 PostgreSQL 뿐이다.
- 사용자의 DB 에는 쓰지 않았다.

### 2026-12-25 13:42 after 1. 테스트·검사와 검토

사용자가 검토를 기다리는 동안 시연을 부탁해, 평소 Chrome 의 새 창에 Claude 앱 셋(고치기 전 / 고친 뒤 / 어디에도 없음)을 나란히 띄워 보였다. 사용자: 네 확인했어요. 창과 서버는 닫았다. PR 을 머지하라는 승인은 아니다(아직 PR 이 없다).

단계가 끝나지 않음.

### 2026-12-25 13:52 after 1. 검토

- 도구: Claude Code 서브에이전트(새 컨텍스트), Claude Opus 5.6(`claude-opus-5-6`), 8분 14초. 검토한 커밋 `1eedf7e`. 지적 5건.

### 2026-12-25 13:52 after 1. 리뷰 검증과 반영

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| 서브에이전트 | `find-cli.ts` `wrappedFile` | 이름만 같은 다른 프로그램의 `.cmd` 래퍼가 PATH 앞에 있으면 그것을 실행한다(예전 코드는 건너뜀) | 적합, 고침 | 테스트로 재현: claude·codex·agy 셋 다 실패를 본 뒤 고침 |
| 서브에이전트 | `find-cli.ts` codex 의 위치 | WinGet 이 `Links` 를 못 만들면 codex 를 못 찾는다. `Packages` 안의 파일 이름이 다르다 | 적합, 고침 | winget-pkgs 의 `OpenAI.Codex` 0.180.0 매니페스트에서 이름 둘을 확인. 테스트 2개의 실패를 본 뒤 후보에 넣고 스펙에 적음. 진짜로 설치해 보지는 않음 |
| 서브에이전트 | `find-cli.ts` 경로 변수 | 상대 경로를 적으면 다른 폴더에서 CLI 를 띄우는 서버가 못 찾는다 | 적합, 고침 | 테스트로 재현: 셋 다 실패를 본 뒤 `path.resolve` 로 고침 |
| 서브에이전트 | 이 기록의 FEAT 1 | `.ts` 36개의 줄 수가 다르다 | 적합, 여기서 바로잡음 | `git diff --numstat --merge-base origin/main`(`find-cli.ts` 제외): 36개, 231줄 더하고 1000줄 뺌. 앞의 "227줄, 996줄"은 틀림 |
| 서브에이전트 | #312 | 새 공통 파일 `find-cli.ts` 가 #312 의 "만들 것"에 없다 | 사실, 범위 밖 | PR 확인에서 알린다 |

더한 테스트 9개 가운데 8개는 고치기 전에 실패하는 것을 봤다. 처음부터 통과한 "claude: npm 의 예전 판(cli.js)도 찾는다"는 구현에서 `cli.js` 를 잠시 빼서 실패를 보고, 복사해 둔 파일로 되돌렸다(`cmp` 같음).

반영한 뒤 다시 돌린 것(2026-12-25, 건너뛴 테스트 없음):
- `scripts/check.sh` 통과, `scripts/check.sh templates` 통과. `find-cli` 59, `windows-bat` 105, `windows-mongo-sensitive-fields` 27, `select-into` 186, `mysql-file-write` 39, `gemini-install` 21, `line-endings` 3 모두 통과.
- 진짜 CLI 채팅: 평소 PATH, PATH 에 없음, `.env` 경로 세 상황에서 claude·codex·agy 모두 조회됨. 어디에도 없으면 셋 다 새 안내. codex 의 건수는 돌릴 때마다 다르다(20건 또는 3건).
- codex 스키마 생성: `.env` 에 경로가 없으면 안내와 종료 코드 1, 있으면 생성됨.

### 2026-12-25 13:56 after 1. 반영 뒤 테스트 케이스

`docs/test-cases/run-cases.mjs --db postgresql` 을 고친 `find-cli.ts` 로 다시 돌림(2026-12-25, PATH 에 CLI 없음): claude, codex, agy 앱 모두 26개 통과, REVIEW 0, FAIL 0.

### 2026-12-25 14:04 after 1. 뒤에 바뀐 것의 확인 1

- 도구: Claude Code 서브에이전트(새 컨텍스트), Claude Opus 5.6(`claude-opus-5-6`), 3분 24초. `1eedf7e` 뒤의 변경(`f415584`)을 봄. 앞의 반영은 모두 고쳐졌다고 확인. 지적 2건.

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| 서브에이전트 | `find-cli.ts` `wrapped` | `codex-x86_64-pc-windows-msvc.exe` 처럼 이름에 플랫폼이나 버전이 붙은 파일의 래퍼를 거른다 | 적합, 고침 | 테스트 3개(claude·codex·agy)의 실패를 본 뒤, CLI 이름으로 시작하는 `.exe` 를 받게 고침 |
| 서브에이전트 | `find-cli.test.mjs` | `.env` 에 큰따옴표로 경로를 적어, 임시 폴더 이름이 `r` 이나 `n` 으로 시작하면 실패한다 | 적합, 고침 | 따옴표를 뺐다. `TEMP` 를 `...\review2` 로 두고 62개 통과. 고치기 전의 실패 3개는 서브에이전트가 봤고 직접 다시 보지는 않음 |

고친 뒤 다시 돌린 것(2026-12-25, 건너뛴 테스트 없음): `scripts/check.sh` 통과, `scripts/check.sh templates` 15개 통과. `find-cli` 62, `windows-bat` 105, `windows-mongo-sensitive-fields` 27, `select-into` 186, `mysql-file-write` 39, `gemini-install` 21, `line-endings` 3 모두 통과. 진짜 CLI 채팅은 claude·codex·agy 모두 평소 PATH, PATH 에 없음, `.env` 경로에서 조회되고, 어디에도 없으면 새 안내가 나옴.

### 2026-12-25 14:08 after 1. 마지막 테스트 케이스

`docs/test-cases/run-cases.mjs --db postgresql` 을 최종 `find-cli.ts` 로 다시 돌림(2026-12-25, PATH 에 CLI 없음): claude, codex, agy 앱 모두 26개 통과, REVIEW 0, FAIL 0.

- 사용자: 아직도 안했어?

### 2026-12-25 14:09 after 2. 커밋 · 푸시 · PR

- PR: https://github.com/timonPark/database-chat/pull/351 (`risk:medium`: 파급 범위, 민감도)
- CI `check` 통과(8초, `gh pr checks 351 --watch`). `MERGEABLE`.

### 2026-12-25 14:09 after 1. 뒤에 바뀐 것의 확인 2

- 도구: Claude Code 서브에이전트(새 컨텍스트), Claude Opus 5.6(`claude-opus-5-6`). `f415584` 뒤의 변경을 봄. 고칠 지적 없음. 낮음 1건은 앞 항목의 문구로, codex 는 `.exe` 뿐 아니라 `.js` 도 함께 넓어졌다는 것(여기 적어 바로잡음).
- 알아 둘 것: `claude-code-router.exe` 처럼 CLI 이름으로 시작하는 다른 프로그램의 `claude.cmd` 래퍼는 받아들인다. 경로 변수로 피할 수 있다.
- 앞 항목에서 직접 보지 않았다고 적은 `TEMP` 실패 3개를 이 확인이 다시 재현했다.

### 2026-12-25 14:09 after 3. PR 확인

PR #351 의 확인을 부탁하고 멈춤. 함께 알린 것: #312 의 "만들 것"에 `find-cli.ts` 가 없음(범위 밖), 남은 Mac·Linux 조건을 두고 이슈를 닫을지.

### 2026-12-25 14:11 after 4. 머지

사용자: 네 머지하세요. (PR #351 머지, 이슈 #72 닫기, 이슈 #312 의 목록에 `find-cli.ts` 추가를 한 질문으로 여쭌 답)

### 2026-12-25 14:13 after 5. 회고

겪은 일:
- 브레인스토밍 답 대기, PR 확인 대기로 멈춤: 올리지 않음, 정해진 멈춤
- 사용자: 192.168.0.100 (시험 DB 의 주소가 바뀌어 여쭘): 올리지 않음, 주소는 바뀔 수 있는 값이고 메모에 새 주소를 적음
- 사용자: 아직도 안했어? (시연 뒤 PR 까지 검토 반영과 재확인이 이어짐): 올리지 않음, 아래
- 마지막 확인이 끝나기 전에 푸시하고 PR 을 만듦: 올리지 않음, 아래
- 고쳐서 다시 돌린 명령: DB 접속을 `postgres` 로 해 보고 실패해 `dbuser` 로 다시 돌림: 실수 문제집 항목 68
- 이슈 주소의 저장소 이름을 틀리게 적어 기록을 다시 만듦: 실수 문제집 항목 69
- 세지 않은 "33곳"과 오래된 줄 수 "227줄, 996줄"을 기록에 적음: 이 이슈에서 고침, 실수 문제집 항목 70
- 래퍼 안의 파일 이름을 보던 조건을 없애 다른 프로그램의 래퍼를 받음: 이 이슈에서 고침, 실수 문제집 항목 71
- 그것을 고치면서 이름에 플랫폼이 붙은 파일을 거르게 됨: 이 이슈에서 고침, 실수 문제집 항목 72
- WinGet 의 codex 파일 이름, 상대 경로, 임시 폴더 이름에 따라 실패하는 테스트: 이 이슈에서 고침
- before 1~6 이 모두 13:06, FEAT 1 과 2 가 모두 13:34: 올리지 않음, 내 실수. 실수 문제집 항목 73
- 검토 지적 #312: PR 확인에서 알림 (사용자의 답대로 그 이슈의 목록에 더함)

제안: 없음

올리지 않는 것:
- 아직도 안했어?: 그때 돌던 것은 문서와 `CLAUDE.md` 가 정한 검토와 테스트 케이스였다. 순서를 바꿔 줄일 수 있는 것은 마지막 확인의 1분 남짓뿐이다
- 확인 전에 PR 을 만듦: 그 확인이 찾은 것은 고치지 않고 알리기만 하므로 결과가 PR 을 바꾸지 않는다. PR 확인은 그 결과를 받은 뒤에 부탁했다
- 나머지 실수: 이미 규칙이 있거나(추측하지 않기, 세어서 적기, 단계마다 기록) 이 이슈의 테스트가 막는다

실수 문제집의 제목에서 찾은 것: "확인하지 않고"(10, 21, 24, 29, 30, 39, 47), "세지 않고"(20), "새 오류"(38, 56), "기록을 몰아"(11 부터 66 까지 되풀이). 항목 71 과 같은 실수는 없다.

### 2026-12-25 14:13 after 6. 최종 기록

결과: Windows 앱 15개가 claude, codex, agy 를 `.env` 의 경로 → PATH → 표준 설치 위치 순서로 찾고, 없으면 설치 명령과 `.env` 설정 방법을 알려 준다. PR #351 을 `c04e7d898e1906983b611d1a53c837360bfb7c56` 로 머지했다. 이슈의 Mac·Linux 경로와 `.sh` 는 이번 범위가 아니며, 사용자의 답대로 이슈를 닫는다.
확인하지 못함: 설치 스크립트의 claude·codex, npm 의 claude, WinGet 의 codex·agy 를 진짜로 설치한 PC, PostgreSQL 이 아닌 DB 의 앱에서 진짜 CLI 로 하는 채팅.
