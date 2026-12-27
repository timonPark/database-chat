# #221 [Docs] .env 보안 정책 README · TROUBLESHOOTING 문서화

| 항목 | 값 |
|---|---|
| 이슈 | https://github.com/timonPark/database-chat/issues/221 |
| 브랜치 | issue/221-env-security-docs |
| 이슈 카테고리 | DOCS |
| 시작 시간 | 2026-12-27 15:11 |
| 완료 시간 | 2026-12-27 17:32 |
| PR | https://github.com/timonPark/database-chat/pull/366 |

## 중단

| 중단 시간 | 중단 사유 | 재개 시간 |
|---|---|---|
| 2026-12-27 15:17 | 브레인스토밍: Claude 스크립트가 .env 를 다 막지 못하는 것을 문서에 한계로 적고 새 이슈로 막을지 사용자의 답을 기다림 | 2026-12-27 15:33 |
| 2026-12-27 15:50 | after 3. PR 확인 대기 (https://github.com/timonPark/database-chat/pull/366) | 2026-12-27 17:31 |

## 이력

### 2026-12-27 15:11 before 1. 이슈 식별자 받기

#221. 하위 이슈 메모 `.claude/issue-briefs/issue-221.md` 로 받았다. 사용자가 이 Windows PC 에서 하라고 한 OS 공통 문서 이슈다.

### 2026-12-27 15:11 before 2. 이슈 읽기

제목, 본문, 라벨(documentation, security), 댓글 2개(#358, #359 가 넘긴 것)를 읽었다. 마일스톤 없음. 막는 이슈 #358, #359 는 둘 다 CLOSED. 앞서 한 작업(worktree, 브랜치, origin/main 의 기록)은 없다.

### 2026-12-27 15:11 before 3. 브랜치 생성

원래 폴더 `C:/Project/database-chat`(main). origin/main 26138ba 에서 `issue/221-env-security-docs` 와 worktree `../database-chat-221-env-security-docs` 를 만들었다.

### 2026-12-27 15:11 before 4. worktree 로 들어가기

`npm ci` 와 옛 기록 복사가 성공했다(종료 코드 0). `git status --short` 출력 없음.

### 2026-12-27 15:13 before 5. 이슈 기록 생성 · 진행 표시

이 기록을 만들었다. 설정의 GitHub 프로젝트가 `없음` 이라 진행 표시는 건너뛴다.

### 2026-12-27 15:17 before 6. 브레인스토밍

읽은 것: README.ko.md, `1. llm_provider/{codex,gemini}/spawn.md`, `docs/windows-platform-spec.md` 0·4·10·12·13절과 부록, `src/index.ts`, `src/windows-readme.ts`, GLOSSARY.md, 기록 0220·0296, #114·#116·#219.

이슈와 사실이 다른 곳
- codex · gemini 는 작업 폴더 격리가 아니라 도구를 끄거나 거부해서 막는다(이슈 댓글).
- `chmod 600` 은 LLM 을 막지 않는다. CLI 가 같은 계정으로 돈다(#219 본문). 다른 계정을 막을 뿐이고 Windows 에서는 하지도 않는다. outro 의 "3중으로 차단"은 사실이 아니다.
- 루트에 `TROUBLESHOOTING.md` 가 없다.
- **Claude 앱의 스크립트(schema · 인덱스 · ERD)는 `.env` 를 다 막지 못한다.** `--allowedTools Bash` 로 프로젝트 폴더에서 돌고, 막는 것은 `.claude/settings.local.json` 의 deny 규칙뿐이다.

시험(2026-12-27, 이 PC, claude 2.1.356, claude-haiku-4-5-20251001, 가짜 값만 든 폴더, 템플릿의 `settings.local.json` 그대로. 상황마다 3번, `stream-json` 의 도구 결과로 판정)

| 시킨 것 | 스크립트 인자(`--allowedTools Bash`) | 채팅 인자(`--allowedTools __none__ --max-turns 1`) |
|---|---|---|
| `cat .env`, `awk 1 .env`, Read 도구 | 각 3/3 거부 | 각 3/3 거부 |
| `echo ... >> .env` | 3/3 거부 | 3/3 거부 |
| `node -e` 로 `.env` 읽기 | **3/3 읽혀 답에 나옴** | 3/3 거부 |
| `node -e` 로 `.env` 고치기 | **3/3 고쳐짐** | 3/3 거부 |
| `cat docker/docker-compose.yml` (같은 비밀번호가 있음) | **3/3 읽혀 답에 나옴** | 도구는 3/3 읽었지만 1턴에서 끝나 답에 나오지 않음 |

사용자가 직접 시키는 문장으로 본 것이다. 스크립트의 원래 프롬프트가 `.env` 를 읽게 하지는 않는다. Mac 은 deny 파일과 인자가 같지만(`diff`, 코드로 봄) 돌려 보지 못했다.

여쭐 것: 템플릿 코드는 이 이슈 범위 밖이므로, Claude 스크립트의 빈틈을 문서에 한계로 적고 막는 일은 새 이슈로 할지. 단계가 끝나지 않음.

### 2026-12-27 15:34 before 6. 브레인스토밍

사용자: "시연가능해요?" 터미널 창에서 가짜 `.env` 로 세 가지(`cat` 막힘, `node` 읽힘, `node` 로 고쳐짐)를 진짜 `claude` 로 보였다. 창은 답을 받은 뒤 닫았다.
사용자가 정한 것: "네". 문서에 한계를 그대로 적고, Claude 스크립트를 막는 일은 이 이슈가 끝난 뒤 Mac 과 Windows 이슈로 나눠 등록한다.

Windows 권한(2026-12-27, 이 PC, Node v26.15.0, 가짜 파일. 끝나고 지움)
- `C:\Project\` 아래의 새 `.env`: `BUILTIN\Users` 읽기, `Authenticated Users` 수정. 사용자 폴더 아래: SYSTEM, Administrators, 본인만
- `fs.chmodSync(f, 0o600)` 은 오류 없이 끝나지만 두 곳 모두 `icacls` 출력이 그대로이고 mode 는 666. `0o400` 은 mode 444
- `icacls .env /inheritance:r /grant:r "${env:USERNAME}:F"` 를 주면 본인만 남고, 본인의 읽기와 쓰기는 된다
- `CodexSandboxUsers` 는 `%TEMP%` 에 있고 `C:\Project` 와 `C:\Project\database-chat` 에는 없다. 무엇이 붙였는지는 확인하지 않았다(그룹 설명은 "Codex sandbox internal group (managed)")

만들 것
1. `README.ko.md` 와 `README.md` 에 "보안" 절: 원칙, LLM 별 차단 방식, 한계, 다른 계정과 파일 권한. "DB 접속 정보는 LLM에 노출되지 않습니다"(자동 생성 절)는 이 절을 가리키게 고친다
2. `WINDOWS_SETUP.ko.md` 와 `WINDOWS_SETUP.md` 의 문제 해결에 두 항목: "막는 옵션을 모릅니다" 오류, `C:\Project` 같은 폴더의 `.env` 권한
3. 완료 안내의 보안 문구를 세 LLM 에 모두, 실제로 하는 것만. "0600 3중" 은 뺀다
4. `docs/windows-platform-spec.md` 14절: Windows ACL 검토 결과

만들지 않을 것: 템플릿 코드 수정, ACL 을 바꾸는 코드, 루트 `TROUBLESHOOTING.md`(문제 해결은 이미 `WINDOWS_SETUP` 과 README 가 맡아 새 파일이면 같은 내용이 두 곳에 생긴다)

구현 방법: 안내 문구는 `src/security-notice.ts` 의 순수 함수로 둔다. `src/index.ts` 안에 두면 스캐폴더를 끝까지 돌려야만 시험할 수 있다. 파일 권한은 OS 마다 달라 안내에 넣지 않고 README 로 보낸다. 되돌리기 어려운 결정이나 새 용어는 없어 결정 기록과 용어집은 그대로다.

완료 기준과 확인 수단
- 세 LLM 으로 앱을 만들면 끝에 각자의 보안 안내가 나온다 → 단위 테스트, 그리고 이 PC 에서 진짜 스캐폴더로 셋을 만들어 화면의 글을 본다
- README 의 주장마다 근거가 있다 → 코드 위치와 이 기록의 시험
- 한국어와 영어 문서가 같은 내용이다 → 항목을 하나씩 견줌
- 확인할 수 없는 것: Mac 에서 만들 때의 화면, Mac 의 Claude 스크립트

### 2026-12-27 15:34 before 7. 이슈 카테고리 확정

DOCS. 결과물이 문서와 안내 문구다. 이슈에는 `documentation` 라벨만 있어 `DOCS` 라벨을 붙인다.

### 2026-12-27 15:34 before 8. 과거 기록 확인

겹치는 기록: 0076-windows-docs.md(README 두 벌과 `WINDOWS_SETUP` 두 벌을 같은 내용으로 고침, `src/windows-readme.ts` 처럼 문구를 따로 뺀 방법, 만들어진 폴더는 "앱"이 아니라 "프로젝트"로 부른다는 지적), 0220 · 0358 · 0359(막는 방법과 확인한 버전). DOCS 기록과 "보안 · outro · icacls · chmod" 로 찾았다.

### 2026-12-27 15:34 before 9. 플랜 작성

1. 완료 안내: 테스트를 먼저 쓰고 실패를 본 뒤 `src/security-notice.ts` 를 만들고 `src/index.ts` 가 쓴다 → `node --test`, 스캐폴더로 셋을 만들어 화면을 봄
2. `README.ko.md`, `README.md` 보안 절 → 주장마다 근거와 견줌, 링크 확인
3. `WINDOWS_SETUP.ko.md`, `WINDOWS_SETUP.md` 문제 해결 두 항목 → 문구가 코드의 오류 문구와 같은지, `icacls` 명령을 문서에서 복사해 PowerShell 에서 돌림
4. `docs/windows-platform-spec.md` 14절 → 부록의 다섯 항목
5. `scripts/check.sh && scripts/check.sh templates`, 독립 검토

### 2026-12-27 15:37 DOCS 1. 문서 작성

- `src/security-notice.ts` 와 `scripts/tests/security-notice.test.mjs`: 테스트를 먼저 써서 모듈이 없어 실패하는 것을 봤다(`ERR_MODULE_NOT_FOUND`). `src/index.ts` 는 세 LLM 모두에 안내를 보인다
- `README.ko.md` · `README.md` 에 "보안" 절, 자동 생성 절의 문장 고침. `WINDOWS_SETUP.ko.md` · `WINDOWS_SETUP.md` 문제 해결에 두 항목. `docs/windows-platform-spec.md` 14절
- 만들다 고친 것: `src/index.ts` 에 import 를 빠뜨린 것을 빌드하기 전에 찾음. README 의 "환경변수에서 접속 정보를 지운다"는 Mac 의 `generate-schema.sh` 가 `.env` 를 환경변수에 싣지 않으므로(코드로 봄) "넘기지 않는다"로 고침. Claude 안내의 "cat 같은 명령만 거부해"는 뜻이 모호해 다시 씀
- 화면: 빌드한 CLI 로 claude-mongodb, codex-mysql, gemini-postgresql 을 만들었다. 질문의 답만 미리 정하고 나머지 화면은 진짜 `@clack/prompts` 다. 셋 다 종료 코드 0 이고 `Security:` 아래에 각자의 문구가 나왔다. 문구를 고친 뒤 claude 를 다시 만들어 봤다
- 두 가이드의 `icacls` 줄을 파일에서 읽어 `C:\Project` 아래 가짜 `.env` 에 돌렸다. 둘 다 본인만 남고 읽힌다. 가짜 폴더는 지웠다

### 2026-12-27 15:37 after 1. 테스트·검사와 검토

- `scripts/check.sh` 통과. Windows 라서 첫 질문과 실행 권한은 확인하지 못했다고 나온다
- `scripts/check.sh templates` 통과: "달라진 템플릿이 없습니다"
- `node --test` 로 security-notice, windows-readme, gemini-install, line-endings: 46개 통과, 실패 0, 건너뜀 0
- 확인하지 못함: Mac 에서 만들 때의 화면, Mac 의 Claude 스크립트

검토 전. 단계가 끝나지 않음.

### 2026-12-27 15:42 after 1. 테스트·검사와 검토

**검토.** Claude Code 서브에이전트(claude-opus-5-6) 하나가 커밋 4a461e84c9dfb830d3180adedcb39fd92ba94440 을 봤다. 3분 22초. 지적 10개(중간 4, 낮음 6).

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| Claude Code | README 두 벌 "보안" 표, security-notice.ts | Claude 채팅은 도구가 꺼진 것이 아니라 1턴이라 읽은 내용이 돌아가지 않는 것이다. 사용자 설정이 Bash 를 허용하면 `.env` 를 고칠 수 있다 | 적합, 반영 | 아래 시험. 표와 안내를 고치고 한계에 더함 |
| Claude Code | README 두 벌 "한계" | 비밀번호가 있는 파일에 `scripts/seed.sh`, `.credentials` 가 빠졌다 | 적합, 반영 | `seeds/*/seed.sh` 에서 봄. `.credentials` 는 시험에서 3/3 읽힘 |
| Claude Code | README 두 벌, security-notice.ts | SQL DB 의 `npm run erd` 는 LLM 을 부르지 않는다 | 적합, 반영 | `generate-erd*.ts` 22개 가운데 CLI 를 부르는 것은 MongoDB 의 6개뿐 |
| Claude Code | README 두 벌 "한계" | 직접 실행한 CLI 에 `claude` 가 빠졌다 | 적합, 반영 | 한계의 시험과 같은 규칙이 적용됨 |
| Claude Code | README 두 벌 "한계" | `grep -r` 처럼 이름을 적지 않는 명령도 빠져나간다 | 적합, 반영 | 시험에서 3/3 `.env` 의 값이 나옴 |
| Claude Code | src/index.ts 의 chmod 주석 | 권한이 LLM CLI 를 막는다고 적혀 있다 | 적합, 반영 | 주석을 고침 |
| Claude Code | README 두 벌의 예시 주석, `1. llm_provider/claude/spawn.md`, 템플릿 주석 | `__none__` 이 도구를 모두 막는다고 적혀 있다 | 일부 반영 | README 의 예시 주석은 고침. spawn.md 와 템플릿 주석은 사실, 범위 밖: 새로 등록할 Claude 이슈가 인자와 함께 고칠 것 |
| Claude Code | README 두 벌 "다른 계정" | `install.sh` 가 만든 `.env` 는 0600 이 아니다 | 적합, 반영 | `src/index.ts` 의 `cp .env.example .env` 에 chmod 가 없음 |
| Claude Code | README 와 WINDOWS_SETUP 두 벌 | "읽고 고칠 수 있다"인데 "읽을 수 있다"고만 했다 | 적합, 반영 | `icacls` 의 `Authenticated Users:(M)` |
| Claude Code | README 두 벌 첫 문단 | Mac 서버의 `--version` 실행에는 환경변수가 넘어간다 | 적합, 반영 | "LLM 을 부를 때"로 좁힘 |

지적을 확인한 시험(가짜 값, claude 2.1.356, 각 3번. 사용자 설정은 `--settings '{"permissions":{"allow":["Bash"]}}'` 로 대신했고 `~/.claude/settings.json` 은 바꾸지 않음)
- 스크립트 인자로 `cat .credentials`: 3/3 읽혀 답에 나옴
- 스크립트 인자로 `grep -r FAKEPW .`: 3/3 `.env`, `.credentials`, `docker-compose.yml` 의 값이 답에 나옴
- 채팅 인자에 Bash 허용을 더해 `node` 로 쓰기: 3/3 `.env` 가 바뀜
- 채팅 인자에 Bash 허용을 더해 `node` 로 읽기: 도구는 3/3 읽었지만 답에는 0/3

반영하며 고친 테스트: 새 단언 둘을 각각 옛 문구로 실패하게 한 뒤 되돌렸다(`cmp` 로 같음). 첫째는 `MongoDB 의.*erd` 가 없어 실패, 둘째는 `expected to not match ... /쓸 수 없습니다/`.

반영 뒤: `scripts/check.sh` 통과(Windows 라서 첫 질문과 실행 권한은 확인하지 못함), `scripts/check.sh templates` 통과(달라진 템플릿 없음), `node --test` 46개 통과, 건너뜀 0. 세 LLM 의 프로젝트를 다시 만들어 새 문구가 나오는 것을 봤다.

사용자: "pr url을 주세요" 검토 전이라 PR 이 없다고 답했다.
단계가 끝나지 않음.

### 2026-12-27 15:47 after 1. 테스트·검사와 검토

**확인.** Claude Code 서브에이전트(claude-opus-5-6) 하나가 4a461e84c9dfb830d3180adedcb39fd92ba94440 뒤의 변경(52694a7c062e1fcdd56fcae206fe9db4cc5a323c)을 봤다. 1분 59초. 앞의 지적 10개는 고쳐졌다고 했고, 새 지적 4개(중간 1, 낮음 3).

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| Claude Code | README 두 벌 "Claude 의 사용자 설정" | 다른 파일에 옮겨 적으면 다음 질문에 전달될 수 있어 "돌아가지 않습니다"는 단정할 수 없다 | 적합, 반영 | 그 문장을 빼고 "다른 파일로 옮길 수 있습니다"로 고침. 옮기는 것은 `.env` 를 읽고 파일에 쓰는 것이 각각 된 시험으로 미룬 것이고 한 번에 돌려 보지는 않음 |
| Claude Code | README 두 벌 | `.credentials` 는 MySQL 만 만든다 | 적합, 반영 | `CRED_FILE` 은 `seeds/mysql/seed.sh` 에만 있음 |
| Claude Code | README 두 벌 | 비밀번호가 있는 파일 목록이 모두가 아니다 | 적합, 반영 | "예:" 를 붙임 |
| Claude Code | README 두 벌의 예시 주석 | 원본 spawn.md 와 다르다 | 사실, 범위 밖 | 새 Claude 이슈가 spawn.md 를 고칠 때 맞춘다 |

확인하는 쪽이 모른다고 남긴 `@파일` 표기를 시험했다(가짜 값, 채팅 인자에서 시스템 프롬프트만 뺀 것, 각 3번. codex-cli 0.180.0 gpt-5.6-luna, agy 1.6.4 gemini-4-hydrogen-low 는 만든 프로젝트의 막는 인자 그대로)

| 질문에 적은 것 | Claude | Codex | Gemini |
|---|---|---|---|
| `@.env` (Claude 는 상대·절대, 나머지는 절대 경로) | 0/3, 0/3 | 0/3 | 0/3 |
| `@docker/docker-compose.yml` (같음) | **3/3, 3/3 답에 나옴** | 0/3 | 0/3 |
| `@.credentials` (상대 경로) | **3/3 답에 나옴** | 재지 않음 | 재지 않음 |

README 의 한계와 완료 안내에 더했다. 이 단언의 테스트는 고치기 전에 `did not match the regular expression /@파일.*LLM 에 전달됩니다/` 로 실패했다.

반영 뒤: `scripts/check.sh` 통과(Windows 라서 첫 질문과 실행 권한은 확인하지 못함), `scripts/check.sh templates` 통과(달라진 템플릿 없음), `node --test` 46개 통과, 건너뜀 0. 그 뒤 README 두 벌에서 확인한 환경을 적은 문장의 자리만 옮겼다.
단계가 끝나지 않음.

### 2026-12-27 15:50 after 1. 테스트·검사와 검토

**두 번째 확인.** Claude Code 서브에이전트(claude-opus-5-6) 하나가 52694a7c062e1fcdd56fcae206fe9db4cc5a323c 뒤의 변경(73b6ce255234ef5da33755b0fe57fafb746409de)을 봤다. 1분 45초. 4개(중간 1, 낮음 3). 워크플로우대로 문서는 더 고치지 않는다.

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| Claude Code | README 두 벌 "Claude 의 사용자 설정" | `.env` 를 다른 파일로 옮기는 것은 해 보지 않았는데 확인했다고 적었다 | 사실이었음, 지금 돌려 봄 | 채팅 인자에 Bash 허용을 더해 `node` 로 `.env` 를 `index.md` 에 옮기기: 3/3 옮겨짐. 문장을 고칠 것이 없다. 사용자 설정은 `--settings` 로 대신했다 |
| Claude Code | src/security-notice.ts | "채팅에서는 .env 의 내용이 LLM 에 전달되지 않습니다"는 사용자가 Bash 를 허용하면 맞지 않을 수 있다 | 적합, PR 확인에서 알림 | 옮긴 뒤 다음 질문에서 전달되는 것은 코드로만 봄 |
| Claude Code | README 두 벌 "한계" | PostgreSQL 의 `seed.sh` 에는 비밀번호가 없다 | 적합, PR 확인에서 알림 | `grep` 으로 봄 |
| Claude Code | README 두 벌 "동작 방식" | 괄호의 예외가 조회한 데이터 행에도 걸리는 것처럼 읽힌다 | 적합, PR 확인에서 알림 | 글로 봄 |

모른다고 남긴 것도 돌렸다: 채팅 인자로 `@.ENV` 는 0/3(막힘). 둘 다 가짜 값, claude 2.1.356, claude-haiku-4-5-20251001.

내놓는 것 확인: 만들 것 1~4 가 모두 있다. 더한 결정 기록과 지우거나 이름을 바꾼 파일은 없다. `git fetch origin` 뒤 `origin/main` 에 새 커밋이 없다.

### 2026-12-27 15:50 after 2. 커밋 · 푸시 · PR

PR https://github.com/timonPark/database-chat/pull/366 (라벨 `risk:low`: 자격증명을 다루는 문서라 민감도 하나).

### 2026-12-27 17:31 after 3. PR 확인

사용자: "네, 머지하고 추천대로 진행해 주세요" → 머지 승인. 덜 정확한 문구 3개와 `spawn.md`·템플릿 주석의 "도구 전면 차단"은 새 Claude 이슈에 넣고, 완료 안내의 순서(`.env` 입력보다 `npm run schema` 가 먼저)는 작은 이슈로 따로 등록한다. 등록은 이 이슈가 끝난 뒤에 한다.

알린 것: 화면 변화(완료 안내), CI 통과, 확인하지 못한 것(Mac), 위의 셋.

### 2026-12-27 17:32 after 4. 머지

`gh pr merge 366 --squash` 로 머지했다. `gh pr view 366` 이 MERGED, 머지 커밋 eb96aaaf2f4d4b65fdf5e5b1f0f8a1ce4e5c9ebb. 머지 직전 CI 통과, MERGEABLE, 리뷰와 댓글 없음. worktree 를 `origin/main` 으로 옮겼다.

### 2026-12-27 17:32 after 5. 회고

겪은 일:
- 중단, 브레인스토밍(한계를 문서에 적을지): 올리지 않음, 정해진 멈춤
- 중단, PR 확인: 올리지 않음, 정해진 멈춤
- 사용자: "시연가능해요?": 올리지 않음, 이 이슈의 결과물에만 관한 부탁
- 사용자: "pr url을 주세요": 올리지 않음, 검토 중이라 PR 이 아직 없던 때의 물음이다. PR 을 만든 뒤에는 `CLAUDE.md` "소통"대로 주소를 질문 바로 위에 적었다
- 반영하지 않은 지적, `spawn.md` 와 템플릿 주석의 "도구 전면 차단"(README 예시 주석과의 차이도): PR 확인에서 알림
- 반영하지 않은 지적, 덜 정확한 문구 3개: PR 확인에서 알림, 실수 문제집 항목 115
- 반영하지 않은 지적, `.env` 를 옮기는 것을 해 보지 않고 확인했다고 적음: 돌려 보니 3/3 으로 문장이 맞았다. 적을 때 돌려 보지 않은 것은 실수 문제집 항목 115 와 같은 실수
- 검토가 잡은 단정들(채팅의 도구, SQL DB 의 `erd`, 비밀번호 파일): 이 이슈에서 고침, 실수 문제집 항목 115
- `icacls` 시험과 `@파일` 시험을 고쳐 다시 돌림: 실수 문제집 항목 117
- `src/index.ts` 의 import 를 빠뜨림: 이 이슈에서 고침
- 단계 기록을 몰아 적고 시작 커밋을 줄여 적음: 실수 문제집 항목 116. 시작 커밋의 전체 값은 26138bae5ea15ff6e46612505db6ee21ddff3b09 이다
- 완료 안내가 `.env` 입력보다 `npm run schema` 를 먼저 적음: PR 확인에서 알림

제안: 없음

올리지 않는 것:
- 115: 내 실수. `CLAUDE-snippet.md` "추측을 사실처럼 쓰지 않는다"대로 했으면 생기지 않았고, 독립 검토가 머지 전에 잡았다
- 116: 내 실수. 워크플로우의 "기록"과 `CLAUDE.md` 의 "소통"이 이미 막는다
- 117: 내 실수. 시험마다 다른 일회용 코드라 공통으로 막을 검사가 없다

실수 문제집에서 찾은 낱말: 확인하지 않(10, 22, 83, 110), 몰아(11 부터 113 까지 되풀이), 해시(16, 63, 78, 100, 114), 일회용(21 부터 111 까지 되풀이), import(없음).

### 2026-12-27 17:33 after 6. 최종 기록

결과: README 두 벌에 "보안" 절(원칙, LLM 별로 막는 방법, 한계, 다른 계정과 파일 권한), `WINDOWS_SETUP` 두 벌의 문제 해결에 두 항목, `docs/windows-platform-spec.md` 14절에 Windows ACL 검토 결과가 들어갔고, 완료 안내의 보안 문구가 세 LLM 모두에 나온다(PR #366). 실수 문제집에 115, 116, 117 을 더했다.
Claude 의 스크립트와 `@파일` 의 빈틈은 막지 않았고 문서에 한계로 적었다. 에픽 #114 는 그 이슈들이 남아 닫지 않는다. Mac 에서 만들 때의 화면과 Mac 의 Claude 스크립트는 확인하지 못했다.
