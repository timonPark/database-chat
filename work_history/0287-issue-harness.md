# #287 하네스 도입과 CLAUDE.md 통합

| 항목 | 값 |
|---|---|
| 이슈 | https://github.com/timonPark/database-chat/issues/287 |
| 브랜치 | issue/287-issue-harness |
| 이슈 카테고리 | CHORE |
| 시작 시간 | 2026-12-23 14:54 |
| 완료 시간 | |
| PR | https://github.com/timonPark/database-chat/pull/292 |

## 중단

| 중단 시간 | 중단 사유 | 재개 시간 |
|---|---|---|
| 2026-12-23 15:04 | PR 확인을 기다림 | |

## 이력

### 2026-12-23 14:54 before 1. 이슈 식별자 받기

#287. 사용자가 등록과 1번 작업의 PR 생성까지 승인했다 ("네").

### 2026-12-23 14:54 before 2. 이슈 읽기

본문과 라벨(CHORE)을 읽었다. 에픽 #286, 막는 이슈 없음, 마일스톤 없음.

### 2026-12-23 14:54 before 3. 브랜치 생성

origin/main 76bf581 에서 `issue/287-issue-harness` 를 worktree `../database-chat-287-issue-harness` 에 만들었다.

### 2026-12-23 14:54 before 4. worktree 로 들어가기

저장소에 하네스가 없어 하네스 ko 브랜치 145b912 의 문서를 따른다. 기록 스크립트가 필요해 하네스 파일을 먼저 풀었다 (`git archive`). 준비 명령 설정은 아직 없다.

### 2026-12-23 14:54 before 5. 이슈 기록 생성 · 진행 표시

