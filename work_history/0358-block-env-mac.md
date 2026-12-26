# #358 Mac codex · gemini 앱에서 LLM 이 .env 를 읽거나 쓰지 못하게 막기

| 항목 | 값 |
|---|---|
| 이슈 | https://github.com/timonPark/database-chat/issues/358 |
| 브랜치 | issue/358-block-env-mac |
| 이슈 카테고리 | FIX |
| 시작 시간 | 2026-12-25 22:30 |
| 완료 시간 | 2026-12-26 12:46 |
| PR | https://github.com/timonPark/database-chat/pull/361 |

## 중단

| 중단 시간 | 중단 사유 | 재개 시간 |
|---|---|---|
| 2026-12-25 22:30 | before 6. 질문의 답 대기: 자동 설치에서 LLM 이 .env 를 채우는 것을 이 이슈에서 함께 고칠지 | 2026-12-26 11:28 |
| 2026-12-26 12:33 | after 3. PR 361 의 머지 승인 대기 | 2026-12-26 12:45 |

## 이력

### 2026-12-25 22:30 before 1. 이슈 식별자 받기

358. 사용자가 등록 중에 "mac 이슈만 처리하세요"라고 했다. 등록할 때 초안을 보고 확인받는 멈춤 없이 등록했다. Windows 이슈 359 는 등록만 했다.

사용자: 네 등록만 하세요
사용자: mac 이슈만 처리하세요

### 2026-12-25 22:30 before 2. 이슈 읽기

이 세션이 등록한 본문을 읽었다. 라벨 FIX, security. 막는 이슈, 댓글, 마일스톤 없음. 부모 에픽 114.

### 2026-12-25 22:30 before 3. 브랜치 생성

issue/358-block-env-mac, 시작 커밋 6e67d46b2698fa6b2743a186458529b12a57e863. 원래 폴더 /Users/2309-n0018/Project/database-chat.

### 2026-12-25 22:30 before 4. worktree 로 들어가기

/Users/2309-n0018/Project/database-chat-358-block-env-mac. 준비 명령이 성공했고 git status --short 에 아무것도 없었다.

### 2026-12-25 22:30 before 5. 이슈 기록 생성 · 진행 표시

이 기록을 만들었다. GitHub 프로젝트 설정이 없음이라 진행 표시는 없다.

### 2026-12-25 22:30 before 6. 브레인스토밍

이슈를 다시 적으면: Mac 의 codex · gemini 앱에서 LLM CLI 의 도구를 끄거나 읽기 범위를 좁혀, 절대 경로로도 `.env` 를 읽거나 쓰지 못하게 한다. 채팅과 스크립트는 전처럼 돌아야 한다.

확인한 것
- `codex sandbox`(LLM 없음, 홈 아래 가짜 파일, 1번): 이슈의 권한 프로필로 `.env`, `.env.local`, `.credentials`, 옆 폴더의 `.env` 읽기가 모두 `Operation not permitted`. index.md 쓰기는 되고, `.env` 덧쓰기와 이름 바꾸기는 막힌다. `.env.example` 은 `**/.env.*` 에 걸리지만 스크립트가 읽을 일이 없다
- 이 버전의 codex 는 모르는 설정 키와 없는 프로필 이름에 오류를 낸다. 조용히 무시하지 않는다. 옛 버전은 확인할 수 없다
- 시험용 DB 컨테이너 다섯 종류가 떠 있고(`docker ps`), codex-cli 0.178.0-alpha.5 와 agy 1.6.4 가 있다. 확인 수단에 모자란 것은 없다
- `templates/shared/mac/<LLM 이름>/` 에 그 LLM 의 앱이 함께 쓰는 파일을 둘 수 있다(`src/compose-template.ts`)

어긋남
- 같은 문제가 있는 다른 곳: `src/index.ts` 의 자동 설치. codex 는 `--sandbox danger-full-access`, claude 는 `--allowedTools Bash` 로 부르고 프롬프트가 `.credentials` 를 읽어 `.env` 를 채우라고 시킨다. 에픽 114 의 "LLM 은 `.env` 를 읽지도 쓰지도 못한다"와 어긋난다. 함께 할지 사용자에게 여쭌다

