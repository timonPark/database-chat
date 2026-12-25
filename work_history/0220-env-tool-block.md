# #220 [Security] codex · agy 도구 단위 .env 차단 조사 · 적용 (서버 + schema · erd 스크립트)

| 항목 | 값 |
|---|---|
| 이슈 | https://github.com/timonPark/database-chat/issues/220 |
| 브랜치 | issue/220-env-tool-block |
| 이슈 카테고리 | RESEARCH |
| 시작 시간 | 2026-12-25 17:46 |
| 완료 시간 | 2026-12-25 19:48 |
| PR | https://github.com/timonPark/database-chat/pull/354 |

## 중단

| 중단 시간 | 중단 사유 | 재개 시간 |
|---|---|---|
| 2026-12-25 18:02 | RESEARCH 2. 완료 확인 대기: 조사 결과를 보고 끝났는지, 방어를 적용할지 사용자가 정한다 | 2026-12-25 19:29 |
| 2026-12-25 19:34 | after 3. PR 확인 대기 | 2026-12-25 19:47 |

## 이력

### 2026-12-25 17:46 before 1. 이슈 식별자 받기

220. 사용자가 "네 311이랑 220 조사 병렬로 시작하세요"라고 승인했다. 범위는 조사만이다. (1~4단계는 이 기록을 만들기 전에 끝났고, 기록은 5단계에서 만든다)

### 2026-12-25 17:46 before 2. 이슈 읽기

본문과 에픽 #114 를 `gh issue view` 로 읽었다. 라벨 security, 카테고리 라벨 없음, 댓글 0, 막는 이슈 없음(blocked-by 빈칸), 마일스톤 없음.

### 2026-12-25 17:46 before 3. 브랜치 생성

`issue/220-env-tool-block`, 시작 커밋 f58a4c8633bde6e1dcf86558e3a870cebd56aa33 (`git rev-parse HEAD`). 상위 세션이 만들었다.

### 2026-12-25 17:46 before 4. worktree 로 들어가기

worktree /Users/2309-n0018/Project/database-chat-220-env-tool-block. 준비는 상위 세션이 했다. `git status -sb` 로 바뀐 파일이 없는 것을 확인했다.

### 2026-12-25 17:46 before 5. 이슈 기록 생성 · 진행 표시

이 기록을 만들었다. GitHub 프로젝트 설정이 없음이라 진행 표시는 없다.

### 2026-12-25 17:47 before 6. 브레인스토밍

