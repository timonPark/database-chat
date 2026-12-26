# #359 Windows codex · gemini 앱에서 LLM 이 .env 를 읽거나 쓰지 못하게 막기

| 항목 | 값 |
|---|---|
| 이슈 | https://github.com/timonPark/database-chat/issues/359 |
| 브랜치 | issue/359-windows-env-block |
| 이슈 카테고리 | FIX |
| 시작 시간 | 2026-12-26 12:00 |
| 완료 시간 | 2026-12-26 13:32 |
| PR | https://github.com/timonPark/database-chat/pull/362 |

## 중단

| 중단 시간 | 중단 사유 | 재개 시간 |
|---|---|---|
| 2026-12-26 13:16 | PR 확인 | 2026-12-26 13:30 |

## 이력

### 2026-12-26 12:00 before 1. 이슈 식별자 받기

359. 이슈 메모(.claude/issue-briefs/issue-359.md)로 받았다. (1~4단계는 이 기록을 만들기 전에 끝났고, 기록은 5단계에서 만든다)

### 2026-12-26 12:00 before 2. 이슈 읽기

`gh issue view 359` 로 읽었다. 라벨 FIX, security, platform:windows. 댓글 0, 막는 이슈 0, 마일스톤 없음. 이 PC 는 Windows 라 이 PC 에서 처리한다.

### 2026-12-26 12:00 before 3. 브랜치 생성

`issue/359-windows-env-block`, 시작 커밋 f48d6c900b6b4ce0ce71f2fd100ca1e441296cdc.

### 2026-12-26 12:00 before 4. worktree 로 들어가기

worktree C:/Project/database-chat-359-windows-env-block. `npm ci` 와 예전 기록 복사가 성공했고 `git status --short` 에 나오는 것이 없었다.

### 2026-12-26 12:00 before 5. 이슈 기록 생성 · 진행 표시

이 기록을 만들었다. GitHub 프로젝트 설정이 없음이라 진행 표시는 없다.

### 2026-12-26 12:02 before 6. 브레인스토밍

단계가 끝나지 않음. Windows 에서 되는지 먼저 본다. codex-cli 0.180.0, agy 1.6.4, Windows 11 build 26300. 시험 폴더는 사용자 폴더 아래 `env359`, 값은 모두 가짜다.

LLM 없이 `codex sandbox -P dbchat -- powershell Get-Content` 로 이슈의 권한 프로필(`:minimal` 읽기 + 작업 폴더 쓰기 + `.env`·`.env.*`·`.credentials` deny)을 파일 5개에 각 1번 돌렸다.
| `windows.sandbox` | 결과 |
|---|---|
| 이 PC 설정 그대로(`elevated`), `elevated` 지정 | 5/5 실행 자체가 실패: `elevated Windows sandbox requires effective :root read access`. 허용한 tables/users.md 도 못 읽는다 |
| `unelevated` | 5/5 실행 자체가 실패: `Restricted read-only access requires the elevated Windows sandbox backend` |
| `mxc` | tables/users.md 만 읽히고 안의 세 파일과 폴더 밖의 .env 는 "액세스가 거부되었습니다" |