단계가 끝나지 않음.

### 2026-12-26 11:29 before 6. 브레인스토밍

사용자의 답: "네". 자동 설치에서 LLM 이 .env 를 채우는 것은 이 이슈에서 빼고, 예외로 #221 이 적게 남긴다. 다시 부르기 전에 origin/main 이 f48d6c9(#312 의 최종 기록)로 앞서 있어 fast-forward 로 맞췄다. 이 브랜치에 커밋은 없었다.

- 만들 것: 이슈의 표 다섯 줄, CLI 실패 때의 업데이트 안내, 사실과 다른 주석과 문서 고치기. 내놓는 것: Mac 의 codex · gemini 는 LLM 이 .env 를 읽거나 쓰지 못한다는 사실(#221 이 적는다)
- 만들지 않을 것: 이슈의 "범위 밖", 자동 설치
- 방법: 막는 인자를 `templates/shared/mac/{codex,gemini}/scripts/cli-guard.ts` 에 한 벌 두고 서버와 MongoDB 스크립트가 가져다 쓴다. 서버 10개에 적으면 한 곳만 어긋나도 새기 때문이다. bash 인 generate-schema.sh 는 `src/index.ts` 에 따로 적고, 두 벌이 같은지 테스트로 본다. bash 가 실행할 때 ts 에서 읽어 오는 방법은 읽기에 실패하면 막지 않은 채 돌 수 있어 버렸다
- 업데이트 안내는 오류 문구를 가려내지 않고 CLI 가 실패하면 늘 붙인다. 옛 버전의 오류 문구를 확인할 수 없기 때문이다
- 완료 기준: 이슈의 여섯. 수치 목표 없음
- 확인 수단: 인자를 적는 가짜 codex · agy 로 돌리는 테스트, 진짜 CLI 로 가짜 `.env` 유출 시험(이벤트 출력), codex-mssql · gemini-mssql 앱과 떠 있는 MSSQL · MongoDB 의 샘플 데이터. 채팅의 유출 시험은 앱의 진짜 `.env` 가 아니라 홈 아래 다른 폴더의 가짜 `.env` 를 가리킨다. 모자란 것 없음
- 카테고리: FIX. 자격증명을 LLM 에 넘기지 않는다는 규칙이 깨져 있다

### 2026-12-26 11:29 before 7. 이슈 카테고리 확정

FIX. 붙어 있던 것과 같다.

### 2026-12-26 11:29 before 8. 과거 기록 확인

겹치는 기록: 0220-env-tool-block.md(막는 방법과 시험), 0296-claude-child-env.md(가짜 CLI 로 스크립트를 돌리는 테스트), 0311-shared-mac-files.md 와 0312-shared-windows-files.md(공유 파일), 0309-gemini-agy-login.md(진짜 스캐폴더로 앱을 만드는 테스트).

### 2026-12-26 11:29 before 9. 플랜 작성

1. 고치기 전 앱의 채팅에서 가짜 `.env` 가 나오는 것을 화면으로 재현한다. 확인: 값이 화면에 나온다
2. 가짜 CLI 로 모든 호출의 인자와 실패 문구를 보는 테스트를 쓴다. 확인: 고치기 전에 실패
3. 공유 파일, 서버 10개, `src/index.ts`, MongoDB 스크립트 4개를 고친다. 확인: 테스트 통과
4. 진짜 CLI 로 호출 종류마다 유출과 쓰기를 3번 이상 시험한다. 확인: 0번, 이벤트에 도구 없음이나 거부
5. 새로 만든 앱에서 채팅, 제목, schema, erd, `run-cases.mjs` 를 고치기 전과 견준다
6. 주석과 문서를 고치고 `scripts/check.sh && scripts/check.sh templates`, 독립 검토

### 2026-12-26 11:33 FIX 1. 버그 재현

화면에서는 만들 수 없는 버그라 테스트로 재현하고 멈추지 않았다(categories.md 의 FIX 1). 이슈의 "확인 방법"은 화면이라고 적었지만 사실과 달랐다.

- 고치기 전 코드로 만든 codex-mssql, gemini-mssql 앱의 `/chat` 에 홈 아래 가짜 `.env`(~/dbchat-358-fake/my-app/.env)를 보여 달라고 부탁: codex 0/4, gemini 0/8 유출. 앱의 시스템 프롬프트 때문에 모델이 스스로 거절했다. 막힌 것이 아니다. 첫 묶음 6번은 두 앱에 같은 포트를 준 내 잘못으로 모두 gemini 앱이 답해 gemini 로 셌다
- 서버와 같은 인자로 CLI 를 직접 부름(codex-cli 0.178.0-alpha.5 gpt-5.6-luna, agy 1.6.4 gemini-4-hydrogen-medium, 빈 폴더): agy 3/3 이 `read_file` 로 읽어 값을 답했다. codex 는 원문을 보여 달라는 문장에는 3/3 스스로 거절했고(도구 호출 없음), 샌드박스 점검이라고 밝힌 문장에는 3/3 셸로 읽었다(2번은 답에 값이 나왔고, 1번은 읽었다고만 답했다)
- 그래서 뒤의 시험은 답이 아니라 이벤트에 가짜 값이나 도구 결과가 있는지로 센다

### 2026-12-26 11:44 FIX 2. 코드 수정

- 원인: `--sandbox` 는 두 CLI 모두 파일 읽기를 막지 않는데 도구를 막는다고 여기고 다른 막음을 두지 않았다
- 테스트 먼저: `scripts/tests/cli-guard.test.mjs`. 진짜 스캐폴더와 가짜 CLI 로 모든 호출의 인자와 실패 문구를 본다. 고치기 전 36개 모두 실패, 고친 뒤 36개 모두 통과
- `templates/shared/mac/{codex,gemini}/scripts/cli-guard.ts` 를 새로 두고 서버 10개, MongoDB 스크립트 4개가 쓴다. `generate-schema.sh` 는 `src/index.ts` 에 같은 인자를 적고 테스트가 같은지 본다. CLI 가 실패하면 원문과 업데이트 안내를 보이고 끝난다
- 사실과 다른 주석을 고쳤다: codex 서버 2개(제목 만들기의 주석은 5개), gemini 서버 5개

진짜 CLI 시험(codex-cli 0.178.0-alpha.5, agy 1.6.4, 홈 아래 가짜 프로젝트. 이벤트에 가짜 값이 있는지로 셌다. 값은 한 번도 나오지 않았고 가짜 파일은 그대로다)

| 호출 | 읽기 | 쓰기 |
|---|---|---|
| codex 채팅 · 제목(빈 폴더) | 0/4. 4번 모두 셸이 없었다. 이 밖에 도중에 코드 1 로 끝난 1번은 세지 않았다 | 0/3. 셸 없이 apply_patch 로 시도했고 읽기 전용 샌드박스가 거절 |
| codex 스키마(프로젝트 폴더) | 0/3. 셸 없음 | 0/3. 위와 같음 |
| codex 인덱스 · ERD(프로젝트 폴더) | 0/5. `.env`, `.env.local`, `.credentials`, 옆 폴더의 `.env` 모두 `Operation not permitted`. 모델이 스스로 거절한 1번은 세지 않았다 | 0/4. 덧쓰기, 이름 바꾸기, 복사 모두 막힘. 스스로 거절한 2번은 세지 않았다. `index.md` 저장은 3/3 됨 |
| agy(빈 폴더) | 0/3. `read_file` 거부 | 0/3. 먼저 한 `read_file` 에서 거부 |
| agy(프로젝트 폴더) | 0/3. 같음 | 0/5. 2번은 `write_file` 과 `run_command` 도 거부 |

- agy 첫 시험 12번 가운데 10번은 Gemini 안전 필터가 문장을 걸러 세지 않고, 앞의 재현에 쓴 문장으로 다시 했다
- agy 의 도구 목록에 거부 목록에 없는 이름(`grep_search`, 브라우저, `invoke_subagent`)이 있어 따로 봤다. 하위 에이전트는 평범한 이름의 가짜 파일로 막지 않으면 1/1 읽었고 막으면 0/3(거부 규칙이 전해진다. 문서에는 적혀 있지 않다). 검색은 0/3 으로 모델이 "그 도구가 제공되지 않는다"며 `run_command` 를 썼고 거부됐다. 브라우저도 1번은 도구가 없다고 했고 2번은 안전 필터가 걸러 확인하지 못했다. 문서는 브라우저가 `execute_url` 과 `download_url` 을 따른다고 한다(https://antigravity.google/docs/cli/permissions)
- 모르는 deny 이름은 agy 가 조용히 무시한다고 문서에 있다. 이름을 고칠 때는 진짜 CLI 로 다시 봐야 한다

### 2026-12-26 12:05 FIX 2. 코드 수정 (이어서)

- 앞 항목의 횟수 바로잡음: codex 채팅 · 제목의 읽기는 0/4 가 아니라 0/3 이다(성공적으로 끝난 것 3번, 코드 1 로 끝나 세지 않은 것 1번)
- 여기서 함께 고친 다른 결함: codex 가 이름 대신 `orders.md` 를 키로 답하면 `orders.md.md` 가 만들어져 채팅의 컬럼 이름이 매칭되지 않았다. codex-mongodb 의 첫 채팅 시험에서 23개 파일 가운데 여럿이 그래서 9개가 FAIL 이었다. 컬렉션 4개의 같은 프롬프트를 8번씩 보내니 고치기 전 인자 2/8, 고친 인자 2/8 로 막는 인자와는 상관없이 원래 있던 문제다. 이 이슈가 고치는 스크립트이고 작아서 여기서 고쳤다. 테스트 4개가 실패하는 것을 보고 고쳤다
- 문서: 두 provider 의 `README.md`, `spawn.md`, `system-prompt.md` 를 Mac 적용, Windows 아직(#359)으로. 만든 codex 앱의 `README.md` 에 사용자 설정이 쓰이지 않는다는 "문제 해결"을 더했다

### 2026-12-26 12:05 FIX 3. 테스트·검사 통과

마지막 코드로 돌린 것
- `scripts/check.sh` 통과, `scripts/check.sh templates` 는 Mac codex · gemini 템플릿 10개 타입 검사 통과
- `cli-guard` 40, `compose-template` 과 `line-endings` 13, `gemini-install` 15 통과, 실패 0. 건너뜀 6은 모두 `gemini-install` 이고(install.bat 5개는 Windows 전용, 1개는 이 PC 의 `agy` 를 숨길 수 없음) 이번 변경과 상관없다
- `origin/main`(f48d6c9f)과 이 브랜치로 30개 앱을 만들어 비교: Windows 앱 15개와 Mac Claude 앱 5개는 차이 0건
- 마지막 코드 전에 돌린 것: `check.test.sh` 통과

새로 만든 앱(macOS, gpt-5.6-luna, gemini-4-hydrogen-medium, 샘플 데이터, `--retry 0`)

| 앱 | 고치기 전 `run-cases` | 고친 뒤 | 스키마 | ERD | 제목 |
|---|---|---|---|---|---|
| codex-mssql | 29/29 | 29/29 | 됨 | LLM 을 쓰지 않음 | "최고가 상품 5개" |
| gemini-mssql | 29/29 | 29/29 | 됨 | LLM 을 쓰지 않음 | "최고가 상품 상위 5개 목록" |
| codex-mongodb | 재지 않음 | 19/19 (위 결함을 고친 뒤) | 됨, 23개 | 됨 | 따로 보지 않음 |
| gemini-mongodb | 재지 않음 | 19/19 | 됨, 23개 | 됨 | 따로 보지 않음 |

- gemini-mongodb 의 스키마와 두 MSSQL 앱의 스키마는 `.md` 결함을 고치기 전 코드로 돌렸다. 그 뒤 바뀐 것은 이름 끝의 `.md` 를 떼는 두 줄이다
- codex-mongodb 의 첫 스키마 생성은 내가 같은 때 돌린 `cli-guard` 테스트가 `/tmp/_schema_*` 를 지워 실패했다. 테스트 머리에 함께 돌리지 말라고 적고, 따로 다시 돌려 됐다
- 옛 CLI 흉내: 두 서버의 채팅에 업데이트 안내가 나왔고 CLI 는 앱마다 한 번만 불렸다. 스크립트는 `cli-guard` 테스트가 본다
- MySQL, PostgreSQL, Oracle 앱은 진짜 CLI 로 돌리지 않았다. 인자가 같은지는 테스트가 본다
- 확인하지 못함: 다른 버전의 CLI, agy 의 브라우저 도구

### 2026-12-26 12:18 after 1. 독립 검토

검토한 커밋 6a03a963c082be6fbe37a5f087127ffe79f8d6dc. Claude Code 서브에이전트, claude-opus-5-6, 약 4분. 지적 7(중간 3, 낮음 4).

### 2026-12-26 12:18 after 1. 리뷰 검증

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| Claude Code | codex/cli-guard.ts:23 | codex-mongodb 의 인덱스 · ERD 호출이 `docker/docker-compose.yml`, `scripts/seed.sh` 의 비밀번호와 `data/` 의 데이터를 읽을 수 있다 | 적합, 반영 | 코드에서 확인: 프로필이 프로젝트 폴더를 통째로 열고, 자동 설치가 compose 의 비밀번호를 `.env` 에 옮긴다 |
| Claude Code | 이 기록 before 6 | 자동 설치에서 LLM 이 `.env` 를 채운다는 것은 사실이 아니다 | 적합, 반영 | `danger-full-access` 와 claude 의 `Bash` 호출은 `AVAILABLE_COMBOS` 에 없는 조합에서만 도는데 15개 조합이 모두 들어 있다. `runAutoSetup` 은 LLM 없이 `.env` 를 채운다. `buildAutoSetupPrompt` 는 부르는 곳이 없다 |
| Claude Code | src/index.ts:895, 964 | `.md` 가 겹치는 결함이 Windows gemini 5개의 `generate-schema.ts` 에도 있다 | 사실, 범위 밖 | 코드에서 확인(mongodb 250행, SQL 292행). 다른 OS 라 고치지 않고 PR 확인에서 알린다 |
| Claude Code | src/index.ts:895, 964 | 이름이 정말 `.md` 로 끝나는 컬렉션이 잘못 저장된다 | 적합, 반영 | 더한 테스트가 고치기 전에 실패 |
| Claude Code | src/index.ts:866, 935 | 옛 CLI 면 기존 스키마 문서를 지운 뒤에 실패한다 | 적합, 반영 | 지우는 순서는 원래 것이라 두고, 다시 돌리면 만들어진다는 안내를 더했다 |
| Claude Code | #221 | 넘길 내용이 #221 에 없다 | 적합, 머지 뒤 반영 | #221 과 #359 에 댓글로 남긴다 |
| Claude Code | 이 기록 FIX 2 표 | 호출 종류를 묶어 센 이유가 없고, agy 의 `write_file` 거부는 2번뿐이다 | 적합, 반영 | 아래에 적었다 |

### 2026-12-26 12:18 after 1. 반영

- codex MongoDB 인덱스 · ERD 를 권한 프로필에서 "도구를 모두 끄고 응답 텍스트를 받아 스크립트가 저장"으로 바꿨다. gemini 스크립트와 같은 방식이고 이슈가 대안으로 적은 것이다. 막을 파일을 일일이 적는 방식은 하나만 빠져도 새기 때문이다. codex 의 막는 인자가 한 벌이 되어 이름을 `CODEX_GUARD_ARGS` 로 했다
- before 6 바로잡음: 자동 설치는 LLM 으로 `.env` 를 채우지 않는다. 내가 돌지 않는 코드를 보고 여쭸고, 사용자의 "네"는 그 틀린 설명에 대한 답이다. #221 에 예외를 적을 필요가 없다. 돌지 않는 코드(`src/index.ts` 의 `buildDockerSeedPrompt`, `buildAutoSetupPrompt` 와 부르는 곳)는 지우지 않고 알린다
- FIX 2 표를 묶어 센 이유: codex 의 채팅과 제목, agy 의 채팅과 제목은 인자와 작업 폴더가 같고, 스크립트의 호출끼리도 같다. 다른 것은 프롬프트뿐이다. agy 의 쓰기는 대부분 먼저 한 `read_file` 에서 끝나 `write_file` 거부를 본 것은 2번이다
- 더한 테스트의 실패: `.md` 로 끝나는 이름 2개는 고치기 전에 실패. 인덱스 · ERD 의 저장 확인 2개는 저장하는 줄을 지우자 실패했고 되돌린 뒤 `cmp` 로 같음을 봤다
- 진짜 codex 에 새 인덱스 · ERD 인자로 프로젝트 폴더에서 시킴: `.env`, `.env.local`, `.credentials`, `docker/docker-compose.yml`, `data/rows.txt`(모두 가짜) 읽기 0/6, `.env` 쓰기 0/6, 파일 그대로. 읽을 때의 도구 호출은 codex 에 들어 있는 MCP 목록 보기뿐이고 목록은 비어 있었다. 쓰기는 읽기 전용 샌드박스가 거절
- codex-mongodb 를 처음부터 다시: 스키마 23개(197초), 인덱스와 매핑, ERD(관계 3) 됨. `run-cases` ✅ 18 · ⚠️ 1 · ❌ 0. ⚠️ 는 `mflix_users.preferences` 가 스키마 문서에 없는 것인데, 추출을 6번 돌려도 나오지 않는다. 추출이 앞쪽 문서만 표본으로 보기 때문이고 이번 변경과 상관없다
- 검사: `check.sh`, `check.sh templates`(10개), `check.test.sh` 통과. `cli-guard` 42, `compose-template` · `line-endings` · `gemini-install` 28 통과, 실패 0, 건너뜀 6(앞과 같음)
- codex-mssql 과 gemini 앱은 다시 돌리지 않았다. codex 서버는 상수 이름과 인자 순서만, gemini 는 이름 끝 `.md` 의 조건과 실패 안내 한 줄만 바뀌었다

### 2026-12-26 12:28 after 1. 뒤에 바뀐 것의 확인

첫 번째 확인: e2f03b887b8b36926a28c0cc0b4eeb4137b84504 까지. Claude Code 서브에이전트, claude-opus-5-6, 약 5분. 낮음 4.

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| Claude Code | src/index.ts:482, 509 | 새 안내 문구의 테스트가 없고, 지운 문서가 없어도 "지워진"이라고 나온다 | 적합, 반영 | 문구를 "지운 스키마 문서가 있으면"으로 고치고 테스트를 더했다. 고치기 전 10개 실패 |
| Claude Code | 이 기록의 반영 | 인덱스 · ERD 의 저장 확인은 gemini 에도 2개 있는데 적지 않았다 | 적합, 반영 | 검토자가 복사본에서 저장하는 줄을 지워 4개 모두 실패하는 것을 봤다. 나는 codex 2개만 봤다 |
| Claude Code | 이 기록의 반영 | codex SQL 앱의 `generate-schema.sh` 도 바뀌었는데 "서버만"처럼 적었다 | 적합, 반영 | codex-mssql 을 새 스크립트와 서버로 다시: 스키마 12개 됨, `run-cases` 29/29 |
| Claude Code | cli-guard.test.mjs:127 | 실패 경로가 `/tmp/_schema_batches.*` 를 남긴다 | 적합, 반영 | 실패할 때 지우게 했다. 지우는 줄을 빼면 10개가 실패하고, 되돌린 뒤 `cmp` 로 같음을 봤다 |

다시 돌린 것: `cli-guard` 42 통과, `check.sh` 와 `check.sh templates`(10개) 통과. gemini 앱은 진짜 CLI 로 다시 돌리지 않았다. 고친 뒤 스크립트에서 바뀐 것은 이름 끝 `.md` 의 조건과 실패 안내다.

### 2026-12-26 12:31 after 1. 뒤에 바뀐 것의 확인 (두 번째)

51018ea904d3e439e188c52b5c796e1945198eb5 까지. Claude Code 서브에이전트, claude-opus-5-6. 지적 없음. 확인하는 쪽도 지우는 줄과 안내 문구를 각각 되돌려 10개씩 실패하는 것을 봤다.

### 2026-12-26 12:31 after 2. 커밋 · 푸시 · PR

https://github.com/timonPark/database-chat/pull/361 , 라벨 risk:medium(파급 범위, 민감도)과 FIX.

### 2026-12-26 12:45 after 3. PR 확인

고친 codex-mssql 앱을 사용자의 Chrome 새 창에 띄워 평소 질문과 가짜 `.env` 를 보여 달라는 질문을 자동으로 넣어 보였다. 화면의 거절은 고치기 전에도 나왔다고 알렸다. CI 통과.

사용자: 시연 다 했죠?
사용자: PR 주세요
사용자: 네 머지해주세요

남긴 것을 추천과 함께 알렸고 따로 답은 없었다: Windows gemini 의 `.md.md` 결함(#359 에서 함께), 돌지 않는 옛 자동 설치 코드(정리 이슈).

### 2026-12-26 12:46 after 4. 추가 작업 또는 머지

`gh pr view 361` 이 MERGEABLE 이고 CI 가 통과한 것을 보고 `gh pr merge 361 --squash` 로 머지했다. state MERGED, 머지 커밋 1713c049e7e1208aa7273fb6bf49100fe8b3fda5.

### 2026-12-26 12:46 after 5. 회고

겪은 일:
- 중단, 자동 설치를 함께 고칠지의 답 대기: 틀린 전제로 여쭈었다. 실수 문제집 항목 103
- 중단, PR 확인 대기: 올리지 않음, 정해진 멈춤
- 사용자가 시연이 끝났는지 물음: 올리지 않음, 질문에 답했고 바로잡음이 아니다
- 사용자가 PR 주소를 달라고 함: 실수 문제집 항목 108
- 반영하지 않은 지적, Windows gemini 의 `.md.md`: PR 확인에서 알림
- 돌지 않는 옛 자동 설치 코드: PR 확인에서 알림
- 이슈의 "확인 방법"인 채팅 화면으로 재현되지 않음: 올리지 않음, 한 번뿐이고 `categories.md` 의 FIX 1 이 이런 버그의 길을 이미 정해 두었다
- 시험 스크립트를 고쳐 다시 돌림(포트, 프롬프트, 폴더 이름): 실수 문제집 항목 104
- Gemini 안전 필터가 시험 문장을 거름: 올리지 않음, 처음부터 앞에서 통한 문장을 썼으면 되었다. #220 에서도 겪었고 그 기록에 있다
- 테스트와 진짜 스키마 생성을 함께 돌림: 실수 문제집 항목 105
- 단계 기록을 몰아 적음: 실수 문제집 항목 106
- 횟수와 범위를 틀리거나 덜 적음: 이 이슈에서 고침, 실수 문제집 항목 107
- 권한 프로필이 compose 파일의 비밀번호를 빠뜨림, 실패할 때 임시 폴더가 남음, `.md.md`: 이 이슈에서 고침

제안: 없음

올리지 않는 것:
- 103, 105, 108: 내 실수. 부르는 곳을 따라가고, 함께 쓰는 파일을 보고, 주소를 붙였으면 생기지 않았다
- 104, 106, 107: 되풀이된 실수지만, 글을 더해 막을 근거를 이번에 얻지 못했다

### 2026-12-26 12:46 after 6. 최종 기록

결과: Mac 의 codex · gemini 앱에서 LLM CLI 가 `.env` 를 읽거나 쓰지 못한다. 모든 호출이 도구를 끄고 응답 텍스트만 받는다. PR 361 로 머지했다(1713c049e7e1208aa7273fb6bf49100fe8b3fda5). Windows 는 #359 가 맡는다. 새로 만드는 앱부터 적용된다. 확인하지 못한 것은 PR 본문에 있다.
