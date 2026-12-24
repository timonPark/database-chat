# #344 CLAUDE.md 에 한쪽 OS 의 이슈는 그 OS 의 PC 에서 처리한다는 기준 적기

| 항목 | 값 |
|---|---|
| 이슈 | https://github.com/timonPark/database-chat/issues/344 |
| 브랜치 | issue/344-os-matching-pc |
| 이슈 카테고리 | DOCS |
| 시작 시간 | 2026-12-24 18:40 |
| 완료 시간 | |
| PR | https://github.com/timonPark/database-chat/pull/345 |

## 중단

| 중단 시간 | 중단 사유 | 재개 시간 |
|---|---|---|
| 2026-12-24 18:43 | PR 확인 대기 | |

## 이력

### 2026-12-24 18:40 before 5. 이슈 기록 생성 · 진행 표시

1~4 단계: 344번. 사용자가 #318 의 회고 제안을 받아들여 "이슈 등록하고 바로 진행하세요"라고 했다. 회고 이슈다. OPEN, 라벨 `DOCS`, 막는 이슈 없음, 댓글 없음, 부모는 에픽 #343. `origin/main`(106a2d7)에서 브랜치와 worktree 를 만들었다. 원래 폴더는 `/Users/2309-n0018/Project/database-chat`(main). 준비 명령이 성공했고 작업 폴더가 깨끗했다. macOS, Node v24.22.1.
GitHub 프로젝트가 `없음` 이라 진행 표시는 건너뛰었다.

### 2026-12-24 18:40 before 6. 브레인스토밍

- 앞 항목의 커밋은 106a2d7c2e979decc122f25a4bc3c10908894be9 이다(줄여 적은 것을 바로잡음).
- 원하는 것: 지금 PC 에서 확인할 수 없는 OS 의 이슈를 여쭙지 않고 시작하지 않는 것. 지금은 `CLAUDE.md` 에 그 규칙이 없다. 닿는 곳: `CLAUDE.md` 의 "Mac과 Windows" 절.
- 어긋남: `CLAUDE-snippet.md` 는 시작할 수 있는 이슈를 모두 시작하라고 하고 멈추는 곳을 다섯으로 정한다. 하네스가 덮어쓰는 파일이라 고치지 않고, `CLAUDE.md` 의 문장에 "그 이슈만" 멈춘다고 적어 가른다.
- 여쭐 것: 없음. 만들 것: 한 줄. 만들지 않을 것: 이슈의 "범위 밖". 완료 기준: 이슈의 넷.
- 확인 수단: 새 서브에이전트에게 일곱 상황을 묻는다. 크기와 카테고리는 이슈대로다.

### 2026-12-24 18:40 before 7. 이슈 카테고리 확정

`DOCS`. 등록 때 붙은 것과 같다.

### 2026-12-24 18:40 before 8. 과거 기록 확인

`0318-mac-select-into.md`(after 3 의 지적, after 5 의 제안과 반박), 같은 방식으로 `CLAUDE.md` 한 줄을 더한 `0339-demo-one-by-one.md`, 실수 문제집 51, 57번을 봤다.

### 2026-12-24 18:40 before 9. 플랜 작성

1. `CLAUDE.md` 의 "Mac과 Windows" 절에 한 줄을 더한다. 확인: `git diff` 가 그 한 줄뿐이고 두 파일을 합쳐 200줄 이하다.
2. 읽은 쪽이 일곱 상황에 답하는지 본다. 확인: 새 서브에이전트의 답이 이슈와 같다.

### 2026-12-24 18:40 DOCS 1. 문서 작성

"Mac과 Windows" 절에서 두 OS 를 섞지 말라는 줄 다음에 한 줄을 더했다. 문구는 이슈의 것 그대로다. `CLAUDE.md` 와 `CLAUDE-snippet.md` 를 합쳐 155줄이다.

### 2026-12-24 18:40 after 1. 테스트·검사와 검토

macOS, Node v24.22.1. `scripts/check.sh` 통과(CLI 빌드, 실행 권한, 시작 화면). `scripts/check.sh templates` 는 달라진 템플릿 없음.
- 단계가 끝나지 않음. 독립 검토가 남았다.

### 2026-12-24 18:42 after 1. 독립 검토와 반영

검토한 커밋: 323c5fcfe834785f000c0b659a8fbf70f83fc168. 새 서브에이전트(claude-opus-5-6), 약 1분 7초(66519ms). 일곱 상황의 답이 모두 이슈의 답과 같았다. 지적 4건: 적합 3건 가운데 2건 반영, 범위 밖 1건.

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| Claude Code | CLAUDE.md:66 | "템플릿만"이 "템플릿 파일만"으로 읽혀, 테스트를 함께 고친 #318 같은 이슈가 빠진다 | 적합, 반영 | #318 은 `scripts/tests/select-into.test.mjs` 도 고쳤다. "템플릿을 한쪽 OS 것만 고치는 이슈는(테스트, CLI, 문서를 함께 고쳐도)"로 바꿨다 |
| Claude Code | CLAUDE.md:66 | worktree 가 이미 있어 이어서 할 때 언제 멈추는지 없다 | 적합, 반영 | "시작하거나 이어서 하기 전에"를 더했다 |
| Claude Code | work_history/0344-os-matching-pc.md | before 5 부터 after 1 까지 시각이 모두 18:40 이다 | 적합, 고칠 수 없음 | 단계마다 따로 적었지만 몇 초 사이였고 before 1~4 는 한 항목에 묶었다. 앞의 이력은 바꾸지 않는다. 회고에서 다룬다 |
| Claude Code | CLAUDE.md:66 | 템플릿을 고치지 않지만 특정 OS 가 필요한 이슈(#71, #75)는 걸리지 않는다 | 사실, 범위 밖 | 이슈의 상황 6 이 CLI 와 문서를 뺐다. PR 확인에서 알린다 |

반영한 뒤(macOS, Node v24.22.1): `scripts/check.sh` 통과, `scripts/check.sh templates` 는 달라진 템플릿 없음. 합쳐 155줄 그대로다.
- 단계가 끝나지 않음. 뒤에 바뀐 것의 확인이 남았다.

### 2026-12-24 18:42 after 1. 뒤에 바뀐 것의 확인

새 서브에이전트가 323c5fcfe834785f000c0b659a8fbf70f83fc168 과 e89db8a3962c1f85d3b8b589b2cdadd3736f880a 의 차이를 읽었다. 지적 없음. 일곱 상황에 "worktree 가 이미 있어 이어서 하려 함"을 더한 여덟 상황의 답도 모두 맞았다. 앞 항목의 "몇 초 사이"는 확인할 수 없고, worktree 생성부터 첫 커밋까지는 47초다.

### 2026-12-24 18:43 after 2. 커밋 · 푸시 · PR

PR https://github.com/timonPark/database-chat/pull/345 (라벨 `DOCS`, `risk:low`).