기록을 만들었다. GitHub 프로젝트가 아직 없어(#290) 진행 표시는 건너뛴다.

### 2026-12-23 14:54 before 6. 브레인스토밍

- 만들 것: 이슈의 "만들 것" 그대로. 내놓는 것: 설정 표, 카테고리 라벨 7개(등록하며 만들어 확인함), `scripts/project-status.sh`.
- 만들지 않을 것: 검사 명령(#288), 확인용 서버(#289), GitHub 프로젝트(#290), LLM 호출 설명 수정(#291).
- 완료 기준: 이슈의 완료 기준 그대로.
- 확인 수단: 줄 수는 `wc -l`, 하네스 파일은 `ko` 와 비교, 스크립트 테스트 셋, 계정은 활성 계정이 ParkJH0514 인 임시 gh 설정(`GH_CONFIG_DIR`)으로 확인해 실제 활성 계정을 바꾸지 않는다. 명령 목록과 훅은 새 `claude -p` 세션으로 본다.
- 구현 선택: 계정은 `.claude/settings.json` 의 SessionStart 훅이 `CLAUDE_ENV_FILE` 에 토큰을 얻는 명령(토큰 값이 아니라)을 적는 방식. `gh` 앞에 붙이는 방식은 스킬의 `allowed-tools` 와 모양이 달라지고, 설정의 `env` 는 명령을 실행하지 못해 고르지 않았다.
- 카테고리: CHORE. 규칙과 도구를 갖추는 일이다.
- 여쭐 것 없음.

### 2026-12-23 14:54 before 7. 이슈 카테고리 확정

CHORE. 이슈의 라벨과 같다.

### 2026-12-23 14:55 before 8. 과거 기록 확인

겹치는 기록: 259-add-claude-md.md(하네스와 비슷한 규칙과 충돌하는 항목을 그때는 기존대로 유지함), 261-claude-md-push-auth.md(push 계정), 263-claude-md-pr-approval-before-merge.md. 259 의 유지 결정은 이번에 사용자가 하네스가 표준이라고 정해 바뀐다.

### 2026-12-23 14:55 before 9. 플랜 작성

1. 하네스 파일 가져오기 → 확인: `ko` 와 비교
2. `CLAUDE.md` 정리와 설정 표 → 확인: 합계 200줄 이하, 규칙마다 남김·지움 표
3. `.gitignore`, PR 양식 → 확인: 예전 기록은 무시, 새 기록은 추적
4. 계정 훅 → 확인: 활성 계정이 다른 경우와 로그인이 없는 경우
5. 새 세션에서 명령 목록 확인

### 2026-12-23 14:57 CHORE 1. 환경 갖추기

- 하네스 ko 145b912 의 파일 23개를 가져왔다. `cmp` 로 모두 같음을 확인했다.
- `CLAUDE.md` 를 다시 썼다. `CLAUDE-snippet.md` 와 합쳐 146줄.
- `.gitignore` 는 예전 세 자리 기록만 제외한다. 예전 기록 16개는 무시되고 이 기록은 추적된다. 복사 명령을 두 번 돌려 둘 다 종료 코드 0.
- 계정 훅 `.claude/hooks/github-account.sh`. 잘못된 GH_TOKEN 이 있어도 bash 와 zsh 에서 timonPark 로 바뀐다. 토큰을 얻지 못하는 가짜 gh 에서는 GH_TOKEN 을 건드리지 않고 계속된다. `git push --dry-run` 성공.
- 이슈의 "활성 계정이 ParkJH0514 일 때" 는 그대로 확인하지 못했다. 이 컴퓨터의 gh 에 ParkJH0514 로 저장된 토큰이 timonPark 의 토큰과 같다(두 값 비교, API 의 login 도 timonPark). 위의 잘못된 토큰 확인으로 대신했다.
- 다시 한 명령: 첫 계정 확인은 임시 설정이 바뀌지 않아 무효, 새 세션 확인은 macOS 에 `timeout` 이 없어 실패해 다시 했다.
- 새 `claude -p` 세션의 명령 목록에 issue, issue-new, structure 가 있고 `gh api user` 가 timonPark 를 답했다.

기존 규칙의 남김·지움

| 기존 규칙 | 처리 | 근거 |
|---|---|---|
| 프로젝트 소개, 구조 | 남김 | |
| 원칙 머리말(속도보다 신중함, 사소하면 간소하게) | 지움 | 충돌. 하네스는 모든 이슈가 같은 before · after 를 거친다 |
| 원칙 1 생각한다(가정·해석·더 단순한 방법·불분명하면 묻기) | 지움 | brainstorming.md 순서 2~4, registration.md 되짚기 |
| 원칙 2 단순함, 원칙 3 외과적 수정 | 남김 | "코드 규칙" |
| 원칙 4 목표와 검증(짧은 계획, 재현 먼저) | 지움 | README.md before 9, brainstorming.md 의 완료 기준·확인 수단, categories.md 의 FIX 1 |
| 원칙 5 위험도 라벨 | 남김 | "코드 규칙". 근거를 적는 곳만 PR 본문으로 |
| 기준 문서: 용어집, ADR, Windows 스펙, 테스트케이스 | 옮김 | 설정 표. 피할 말과 결정 뒤집기는 brainstorming.md 순서 3 |
| 기준 문서: Windows 특성을 부록 형식으로 추가 | 남김 | "Mac과 Windows" |
| 기준 문서: 문서끼리 어긋나면 알린다 | 남김 | "코드 규칙" |
| LLM provider 인증 4개 | 남김 | |
| Mac과 Windows 4개 | 남김 | 폴더 단위 가드를 첫 항목에 합침 |
| 흐름 1 에픽·하위 이슈, 제목 접두사 | 지움 | registration.md. 접두사는 카테고리 라벨이 대신한다 |
| 흐름 2 브랜치 `issue-<번호>-...`, `docs/<slug>` | 지움 | 충돌. README.md before 3 |
| 흐름 3 커밋 전에 멈춤 | 지움 | 충돌. README.md after 3 의 PR 확인에서 멈춘다 |
| 흐름 3 추가 요청은 현재 브랜치에 | 지움 | README.md "PR 상태와 답"의 수정 요청 |
| 흐름 4·5 승인 후 PR, 머지 승인은 따로 | 지움 | README.md after 2~4 |
| 흐름 5 `--merge` | 지움 | 충돌. after 4 의 `--squash` |
| 흐름 6 머지 후 정리 | 지움 | README.md after 7~9 |
| 흐름 7 작업 기록, git 제외 | 지움 | 충돌. work_history/README.md. 예전 기록만 제외 |
| "취소"의 범위 | 남김 | 하네스의 머지 뒤 정리는 들지 않는다고 덧붙임 |
| 커밋 이메일, timonPark 계정 | 남김 | |
| 명령마다 `GH_TOKEN=` · push 자격 증명 붙이기 | 지움 | 훅이 대신한다. 스킬의 `allowed-tools` 와 모양이 맞아야 한다 |
| 소통 4개 | 남김 | |

### 2026-12-23 14:57 after 1. 테스트·검사와 검토

`npm run build` 통과. 하네스 스크립트 테스트: work_history 35, issue-graph 50, project-status 127 통과, 실패 0. 지운 이름 `GH_TOKEN=$(gh auth token` 이 `CLAUDE.md` 와 먼저 읽을 문서에 남아 있지 않다. 이어서 독립 검토를 받는다.

### 2026-12-23 15:01 after 1. 독립 검토와 검증

검토: Claude Code 서브에이전트(Claude Opus 5.6), 약 2분 47초. 지적 9개.

| 도구 | 위치 | 지적 | 판정 | 확인한 것 / 유효하지 않은 이유 |
|---|---|---|---|---|
| 서브에이전트 | 저장소 밖 자동 메모리 | 하네스와 충돌하는 옛 규칙이 남음 | 유효, 반영 안 함 | 머지 전까지 `main` 은 옛 규칙이라 머지 뒤에 고친다. "질문은 하나씩"은 사용자의 부탁이라 PR 확인에서 여쭌다 |
| 서브에이전트 | .claude/hooks/github-account.sh | 토큰이 세션의 모든 명령에 전달됨 | 유효, 반영 | 토큰을 `bin/gh` 프로세스에만 둔다. node 자식에서 보이지 않음을 bash 와 zsh 에서 확인 |
| 서브에이전트 | .gitignore | 원래 폴더에 늘 untracked 가 있어 pull 을 건너뜀 | 유효, 반영 | 루트의 테스트 폴더와 pnpm-lock.yaml 을 제외. 새 규칙으로 원래 폴더의 `git status --short` 가 0줄 |
| 서브에이전트 | CLAUDE.md | 번호 없는 수정 요청의 규칙이 사라짐 | 유효, 반영 | "하네스 규칙" 절에 추가 |
| 서브에이전트 | 이 기록의 표 | 빠진 규칙과 부정확한 근거 | 유효, 반영 | 아래 바로잡음 |
| 서브에이전트 | 완료 기준 6번째 | 활성 계정 ParkJH0514 를 확인하지 못함 | 유효, 반영 안 함 | 이 컴퓨터에서는 만들 수 없는 상황. PR 에 적고 알린다 |
| 서브에이전트 | CLAUDE.md | git push 가 자격 증명 도우미 설정에 달림 | 유효, 반영 | 훅이 세션의 git 에 도우미를 직접 지정. `GIT_TRACE` 로 `bin/gh` 가 불리는 것을 확인 |
| 서브에이전트 | github-account.sh | 같은 줄이 거듭 덧붙음 | 유효, 반영 | 두 번 돌려도 한 벌 |
| 서브에이전트 | 이 기록 | 로컬 로그인 상태가 공개됨 | 유효하지 않음 | 토큰 값이 없고 계정 이름은 `CLAUDE.md` 에 이미 공개돼 있다 |
| 1부 | 상황 3 | 구현 중에 발견하면 언제 여쭙는지 추측 | 유효, 반영 | "Mac과 Windows" 절 |
| 1부 | 상황 5 | 훅이 돌지 않은 세션의 처리 추측 | 유효, 반영 | "Git과 GitHub" 절 |
| 1부 | 상황 4 | 취소 때 worktree 와 이슈의 처리 추측 | 유효하지 않음 | 옛 규칙과 같은 뜻이다. worktree 는 로컬이라 남는다 |

남김·지움 표를 바로잡음
- 흐름 1 "여러 이슈를 묶지 않는다", 흐름 3 "쪼갤지는 사용자만 정한다", 흐름 2 "main 에서 직접 하지 않고 이슈부터 등록": 남김. "하네스 규칙" 절.
- 흐름 1 레이어별 하위 이슈: 지움, 충돌. registration.md "세로로 자른다".
- 흐름 1 제목 접두사: 지움. 하네스는 카테고리 라벨로 나눈다. 플랫폼은 기존 `platform:windows` 라벨이 나타낸다.
- 흐름 4 "승인 후 PR": 지움, 충돌. 하네스는 PR 을 만든 뒤 멈춘다.
- 흐름 4 PR 제목 `(closes #번호)` 와 `pr` 스킬: 지움, 충돌. README.md after 의 제목과 본문 양식.

반영 뒤 다시 확인: 새 세션에서 `gh api user` 가 timonPark. timonPark 로그인이 없는 가짜 gh 에서는 훅이 아무것도 쓰지 않고, `bin/gh` 는 그 사람의 계정으로 넘긴다. `CLAUDE.md` 합계 148줄.

### 2026-12-23 15:03 after 1. 뒤에 바뀐 것의 확인

첫 확인: 새 서브에이전트(Claude 서브에이전트), 커밋 7a1f8737c19eee730d5ce9aa043efc4e8aa739fe. 지적 2개, 둘 다 유효해 반영했다.

- worktree 안에서 시작한 세션은 worktree 를 지운 뒤 push 가 실패함: 훅이 원래 폴더의 `bin/gh` 를 먼저 쓰게 했다. 공백이 든 경로의 임시 저장소에서 worktree 를 지운 뒤에도 bash 와 zsh 에서 gh 와 git 인증이 된다.
- "새 세션의 gh 가 timonPark"는 훅의 증거가 아님: 맞다. 활성 계정도 timonPark 다. 새 세션의 `command -v gh` 가 `.claude/hooks/bin/gh` 인 것과, 활성 계정과 timonPark 의 토큰이 다른 가짜 gh 에서 `bin/gh` 가 timonPark 토큰을 쓰는 것으로 다시 확인했다. 실제 ParkJH0514 계정으로는 여전히 확인하지 못했다.

### 2026-12-23 15:04 after 1. 뒤에 바뀐 것의 확인

마지막 확인: 새 서브에이전트, 커밋 5246ba03265ade9bc5e1fe4076c1bcc98087338d. 지적 2개. 규칙대로 고치지 않고 PR 확인에서 여쭌다.

- 원래 폴더와 worktree 의 `bin/gh` 가 함께 PATH 에 들어가면 서로를 진짜 gh 로 골라 끝없이 부를 수 있다. 머지와 pull 뒤, worktree 를 지우기 전에 훅이 같은 환경 파일로 다시 돌 때다. 추천: 머지 전에 고친다(`bin/gh` 가 모든 `/.claude/hooks/bin/gh` 를 건너뛰게).
- 원래 폴더에 훅이 아직 없어서, #287 worktree 에서 지금 시작한 세션은 worktree 를 지우면 push 가 실패할 수 있다. 머지 뒤 원래 폴더를 pull 하고 시작한 세션부터는 해당하지 않는다. 추천: 그대로 둔다. 이 이슈의 정리는 원래 폴더의 세션에서 한다.

### 2026-12-23 15:04 after 2. 커밋 · 푸시 · PR

푸시하고 PR 을 만들었다: https://github.com/timonPark/database-chat/pull/292 (risk:medium)