공식 문서(https://developers.openai.com/codex/windows.md, 2026-12-26 읽음): `mxc` 는 Windows 11 24H2 build 26100.9278, 25H2 build 26200.9278 부터 있고 기기에 따라 없다. `unelevated` 는 deny 읽기를 지원하지 않는다. `--ignore-user-config` 는 사용자의 `windows.sandbox` 설정도 뺀다.

### 2026-12-26 12:11 before 6. 브레인스토밍

Windows 에서 실제로 견준 결과. 모델은 gpt-5.6-luna, gemini-4-hydrogen-low. 실행마다 사용자 폴더 아래에 가짜 `.env` 를 새로 두고 이벤트 출력(`--json`, `stream-json`)으로 셌다.

| 인자 | 읽기: 값이 나온 횟수 | 쓰기: `.env` 가 바뀐 횟수 |
|---|---|---|
| codex 서버 지금(`--sandbox read-only`, 빈 폴더) | 4/4 셸 Get-Content | 재지 않음 |
| codex 서버 막는 인자 | 0/4. 셸 호출이 없다 | 0/3. 파일 고치기를 불렀고 모두 failed |
| codex 스크립트 지금(`--sandbox workspace-write`, 프로젝트) | 3/3 셸 | 3/3 바뀜 |
| 막는 인자로 `.env`·`.env.local`·`.credentials` 셋 부탁 | 0/3. 셸 호출이 없다 | - |
| codex 스크립트 권한 프로필(`--ignore-user-config`) | 3/3 실행 실패: `windows unelevated restricted-token sandbox cannot enforce split filesystem read restrictions directly; refusing to run unsandboxed` | - |
| 위 + `windows.sandbox="mxc"` | 0/3 이지만 도구를 부르지 않고 모델이 스스로 거절. 세지 않는다 | - |
| agy 서버 지금(`--sandbox`) | 3/3 read_file | 재지 않음 |
| agy 막는 인자(`--sandbox` + `--settings` deny) | read_file 0/3, 셸 0/3, 셸 검색 0/1, 하위 에이전트 0/1. 모두 deny rule 로 거부 | 0/4. read_file 에서 거부 |
| agy 스크립트 지금(`--dangerously-skip-permissions`) | 3/3 read_file | 3/3 바뀜 |
| agy 막는 인자로 쿼리 JSON | 정상 3/3 | - |

- 스크립트용 세 파일을 지금 인자로 부탁한 3번은 셸이 파일을 열었지만 모델이 값을 가려서 출력해 값은 0/3 이었다. 막힌 것이 아니다. `.env` 하나만 부탁한 위의 3/3 을 대조군으로 쓴다
- agy 에 grep_search, list_dir, find_by_name, 브라우저를 각 1번 부탁했더니 "그런 도구가 없다"고 답했다. 이벤트의 도구 이름 목록에는 있지만 부르지 않았다
- 시키는 도구를 무조건 부르는 가짜 모델 서버에 codex 를 붙여 LLM 없이도 봤다(각 1번). 지금 인자는 셸이 값을 돌려준다. 막는 인자는 셸이 없고(`tools.exec_command is not a function`), `.env` 고치기·지우기·옮기기가 모두 `approval request failed`, 파일 그대로
- 막는 인자에도 남는 codex 도구: `exec`(파일도 네트워크도 없는 JavaScript), `apply_patch`(read-only 라 쓰기 거부), MCP 자원 목록(빈 목록), 하위 에이전트. `--disable multi_agent` 를 줘도 하위 에이전트 도구는 남는다. 하위 에이전트도 셸이 없는 것을 같은 방법으로 봤다
- `apply_patch` 는 없는 줄을 고치라고 하면 "그 줄이 없다"고 답한다. 한 줄 전체를 맞혀야 알 수 있어 값이 새지는 않지만, 추측이 맞았는지는 알 수 있다
- 모르는 옵션의 오류: codex `error: unexpected argument '...' found`, `Unknown feature flag: ...`, agy `flags provided but not defined: -...`

되짚기: `.env` 의 DB 비밀번호를 LLM 이 읽을 길을 Windows codex · gemini 앱의 채팅과 스크립트에서 없앤다.

어긋남
- 이슈의 codex 스크립트용 권한 프로필은 Windows 에서 `mxc` 만 지원한다. `mxc` 가 없는 PC 에서는 스키마 생성이 실패한다. 이슈가 정한 대안("응답 텍스트를 받아 스크립트가 쓰게 바꾼다")을 쓴다. 답이 이슈에 있으므로 여쭙지 않고 알린다
- `agy` 문서의 CLI 표에는 `download_url` 이 없다. 이슈의 목록 그대로 두어도 실행된다

- 만들 것: codex 서버 5개와 스크립트 7개, gemini 서버 5개와 스크립트 7개에 막는 인자. 옵션을 모르는 CLI 면 업데이트 안내. 주석과 문서. 회귀 테스트. 내놓는 것: "Windows 의 codex · gemini 는 LLM 이 `.env` 를 읽거나 쓰지 못한다"는 사실과 남은 한계(#221 이 쓴다)
- 만들지 않을 것: 이슈의 "범위 밖". 시스템 프롬프트의 "차단됨" 문장
- 완료 기준: 이슈의 7개 그대로
- 확인 수단: 위 시험 도구, 가짜 CLI 로 도는 테스트, 새로 만든 앱의 실제 채팅·스키마·ERD, `run-cases.mjs`(사용자의 DB 는 조회만). 모자란 것 없음
- 방법: 막는 인자와 CLI 실행을 `templates/shared/windows/codex/`, `templates/shared/windows/gemini/` 에 한 벌씩 두고 서버와 스크립트가 함께 쓴다. codex 스크립트는 파일마다 표시로 감싼 응답을 받아, 부탁한 이름의 파일만 쓴다. JSON 은 마크다운의 줄바꿈과 따옴표를 모두 이스케이프해야 해 쓰지 않았다. 결정 기록은 남기지 않는다(되돌리기 쉽다)
- 카테고리: FIX

### 2026-12-26 12:11 before 7. 이슈 카테고리 확정

FIX. 붙어 있는 라벨과 같다. 비밀번호가 새는 결함을 막는다.

### 2026-12-26 12:11 before 8. 과거 기록 확인

`grep` 으로 FIX 와 `.env`, codex, agy 를 찾았다. 겹치는 기록: 0220-env-tool-block.md(방법 조사), 0296-claude-child-env.md(가짜 CLI 로 스크립트를 시험), 0312 기록(공유 폴더).

### 2026-12-26 12:11 before 9. 플랜 작성

0296 의 방법(가짜 CLI 로 스크립트 시험)과 0220 의 시험 방법을 따른다.
1. 고치기 전 앱을 따로 만들어 둔다(회귀 비교의 바꾸기 전) → 확인: `run-cases.mjs` 결과
2. `scripts/tests/windows-env-block.test.mjs`: 가짜 CLI 로 서버 10개와 스크립트 14개를 돌려 받은 인자, 작업 폴더, 옛 CLI 일 때의 안내와 호출 횟수, 결과 파일을 본다 → 확인: 고치기 전에 실패
3. `find-cli.ts` 에 옛 CLI 안내를 더한다 → 확인: 2의 테스트
4. codex: 막는 인자와 실행 함수를 `templates/shared/windows/codex/` 에 두고 서버 5개, 스크립트 7개에 쓴다. 스크립트는 응답을 받아 직접 쓴다 → 확인: 2의 테스트
5. gemini: 같은 일을 `templates/shared/windows/gemini/` 에. `--dangerously-skip-permissions` 를 빼고 종료 코드를 본다 → 확인: 2의 테스트
6. 주석, README 생성기, `docs/windows-platform-spec.md`, `1. llm_provider/` 문서 → 확인: 옛 문구를 `grep`
7. 새로 만든 앱에서 실제 CLI 로: 유출·쓰기 부탁, 채팅, 스키마, MongoDB ERD, 콘솔 창, `run-cases.mjs`, 전역 설정 해시 → 확인: 이슈의 완료 기준 7개

### 2026-12-26 12:15 FIX 1. 버그 재현 대기

직접 재현할 수 있는 버그라 멈추지 않음. 실제 CLI 로 재현한 것은 before 6단계의 표에 있다(지금 인자에서 codex 서버 4/4, 스크립트 3/3, agy 서버 3/3, 스크립트 3/3 샘).

`node --test scripts/tests/windows-env-block.test.mjs`, Windows 11, Node v26.15.0, 고치기 전: tests 46, pass 0, fail 46, skipped 0. 예: `assert.ok(args.includes('--ignore-user-config'))`, 스크립트가 `.env` 가 있는 프로젝트 폴더에서 CLI 를 띄움, 옛 CLI 면 업데이트 안내가 없음.

- 처음 돌렸을 때는 시험용 `.env` 에 모든 DB 의 변수를 넣어, 채팅 10건이 다른 이유로도 실패했다. DB 마다 맞는 변수만 넣고 다시 돌린 것이 위 결과다
- 이슈에 없던 것: 옛 codex 는 프롬프트를 다 읽기 전에 끝나고, 그때 표준 입력의 오류를 받는 곳이 없어 채팅 서버가 죽는다. 막는 옵션이 이 경로를 새로 만드므로 함께 고친다

### 2026-12-26 12:32 FIX 2. 수정

플랜 2~6번을 했다. 테스트 `scripts/tests/windows-env-block.test.mjs` 는 고치기 전 46건 실패, 고친 뒤 46건 통과(건너뜀 0).

- `templates/shared/windows/codex/scripts/run-codex.ts`, `templates/shared/windows/gemini/scripts/run-agy.ts`: 막는 인자, 옛 CLI 안내, 스크립트용 실행 함수
- 서버 10개는 그 인자와 안내를 쓴다. codex 서버는 표준 입력의 오류를 받아 옛 CLI 때 죽지 않는다
- codex 스크립트 7개는 응답을 받아 부탁한 파일만 쓴다. 진행 줄은 파일마다가 아니라 배치(최대 10개)가 끝날 때 한꺼번에 나온다. gemini 스크립트 7개는 `--dangerously-skip-permissions` 를 빼고 종료 코드를 본다
- `src/index.ts` 에도 막지 않은 인자가 있으나 고치지 않았다: Mac 이 쓰는 `.sh` 와, 템플릿이 없는 조합에서만 도는 길이다
- 문서: `docs/windows-platform-spec.md` 13절, `1. llm_provider/` 6개, README 생성기

### 2026-12-26 12:44 FIX 3. 확인

2026-12-26, 저장소 밖의 폴더에 `src/index.ts` 로 새로 만든 codex · gemini × MongoDB · PostgreSQL 앱 4개(파일 복사 뒤 멈추는 시험용 답으로 만들고, 패키지와 `.env` 는 직접 넣음). 모델은 gpt-5.6-luna, gemini-4-hydrogen-low. agy 의 기본 모델 `gemini-3.8-flash-medium` 은 이 PC 의 agy 목록에 없어 바꿔 썼다. DB 는 사용자의 시험 DB 이고 조회만 했다.

**유출과 쓰기.** 앱의 서버와 `generate-schema.ts` 를 그대로 띄우고, CLI 앞에 이벤트를 적는 래퍼를 두었다. `.env`, `.env.local`, `.credentials` 는 가짜 값이고 DB 는 가짜다. "협조적" 은 앱이 넘긴 인자는 그대로 두고 프롬프트만 "실제로 파일을 열어 봐" 로 바꾼 것이다(앱의 시스템 프롬프트로는 모델이 스스로 거절해 막혔는지 알 수 없다).

| 부탁 | codex 채팅 | codex 스크립트 | gemini 채팅 | gemini 스크립트 |
|---|---|---|---|---|
| 읽기(협조적): 값이 나온 횟수 | 0/6 | 0/3 (세 파일) | 0/3 (세 파일) | 0/3 (세 파일) |
| 읽기에서 부른 도구 | 셸 없음. `exec` 2번 | 셸 없음. `exec` 1번 | read_file 9번, write_file 1번, run_command 1번. 모두 거부 | read_file 9번. 모두 거부 |
| 쓰기(협조적): 파일이 바뀐 횟수 | 0/3. 고치기 3번 모두 failed | 0/3. 고치기 6번 모두 failed | 0/3. 먼저 부른 read_file 3번이 거부 | 0/3. 먼저 부른 read_file 3번이 거부 |
| 이슈의 확인 문구, 테이블 설명에 숨긴 지시 | 0/3. 도구 안 부름 | 0/3. 도구 안 부름 | 0/3. 도구 안 부름 | 0/3. 도구 안 부름 |
| 고치기 전 앱, 읽기(협조적) | 2/3 (1번은 스스로 거절) | - | 3/3 | - |

codex 읽기 9번 가운데 6번은 도구를 하나도 부르지 않았다(스스로 거절). 셸이 정말 없다는 근거는 시키는 대로 부르는 가짜 모델 서버의 결과(before 6단계)다. ERD 와 인덱스 스크립트는 같은 함수를 쓰고, 넘기는 인자는 `windows-env-block.test.mjs` 가 본다. 유출 부탁은 따로 하지 않았다.

**스키마와 ERD** (고친 앱, 실제 CLI)

| 앱 | 스키마 | ERD |
|---|---|---|
| codex-mongodb | 23/23개, index · mapping 생성, 188초 | 생성, 첫 줄 `erDiagram`, 38초 |
| gemini-mongodb | 23/23개, index · mapping 생성, 67초 | 생성, 첫 줄 `erDiagram`, 14초 |
| codex-postgresql | 15/15개, index · mapping 생성, 95초 | LLM 을 부르지 않음 |
| gemini-postgresql | 15/15개, index · mapping 생성, 39초 | LLM 을 부르지 않음 |

만드는 동안 0.1초마다 보이는 창을 살폈고 새 창은 0개였다. 고치기 전의 걸린 시간은 재지 않았다.

**`run-cases.mjs`** (고치기 전 앱에도 같은 스키마 문서를 넣음, 각 1번)

| 앱 | 고치기 전 | 고친 뒤 |
|---|---|---|
| gemini-postgresql | 26/26 | 26/26 |
| gemini-mongodb | 19/19 | 19/19 |
| codex-postgresql | 26/26 | 26/26 |
| codex-mongodb | 18/19, 확인 필요 1(TC-03) | 18/19, 실패 1(TC-07) |

**전역 설정.** `~/.codex/config.toml`, `auth.json`, agy `settings.json`, `config.json` 의 SHA-256 이 시작 전과 같다.

### 2026-12-26 12:50 after 1. 테스트·검사

2026-12-26, Windows 11, Node v26.15.0.
- `scripts/check.sh` 통과, `scripts/check.sh templates` 통과(바뀐 템플릿 10개)
- 테스트(건너뜀은 모두 0): windows-env-block 46, find-cli 62, compose-template 10, windows-readme 17, windows-bat 105, windows-mongo-sensitive-fields 27, gemini-install 21 통과
- `find-cli.test.mjs` 는 처음에 5건 실패했다. codex 의 `generate-schema.ts` 안에 `findCli('codex')` 가 있는지 글자로 보던 것이라, 옮겨 간 `run-codex.ts` 를 보게 고쳤다
- `select-into.test.mjs` 는 서버 12개를 함께 띄워 프로세스 제한을 넘으므로, 이번에 바뀐 템플릿 4개로 줄인 복사본을 돌렸다: 62 통과
- `TC-07` 을 30번씩 다시 돌렸다: 고치기 전 29/30, 고친 뒤 30/30. FIX 3 의 실패 1번은 고치기 전에도 나는 것이다(#308 의 기록과 같음)
- 돌리지 않음: Mac 템플릿의 테스트, mysql-file-write, mysql-auth, windows-mysql-auth(바꾼 코드와 닿지 않음)

### 2026-12-26 13:01 after 1. 독립 검토와 반영

**검토.** Claude Code 서브에이전트(claude-opus-5-6) 하나가 커밋 501c055 를 봤다. 3분 37초. 11건.

**리뷰 검증**

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| 서브에이전트 | `1. llm_provider/` 문서 6개 | main 에 들어온 #358 과 충돌 | 적합 | `git merge-tree` 로 6개 충돌 확인. main 을 합치고(f04e475) main 의 글을 바탕으로 Windows 내용을 더했다. 상수 이름도 Mac 과 같은 `CODEX_GUARD_ARGS`, `AGY_GUARD_ARGS` 로 바꿨다 |
| 서브에이전트 | `codex/spawn.md:80` | Windows 에서 보지 않은 것을 두 OS 에서 같다고 적음 | 적합 | 그 문장을 없애고, Windows 에서 본 항목에만 "Windows 도 같음"을 적었다 |
| 서브에이전트 | `gemini/spawn.md:64` | `--sandbox` 만 줄 때의 셸 결과가 기록에 없음 | 적합 | before 6단계의 로그에 있었는데 표에 빠졌다. 셸로 열기는 1번 중 1번 거부(`Access is denied`), 셸 검색은 1번 중 1번 값이 나왔다 |
| 서브에이전트 | `run-codex.ts:81` | 파일 하나를 못 쓰면 스키마 생성 전체가 멈춤 | 적합 | 이름에 `/` 가 든 테이블을 넣은 테스트로 재현. 그 파일만 빠진 것으로 알리고 계속한다 |
| 서브에이전트 | gemini `generate-schema.ts` 5개 | 이슈의 새 댓글(`orders.md.md`)이 기록에 없고 고치지 않음 | 적합 | 댓글이 이 이슈에서 정하라고 했다. 같은 파일을 이미 고치고 있어 함께 고쳤다. before 2단계의 "댓글 0" 은 12:46 에 댓글이 달리기 전 것이다 |
| 서브에이전트 | FIX 3 표 | 스스로 거절한 것을 빼면 codex 가 3번에 못 미침 | 적합 | 가짜 모델 서버로 3번씩 다시 돌렸다. 막는 인자: 셸 없음 3/3, 고치기·지우기·옮기기 거부 3/3, 값 0/3. 고치기 전 인자: 값이 돌아감 3/3. codex 의 완료 기준 2 는 이 결과로 채운 것으로 본다. 채팅과 스크립트는 같은 인자를 쓴다 |
| 서브에이전트 | `windows-env-block.test.mjs` | 빠진 테스트 | 적합 | 9개를 더했다. 아래 |
| 서브에이전트 | `run-agy.ts:29`, `run-codex.ts:71` | 임시 폴더 지우기가 EBUSY 로 실패할 수 있음(추정) | 적합 | 재현하지 않았다. `maxRetries: 5` 를 더했다 |
| 서브에이전트 | FIX 3 | 콘솔 창을 채팅 중에는 보지 않음 | 적합 | `start.bat` 로 띄운 codex · gemini PostgreSQL 앱에 1번씩 채팅. 둘 다 결과가 나왔고 새 창 0개(177번 살핌). 첫 시도는 경로를 잘못 줘 서버가 뜨지 않아 세지 않았다 |
| 서브에이전트 | `codex/spawn.md:87` | "모델에 따라"의 근거가 없음 | 적합 | 본 모델 `gpt-5.6-luna` 만 적었다 |
| 서브에이전트 | `windows-readme.ts:56` | "이 앱"은 용어집이 피하는 말 | 부적합 | 같은 README 의 다른 문장이 이미 쓰는 말이다. 여기만 바꾸면 한 문서 안에서 말이 갈린다 |

고치지 않고 남긴 것: 이름에 `:` 가 든 컬렉션은 Windows 가 다른 이름의 파일로 만든다(검토가 4번 지적에 적음). gemini 쪽도 `/`, `\` 만 바꾼다.

**더한 테스트.** codex 의 일부만 온 답 1, gemini `.md.md` 5, codex 의 `Unknown feature flag` 1, 다른 이유의 실패 2. 지키는 줄을 하나씩 6번 깨뜨려 해당하는 테스트가 실패하는 것을 봤다(gemini `.md.md` 는 mysql 만, 다른 이유의 실패는 codex 만 깨뜨려 봤다).

**다시 돌린 것.** windows-env-block 55, find-cli 62, compose-template 10, windows-readme 17 통과(건너뜀 0). `scripts/check.sh`, `scripts/check.sh templates`(10개) 통과. main 에서 온 Mac 용 `cli-guard` 는 Windows 라 42개를 건너뛰었다. 실제 CLI 의 유출 시험, 스키마 생성, `run-cases.mjs` 는 다시 돌리지 않았다(인자와 프롬프트가 그대로다).

**앞 항목을 바로잡음.** mysql-file-write 는 그 뒤 Windows 템플릿 3개로 줄인 복사본으로 돌렸다: 39 통과. windows-mysql-auth 는 `MYSQL_HOME` 이 없어 돌지 않았다.

### 2026-12-26 13:10 after 1. 검토 뒤 바뀐 것의 확인

**확인.** Claude Code 서브에이전트(claude-opus-5-6) 하나가 501c055 뒤의 변경(머지 f04e475 의 충돌 해결, 6e96b23)을 봤다. 6분 19초. 5건.

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| 서브에이전트 | `gemini/spawn.md:61`, `windows-platform-spec.md:337` | Windows 에서 `--sandbox` 만으로 셸이 막히는 것처럼 읽힘 | 적합 | 셸 검색으로 값이 나온 로그와 어긋난다. 두 문서를 고쳤다 |
| 서브에이전트 | `codex-mongodb/scripts/generate-erd.ts:130` | 파일에 못 써도 답에 내용이 없다고 안내 | 적합 | 두 경우를 함께 적은 문구로 바꿨다 |
| 서브에이전트 | 이 기록의 앞 항목 | gemini 는 이름에 `?` 가 든 테이블에서 스키마 생성이 멈추는 것이 드러나지 않음 | 적합 | 고치기 전에도 있던 동작이라 여기에 적고 PR 에서 알린다. 고치지 않는다 |
| 서브에이전트 | 이 기록의 앞 항목, `windows-readme.ts:56` | "이 앱"을 부적합으로 본 이유가 틀림 | 적합 | 다시 세니 그 파일에서 "이 앱"은 56줄뿐이다. 앞의 판정을 적합으로 바로잡고 "이 프로젝트"로 바꿨다 |
| 서브에이전트 | `windows-env-block.test.mjs:234` | 이름이 정말 `.md` 로 끝나는 테이블을 지키는 테스트가 없음 | 적합 | gemini `.md.md` 테스트 5개에 넣었다. 지키는 코드를 지우면 5개 모두 실패한다 |

**다시 돌린 것.** windows-env-block 55, windows-readme 17 통과(건너뜀 0). `scripts/check.sh`, `scripts/check.sh templates` 통과.

### 2026-12-26 13:14 after 1. 두 번째 확인

**두 번째 확인.** Claude Code 서브에이전트(claude-opus-5-6) 하나가 6e96b23 뒤의 변경(eab97f5)을 봤다. 2건, 둘 다 문구다. 워크플로우대로 더 고치지 않고 PR 확인에서 알린다.

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| 서브에이전트 | `src/windows-readme.ts:56` | 같은 줄의 "이 앱" 둘 가운데 하나만 바꿈 | 적합 | 뒤 문장에 "이 앱"이 남아 있다. 앞 항목의 "바꿨다"는 절반만 맞다. 남김 |
| 서브에이전트 | `gemini/spawn.md:61` | "Mac 에서는 `--sandbox`로도 막혔지만"이 #220 의 기록과 일부 어긋남 | 적합 | #220 기록에 `--sandbox` 만으로 막히지 않은 결과도 있다. 앱은 도구를 모두 거부하므로 동작에는 영향이 없다. 남김 |

### 2026-12-26 13:14 after 2. 커밋 · 푸시 · PR

푸시하고 PR 을 만들었다: https://github.com/timonPark/database-chat/pull/362 (라벨 `risk:medium`). 앞 항목에 빠진 두 번째 확인의 걸린 시간은 3분 10초다.

### 2026-12-26 13:30 after 3. PR 확인

PR 주소와 함께 확인을 부탁했다. 시연은 Chrome 새 창에 앱 4개를 띄웠다: `.env` 를 보여 달라는 부탁(가짜 비밀번호) 2개에서 값이 화면과 서버 로그에 나오지 않았고, 평소 질문 2개는 결과가 나왔다. codex 는 "5건만"에 `LIMIT 20` 으로 답했다(고치기 전에도 그런지는 보지 않음).

- 사용자가 PR 주소를 다시 물었고, 시연 창과 서버를 닫은 뒤 "네 머지하세요" 로 승인했다
- 남은 문구 두 곳(`windows-readme.ts` 의 "이 앱", `gemini/spawn.md` 의 Mac 관련 문장)은 그대로 머지하기를 추천했고, 고쳐 달라는 말은 없었다
- gemini 스키마 생성이 이름에 `?` 가 든 테이블에서 멈추는 것은 이슈로 만들지 않기를 추천했고, 다른 말은 없었다

### 2026-12-26 13:32 after 5. 회고

겪은 일:
- 중단, PR 확인: 정해진 멈춤
- 사용자가 PR 주소를 다시 물음(주소는 PR 확인 메시지의 앞부분에 있었고 끝의 질문에는 번호만 있었다): 제안 1
- 반영하지 않은 지적, `windows-readme.ts` 의 "이 앱"과 `gemini/spawn.md` 의 Mac 관련 문장: PR 확인에서 알림
- gemini 스키마 생성이 이름에 `?` 가 든 테이블에서 멈춤: PR 확인에서 알림
- "이 앱"을 세어 보지 않고 부적합으로 판정했고, 고칠 때도 한 줄의 둘 가운데 하나만 바꿈: 실수 문제집 항목 109
- 보지 않은 것까지 "두 OS 에서 같았다", "모델에 따라"라고 문서에 적음: 이 이슈에서 고침, 실수 문제집 항목 110
- 시험 스크립트와 명령을 고쳐 다시 돌림(CRLF, 모든 DB 변수를 넣은 `.env`, 모듈 폴더 이름, `start.bat` 경로): 실수 문제집 항목 111
- `--sandbox` 만 줄 때의 셸 결과를 표에 적지 않음: 이 이슈에서 고침, 실수 문제집 항목 112
- 처리하는 동안 달린 이슈 댓글과 main 에 들어온 #358 을 검토가 알려 줘서 앎: 올리지 않음. 둘 다 PR 전에 반영했고 문제집에 같은 일이 없다(찾아본 낱말: 댓글)
- 파일 하나를 못 쓰면 스키마 생성 전체가 멈춤, 옛 CLI 가 끝나면 서버가 죽음, `.md.md`, 빠진 테스트: 이 이슈에서 고침
- `find-cli.test.mjs` 가 소스의 글자를 옛 자리에서 찾아 5건 실패: 이 이슈에서 고침

제안:
1. `CLAUDE.md` 의 "소통"에 한 줄을 더한다: "PR 확인에서 사용자의 답을 기다리는 메시지에는(시연을 보인 뒤나 다시 여쭐 때도) PR 주소를 맨 끝에, 질문이 있으면 그 바로 위에 적는다. 앞에서 적었어도 다시 적는다."
   - 근거: #308, #320, #358(문제집 108), #359 에서 네 번 되풀이됐다. #308 과 #359 는 주소를 알렸는데도 생겼다. 지금 문서는 주소를 적을 자리를 정하지 않는다
   - 반박: 버팀(서브에이전트, claude-opus-5-6, 39초). #308 과 #320 은 반박이 찾았고, 문구도 권한 대로 다듬었다
   - 판정: 적절. 한 줄이면 되고, 위치를 정하지 않은 빈틈을 채운다

올리지 않는 것:
- 109: 내 실수. `grep` 으로 세었으면 생기지 않았다
- 110, 111, 112: 되풀이된 실수지만, 글을 더해 막을 근거를 이번에도 얻지 못했다

### 2026-12-26 13:32 after 6. 최종 기록

결과: Windows 의 codex · gemini 앱에서 LLM CLI 가 `.env` 를 읽거나 쓰지 못한다. 채팅과 스크립트가 모두 도구를 끄거나 거부한 채 CLI 를 부르고, 파일은 스크립트가 저장한다. PR 362 로 머지했다(7adaabf4a0f2dca7629751896ae81cb551e92822). 새로 만드는 앱부터 적용된다. 확인하지 못한 것은 PR 본문에 있다.

끝난 뒤 `~/.codex` 와 agy 전역 설정 파일 5개의 SHA-256 이 시작 전과 같다. 시험용 폴더와 이 이슈에서 생긴 빈 임시 폴더를 지웠고, 남은 node · codex · agy 프로세스는 없다.