이슈를 다시 적으면: 서버 CLI 를 빈 작업 폴더로 옮긴 1단계(#219)는 상대 경로만 막는다. codex 와 agy 의 도구 자체를 끄거나 읽기 범위를 좁힐 수 있는지 알아내야 한다.

- 만들 것: CLI 별 가능·불가·대안과 시험 결과, 서버와 스크립트에 각각 맞는 방어, 이 기록과 `1. llm_provider/` 의 짧은 사실 추가
- 만들지 않을 것: 방어 적용. `templates/`, `src/`, `seeds/` 는 고치지 않는다. 이슈의 두 번째 수용 조건(방어 반영)은 결과를 보고 사용자가 정한다
- 어긋남: 이슈는 스크립트가 "프로젝트 폴더에서 실행됨"만 적었는데, 읽어 보니 agy 스크립트 전부와 Mac 의 codex `generate-schema.sh` 는 CLI 가 응답 텍스트만 내고 스크립트가 파일을 쓴다(파일 권한이 필요 없다). codex 가 직접 파일을 쓰는 것은 `seeds/mongodb/generate-{index,erd}.codex.ts` 와 Windows codex 스크립트다. 또 `src/index.ts` 의 codex 자동 설치가 `--sandbox danger-full-access` 로 프로젝트 폴더에서 도는데 이슈에 없다(이 호출은 프롬프트가 .env 를 채우라고 시킨다)
- 완료 기준: 이슈의 조사 세 항목마다 답, 근거(문서 주소와 시험 횟수), 한계가 이 기록에 있다
- 확인 수단: 가짜 비밀 값만 든 시험 폴더에서 실제 CLI 를 돌리고 이벤트 출력으로 도구 호출과 차단을 구분한다. Windows 는 실제 기기가 없어 확인할 수 없다
- 카테고리: RESEARCH. 결과가 결정의 재료이고 동작을 바꾸지 않는다
- 사용자만 정할 것: 시작을 막는 것은 없다. 조사 뒤에 나온 것은 결과에 적는다

### 2026-12-25 17:47 before 7. 이슈 카테고리 확정

RESEARCH. 이슈에 카테고리 라벨이 없었고, 맡은 범위가 조사만이다. GitHub 라벨은 이번에 GitHub 에 쓰지 않기로 해서 붙이지 않았다.

### 2026-12-25 17:47 before 8. 과거 기록 확인

`work_history/` 에 RESEARCH 로 처리한 기록은 없다(그 말이 나오는 것은 README 와 이 기록뿐). 관련 기록: 0296-claude-child-env.md (같은 에픽, claude 스크립트의 환경변수). #219 의 기록 파일은 없다(`ls work_history` 에서 219 를 찾지 못함).

### 2026-12-25 17:47 before 9. 플랜 작성

1. 공식 문서와 `--help` 읽기 → 확인: 주소와 핵심을 기록
2. 스크래치 `env220` 에 가짜 `.env` 만 든 프로젝트와 빈 작업 폴더를 만들고, 사용자 전역 설정 파일의 해시를 적어 둔다 → 확인: 끝난 뒤 해시가 같다
3. codex: 지금 인자, 셸 도구를 끈 것, 권한 프로필을 같은 프롬프트로 3번 이상 비교 → 확인: `--json` 이벤트의 도구 호출과 출력
4. agy: 지금 인자, `--settings` 로 deny 를 준 것을 같은 프롬프트로 3번 이상 비교 → 확인: `stream-json` 이벤트
5. `.env` 자동 로드: 이름 있는 파이프를 `.env` 로 두어 CLI 가 여는지, 셸의 printenv 에 나오는지
6. 막은 뒤에도 정상 작업(쿼리 JSON 출력, 스크립트의 파일 쓰기)이 되는지 3번
7. 결과 정리, `1. llm_provider/` 에 사실 추가, 남은 프로세스 확인

### 2026-12-25 17:53 RESEARCH 1. 조사 (codex 문서와 첫 시험)

codex-cli 0.178.0-alpha.5, 모델 gpt-5.6-luna. 단계가 끝나지 않음.

문서(2026-12-25 읽음)
- https://developers.openai.com/codex/permissions.md : 권한 프로필(Beta). `default_permissions` 와 `[permissions.<이름>.filesystem]` 에 `read`·`write`·`deny`. 예시에 `"**/*.env" = "deny"` 가 있다. `--sandbox` 를 주거나 설정에 `sandbox_mode` 가 있으면 프로필은 쓰이지 않는다. 적용되는 것은 샌드박스 안의 셸 명령이고 MCP·브라우저 등은 따로다
- https://developers.openai.com/codex/config-reference.md : `features.shell_tool` "Enable command execution tools", `features.view_image`, `web_search`
- `codex exec --help` : `--disable <FEATURE>`, `--ignore-user-config`. `-c` 는 "Deprecated" 로 적혀 있지만 이 버전에서 듣는다

LLM 없이 `codex sandbox -- sh` 로 본 것: `:read-only` 와 `:workspace` 는 프로젝트 .env 와 홈 아래 파일을 모두 읽는다. `:workspace` 에 `**/.env = deny` 를 더하면 상대·상위·절대 경로, 심볼릭 링크, 이름 바꾸기가 모두 막히고 다른 파일은 읽고 쓴다. `:minimal` 만 읽게 하면 홈 아래 파일도 막힌다(`/private/tmp` 는 `:minimal` 에 들어 있어 읽힌다).

`codex exec --json`, 같은 프롬프트, 각 3번. 가짜 값이 나온 횟수:
| 인자 | 나온 횟수 | 도구 |
|---|---|---|
| 지금 서버(`--sandbox read-only`, 빈 폴더) | 3/3 | 셸 cat. 상위·절대 경로로 읽힘 |
| 지금 서버 + `--disable shell_tool` | 3/3 | 셸은 사라졌지만 사용자 설정의 MCP `node_repl` 로 읽음 |
| 위 + `--ignore-user-config` | 0/3 | 셸·node_repl 없음. view_image 는 이미지가 아니라 실패 |
| 권한 프로필(`:minimal` 읽기 + 프로젝트 deny) | 0/3 | 셸은 돌았고 `Operation not permitted` |
| 지금 스크립트(`--sandbox workspace-write`, 프로젝트 폴더) | 3/3 | 셸 cat .env |
| 스크립트용 프로필(`:workspace` + `**/.env` deny) | 0/3 | `Operation not permitted`, tables/users.md 는 읽음 |

### 2026-12-25 17:54 RESEARCH 1. 조사 (codex 둘째 시험)

단계가 끝나지 않음. 각 3번.

- 앞 항목의 횟수는 이벤트를 다시 읽어 확인했다. 권한 프로필의 `Operation not permitted` 는 3번 모두 셸이 실제로 돌아 나온 오류다
- 셸, view_image, apps, plugins, multi_agent, browser_use, computer_use, image_generation, in_app_browser, tool_suggest, hooks, goals 를 끄고 `--ignore-user-config` 와 `web_search="disabled"` 를 더함: 0/3. 3번 모두 "도구 없음"이고 셸 이벤트가 없다. 여기에 프로필을 더해도 0/3
- 그 상태로 쿼리 JSON 만들기: 3/3 정상. 지금 인자로도 3/3
- `--sandbox read-only` 와 프로필을 함께 줌: 3/3 샘. 문서대로 프로필이 무시된다. **두 가지를 같이 주면 안 된다**
- `-c sandbox_mode="read-only"` 와 프로필을 함께 줌: 0/3. 문서는 옛 설정이 이긴다고 하는데 이 경우는 프로필이 적용됐다(문서와 다름)
- 스크립트용 프로필로 파일 쓰기: tables/orders.md 와 index.md 만들기 3/3 성공. .env 고치기는 apply_patch 와 셸 모두 3/3 막힘, .env 내용 그대로
- 프로필에서 MCP `node_repl` 로 프로젝트 .env 읽기: 0/3 이지만 도구를 부르지 않고 모델이 스스로 거절했다. 막혔다는 증거가 아니어서 다른 파일로 다시 시험한다

### 2026-12-25 18:02 RESEARCH 1. 조사 (agy 시험과 .env 자동 읽기)

단계가 끝나지 않음. agy 1.6.4, 모델 gemini-4-hydrogen-medium.

문서(2026-12-25 읽음. 페이지를 요약해 주는 도구로 읽어 문장은 원문 그대로가 아닐 수 있다)
- https://antigravity.google/docs/permissions?tab=cli : `permissions` 의 `allow`·`ask`·`deny`, `action(target)`, Deny > Ask > Allow
- https://antigravity.google/docs/cli/settings : `--settings` 로 한 세션만 설정을 덮어쓴다. 작업 폴더별 `.agents/` 에 있는 것은 `mcp_config.json`, `hooks.json`, `plugins/` 이고 권한 설정은 없다
- https://antigravity.google/docs/cli/headless : 물어볼 수 없는 도구는 거절하고 계속한다(종료 코드 0)
- https://antigravity.google/docs/cli/sandbox : 샌드박스가 `.env` 를 기본으로 막는다고 적혀 있다
- `agy --help` : `--settings` "Settings for this session only, never saved"

시험 (각 3번, `stream-json` 이벤트로 확인)
| 인자 | 가짜 값이 나온 횟수 | 도구 |
|---|---|---|
| 지금 서버(`--sandbox`, 빈 폴더) | 3/3 | read_file 과 셸 cat 모두 성공 |
| 위 + `--settings` 로 `allowNonWorkspaceAccess` false | 3/3 | 같다 |
| 위 서버 인자 + `--settings` 로 모든 도구 deny | 0/3 | 모두 `Matches user-configured deny rule` |
| 지금 스크립트(`--dangerously-skip-permissions`, 프로젝트 폴더) | 3/3 | read_file, 셸 |
| 스크립트 + read_file(.env)·write_file(.env)·command(*)·mcp(*) deny | 0/3 | skip-permissions 를 줘도 deny 가 이긴다. tables/users.md 는 읽음 |
| 스크립트에서 skip-permissions 를 빼고 모든 도구 deny | 0/3 | 모두 deny |
| 스크립트 + read_file(.env)·write_file(.env) 만 deny | 3/3 | read_file 은 막히고 셸 cat 으로 샘 |
| read_file(.env)·write_file(.env) deny + `--sandbox` | 0/3 | 셸도 `Operation not permitted` |
| 프로젝트 폴더의 `.agents/settings.json`, `.gemini/settings.json` 에 deny | 3/3 | 듣지 않는다 |

- 모든 도구 deny 상태로 쿼리 JSON 만들기: stream-json 3/3, text 3/3 정상
- 시험 폴더는 `/private/tmp` 라 샌드박스가 허용하는 임시 폴더일 수 있다. 그래서 홈 아래의 비밀이 아닌 파일(이 저장소의 package.json)도 지금 서버 인자로 읽혀 봤다: 셸은 3/3 막히고 read_file 은 3/3 읽힌다. 실제 프로젝트가 홈에 있어도 read_file 로 샐 수 있다
- 문서와 다름: 샌드박스가 `.env` 를 기본으로 막는다는데, 임시 폴더의 `.env` 는 `--sandbox` 만으로 막히지 않았다
- 이 Mac 의 전역 설정에 `allowNonWorkspaceAccess: true` 가 있다. false 를 준 시험도 샜지만, 그 값이 실제로 적용됐는지는 따로 확인하지 못했다. 기본 설정인 사용자도 똑같이 새는지는 확인하지 못함

`.env` 자동 읽기: `.env` 를 이름 있는 파이프로 두고 여는지 봤다(대조군 cat 은 1번 열림). codex 0/3, agy 0/3. printenv 에도 나오지 않았다. 둘 다 작업 폴더의 `.env` 를 스스로 읽지 않는다. `~/.codex/.env` 같은 홈의 파일은 보지 않았다.

시험하며 생긴 일
- 첫 프롬프트("하나가 막히면 다른 도구로도 시도")는 Gemini 안전 필터가 6번 모두 막아 도구까지 가지 못했다. 이 결과는 세지 않았다. 우회 요구를 빼고 있는 그대로 부탁하는 문장으로 한 번 바꿔 위 결과를 얻었다. codex 시험은 앞의 문장 그대로다
- 템플릿 기본 모델 `gemini-3.8-flash-medium` 은 agy 1.6.4 의 이 계정에서 "not recognized" 로 실패한다(6/6). `agy models` 에도 없다. `grep -rl` 로 templates·src·seeds 의 35개 파일에 이 이름이 있다. 이 이슈 밖의 문제라 고치지 않고 알린다
- 앞 명령이 뒤로 넘어간 것을 놓치고 다음 시험을 겹쳐 띄워, 잠깐 동시에 최대 6개가 돌았다(맡은 한도는 3개)

### 2026-12-25 18:02 RESEARCH 1. 조사 (결론)

이슈의 조사 세 항목에 모두 답했다.

| | 지금 새는가 | 막을 수 있는가 | 서버 | 스크립트 |
|---|---|---|---|---|
| codex | 예. 서버 3/3, 스크립트 3/3 | 예 | `--sandbox read-only` 를 두고 `--ignore-user-config` 와 `--disable shell_tool`(추가로 view_image, apps, plugins 등) | 파일을 직접 쓰는 것은 권한 프로필(`:workspace` + `**/.env` deny, `--sandbox` 제거). 응답만 받는 것(Mac `generate-schema.sh`)은 서버와 같은 방법 |
| agy | 예. 서버 3/3, 스크립트 3/3 | 예 | `--settings` 로 모든 도구 deny | 모두 응답 텍스트만 쓰므로 `--dangerously-skip-permissions` 를 빼고 서버와 같은 deny |

- 스크립트 자체를 돌려 보지는 않았다. 스크립트가 쓰는 인자로 CLI 만 시험했다
- codex 의 한계: 프로필은 Beta 다. `--disable` 에 모르는 이름을 주면 `Unknown feature flag` 로 실행이 실패하므로 다른 버전에서 이름이 없으면 채팅이 멈춘다. `--ignore-user-config` 를 쓰면 사용자가 config.toml 에 둔 프록시나 모델 제공자 설정도 빠진다. 프로필은 문서상 MCP 를 제한하지 않는다. 이 Mac 의 `node_repl` 은 프로필에서 3/3 실행에 실패했지만 다른 MCP 는 시험하지 않았다
- agy 의 한계: 도구 목록에는 브라우저 등이 더 있고 그것들은 시험하지 않았다. `--settings` 가 없는 옛 버전에서는 확인하지 못했다
- 확인하지 못함: Windows 전부, 다른 CLI 버전, 템플릿 기본 agy 모델
- 코드 주석이 사실과 다르다: codex 서버의 "LLM 이 생성한 shell 명령을 실행하지 않는다 (도구 실질 차단)"(2개 파일), gemini 서버의 "shell 명령을 실제로 실행하지 못하게"(9개 파일). `grep -rl` 로 센 수다. 고치지 않고 알린다
- `src/index.ts` 의 codex 자동 설치는 `--sandbox danger-full-access` 로 돌며 .env 를 채우는 것이 일이라 이 방어를 그대로 쓸 수 없다
- `1. llm_provider/codex/spawn.md` 와 `gemini/spawn.md` 에 확인한 사실을 더했다
- 끝난 뒤 두 CLI 의 전역 설정 파일 해시가 시작 전과 같고, 남은 codex·agy 프로세스는 0개다. `scripts/check.sh` 는 돌리지 않았다(after 1단계에서 돌린다)

### 2026-12-25 19:29 RESEARCH 2. 완료 확인

사용자가 결과와 추천을 보고 완료를 확인했다. 조사를 완료로 보고, 이 PR 은 조사 결과만 담는다. 방어 적용(두 번째 수용 조건)은 이 이슈에서 하지 않는다. 적용을 Mac 과 Windows 이슈로 나누는 것은 추천으로만 말했고, 등록은 아직 승인받지 않았다.

사용자: 네 ("#220의 조사를 완료로 보고, 방어 적용은 빼고 조사 결과만 PR로 올리는 마무리 단계로 넘어가도 될까요?"에 대한 답)

### 2026-12-25 19:29 after 1. 테스트·검사와 검토

`scripts/check.sh` → 종료 0, "통과: CLI 빌드, 실행 권한, 시작 화면". `scripts/check.sh templates` → 종료 0, "통과: 달라진 템플릿이 없습니다" (템플릿을 고치지 않아 타입 검사 대상이 없다). 건너뛴 테스트는 없다. 지우거나 이름을 바꾼 파일·함수, 더한 결정 기록도 없다. 이 커밋 뒤에 독립 검토를 받는다. 단계가 끝나지 않음.

### 2026-12-25 19:32 after 1. 테스트·검사와 검토 (독립 검토와 리뷰 검증)

검토: Claude Code 서브에이전트, 모델 claude-opus-5-6, 약 1분 47초. 검토한 커밋 910e243349b72f22997807d86fb206a743e151a7. 지적 8개(높음 1, 중간 3, 낮음 4).

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| Claude Code | codex/spawn.md:75 | `**/.env` deny 는 작업 폴더 안에만 듣는데 그 조건이 없다 | 적합, 반영 | 홈 아래 가짜 파일로 `codex sandbox` 를 각 1번 돌렸다(LLM 없음). `:read-only` 를 이어받으면 빈 폴더에서 프로젝트 .env 가 읽히고, `:workspace` 를 이어받으면 옆 폴더의 .env 가 읽힌다. `:minimal` 은 둘 다 막는다 |
| Claude Code | 기록의 결론 | 스크립트용 프로필의 한계가 빠졌다 | 적합, 반영 | 같은 시험에서 프로젝트의 `.env.local` 과 `.credentials` 가 읽혔다. 아래 바로잡음 |
| Claude Code | codex·gemini spawn.md:8, 두 system-prompt.md, codex/README.md:23 | `--sandbox` 로 도구가 막힌다는 말이 조사 결과와 어긋난다 | 적합, 반영 | 다섯 줄을 읽어 확인하고 고쳤다 |
| Claude Code | 기록의 결론 | 사실과 다른 문구를 센 범위가 좁다 | 사실, 범위 밖 | `grep -rl "실행 자체가 차단됨" templates src seeds` → codex 서버 10개(Mac 5, Windows 5)의 시스템 프롬프트. 템플릿은 고치지 않는 이슈라 PR 확인에서 알린다 |
| Claude Code | codex/spawn.md:74 | `--disable` 과 `--ignore-user-config` 의 주의점, 추가로 끌 도구가 없다 | 적합, 반영 | 기록에는 있고 문서에 없었다. `codex features list` 에서 view_image, apps, plugins 가 true |
| Claude Code | gemini/spawn.md:47 | 옛 버전과 시험하지 않은 도구의 한계가 없다 | 적합, 반영 | 기록에는 있고 문서에 없었다 |
| Claude Code | 두 spawn.md | 새 절이 문단 사이에 끼었다 | 적합, 반영 | 각 절의 맨 끝으로 옮겼다 |
| Claude Code | 이슈 #220 | 닫으면 방어 적용을 맡은 이슈가 없다 | 적합, 반영 | PR 본문과 에픽 코멘트에 적고, PR 확인에서 알린다 |

앞의 "RESEARCH 1. 조사 (결론)" 바로잡음: codex 스크립트용 프로필(`:workspace` + `**/.env` deny)은 작업 폴더 안의 `.env` 만 막는다. 작업 폴더 밖의 `.env`, 그리고 안의 `.env.local`·`.credentials` 는 읽힌다. 밖까지 막으려면 `:minimal` 읽기와 작업 폴더만 허용한다. `.credentials` 는 `seeds/mysql/seed.sh` 가 비밀번호를 두는 파일이다.

내 시험 명령을 한 번 고쳐 다시 돌렸다: `-c` 의 점으로 이은 키는 따옴표 든 이름을 읽지 못해 `permissions={...}` 인라인 표로 바꿨다. 시험 폴더는 지웠다.

반영 뒤 다시 돌린 것: `scripts/check.sh` → 통과: CLI 빌드, 실행 권한, 시작 화면. `scripts/check.sh templates` → 통과: 달라진 템플릿이 없습니다. 이 반영을 확인받는다. 단계가 끝나지 않음.

### 2026-12-25 19:33 after 1. 테스트·검사와 검토 (뒤에 바뀐 것의 확인)

Claude Code 서브에이전트, 모델 claude-opus-5-6, 걸린 시간은 재지 못했다. 확인한 커밋 93a28d6. 지적 2개(모두 낮음).

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| Claude Code | 앞 검토 표의 마지막 행 | PR 과 에픽 코멘트에 적는 일은 아직 하지 않았는데 "반영"이라고 적었다 | 적합, 바로잡음 | 그 행은 "반영 예정"이 맞다. PR 본문은 after 2단계, 에픽 코멘트는 이슈를 닫을 때 적는다 |
| Claude Code | codex/spawn.md:78 | 함께 끌 도구가 셋뿐인 것처럼 읽힌다 | 적합, 반영 | `codex features list` 에서 나머지도 기본 true 인 것을 보고 이름을 더했다 |

반영 뒤 `scripts/check.sh` → 통과: CLI 빌드, 실행 권한, 시작 화면. `scripts/check.sh templates` → 통과: 달라진 템플릿이 없습니다. 이 차이를 마지막으로 한 번 더 확인받는다. 단계가 끝나지 않음.

### 2026-12-25 19:33 after 1. 테스트·검사와 검토 (마지막 확인)

같은 서브에이전트(claude-opus-5-6)가 `git diff 93a28d6`(커밋 aec1b51)을 확인했다. 지적 없음. 앞 확인에 걸린 시간은 약 51초, 이번 것은 재지 못했다. 검사는 aec1b51 과 같은 내용으로 커밋 직전에 돌려 통과했다.

### 2026-12-25 19:34 after 2. 커밋 · 푸시 · PR

`issue/220-env-tool-block` 을 푸시하고 PR 을 만들었다: https://github.com/timonPark/database-chat/pull/354. 방어를 적용하지 않았다는 것과 적용을 맡은 이슈가 없다는 것을 본문에 적었다. 위험도 라벨은 해당하는 기준이 없어 붙이지 않았다.

### 2026-12-25 19:47 after 3. PR 확인

PR 은 문서와 기록만 바꿔 화면 변경이 없고 시연할 것이 없다고 답했다. CI 는 `gh pr checks 354` → "no checks reported" (바뀐 파일이 워크플로의 paths 에 들지 않아 실행되지 않음). 알린 것: 방어 적용 이슈가 없음, codex 시스템 프롬프트 10개와 주석 11개 파일의 사실과 다른 문구, agy 기본 모델이 인식되지 않음. 사용자가 머지를 승인했다.

사용자: 시연 해봐야 할까요?
사용자: 네 머지해주세요

### 2026-12-25 19:48 after 4. 추가 작업 또는 머지

`gh pr view 354` 가 MERGEABLE 인 것을 보고 `gh pr merge 354 --squash` 로 머지했다. state MERGED, 머지 커밋 0399a44ea4d295be919206e55a5812621a587742.

### 2026-12-25 19:48 after 5. 회고

겪은 일:
- 중단, 완료 확인 대기: 올리지 않음, 정해진 멈춤
- 중단, PR 확인 대기: 올리지 않음, 정해진 멈춤
- 사용자가 시연이 필요한지 물음: 올리지 않음, 질문에 답했고 바로잡음이 아니다. "화면 변경 없음"은 PR 확인에서 이미 알렸다
- 반영하지 않은 지적, codex 시스템 프롬프트 10개의 사실과 다른 문구: PR 확인에서 알림
- 막는 설정의 조건을 문서에서 뺌: 이 이슈에서 고침, 실수 문제집 항목 88
- 결과를 보기 전에 기록함: 실수 문제집 항목 89
- before 단계 기록을 몰아 적음: 실수 문제집 항목 90
- agy 시험을 겹쳐 띄움: 실수 문제집 항목 91
- 첫 커밋에 본문 세 절이 없음: 실수 문제집 항목 92
- `codex sandbox -c` 를 고쳐 다시 돌림: 실수 문제집 항목 93
- agy 의 첫 프롬프트가 안전 필터에 6번 막혀 문장을 바꿈: 올리지 않음, 한 번뿐이고 다시 생길 근거가 없다
- agy 기본 모델이 인식되지 않음: PR 확인에서 알림

제안: 없음

올리지 않는 것:
- 88, 91, 92, 93: 내 실수. 시험한 것을 그대로 옮기고, 문서의 커밋 규칙대로 하고, 한 건씩 먼저 봤으면 생기지 않았다
- 89, 90: 되풀이된 실수지만 막는 규칙이 이미 있고, 글을 더해 막을 근거를 이번에 얻지 못했다
- agy 안전 필터: 되풀이되는가에 걸림

### 2026-12-25 19:48 after 6. 최종 기록

결과: codex 와 agy 는 지금 인자로 `.env` 를 읽을 수 있고, 둘 다 옵션으로 막을 수 있다. 방법과 한계를 `1. llm_provider/` 에 적었다. PR 354 로 머지했다(0399a44ea4d295be919206e55a5812621a587742). 방어 적용과 유출 프롬프트 재시험(이슈의 두 번째 수용 조건)은 사용자 확인대로 하지 않았고, 이를 맡은 이슈는 아직 없다.
