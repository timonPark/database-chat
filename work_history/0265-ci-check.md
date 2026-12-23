# #265 [CI] GitHub Actions 추가 — PR마다 빌드와 실행 스모크 테스트

| 항목 | 값 |
|---|---|
| 이슈 | https://github.com/timonPark/database-chat/issues/265 |
| 브랜치 | issue/265-ci-check |
| 이슈 카테고리 | CHORE |
| 시작 시간 | 2026-12-23 17:54 |
| 완료 시간 | 2026-12-23 18:04 |
| PR | https://github.com/timonPark/database-chat/pull/302 |

## 중단

| 중단 시간 | 중단 사유 | 재개 시간 |
|---|---|---|
| 2026-12-23 18:00 | PR 확인을 기다림 | 2026-12-23 18:03 |

## 이력

### 2026-12-23 17:54 before 5. 이슈 기록 생성 · 진행 표시

- worktree `../database-chat-265-ci-check`, 브랜치 `issue/265-ci-check` 를 `origin/main`(c0c5516)에서 만들었다. 준비 명령은 종료 코드 0, `git status --short` 출력 없음.
- 막는 이슈 #288 은 닫혀 있다. 부모 에픽은 #286.
- GitHub 프로젝트는 설정이 `없음` 이라 표시를 건너뛰었다.

### 2026-12-23 17:54 before 6. 브레인스토밍

- 만들 것: `.github/workflows/check.yml`(`main` 으로 가는 PR 과 `main` 푸시에서 `npm ci` 뒤 `scripts/check.sh`), `CLAUDE.md` 의 규칙 한 줄. 이슈의 내놓는 것은 "없음".
- 만들지 않을 것: 템플릿 타입 검사, Windows 러너, 자연어 테스트, 배포 자동화, 브랜치 보호.
- 완료 기준과 확인 수단
  1. 이 PR 에서 실행되고 통과한다: `gh pr checks`
  2. 빌드가 실행 권한을 주지 않는 커밋에서 실패한다: 이 PR 에 커밋해 실패를 본 뒤 `git revert`
  3. 문서만 바꾼 PR 에서 실행되지 않는다: 이 PR 은 워크플로 파일을 바꾸므로 그 자체로는 볼 수 없다. 워크플로가 이미 있는 임시 base 브랜치로 문서만 바꾼 임시 PR 을 열어 보고, 대조로 `src/` 도 바꿔 실행되는지 본 뒤 닫고 지운다. `branches` 에 임시 이름을 더하는 것 말고는 같은 파일을 쓴다.
- 본 사실: 저장소는 공개, Actions 는 켜져 있다. `timonPark` 토큰에 `workflow` 범위가 있어 워크플로 파일을 푸시할 수 있다. `scripts/check.sh` 는 인자가 없으면 `origin/main` 을 쓰지 않아 얕은 체크아웃으로 된다.
- 구현 선택: Node 는 `^22.13`. "22.13 이상"을 넘으면서 22 계열에 머물러, 새 메이저가 나왔을 때 이 저장소와 무관하게 깨지지 않는다. 권한은 `contents: read` 만 준다.
- 카테고리: CHORE. 검사 환경을 갖추는 일이다.
- 여쭐 것 없음. 용어집, 결정 기록과 어긋나는 것 없음.

### 2026-12-23 17:54 before 7. 이슈 카테고리 확정

CHORE. 이슈의 라벨과 같다.

### 2026-12-23 17:54 before 8. 과거 기록 확인

`0288-check-script.md`(CHORE): 이 이슈가 부르는 `scripts/check.sh` 를 만든 기록. Linux 에서의 실행은 "확인하지 못함"으로 남아 있어 이번 CI 가 처음 확인한다. 실행 권한을 뺀 빌드가 로컬에서 종료 코드 1 로 실패한 것도 거기 있다. CI 를 만든 기록은 없음.

### 2026-12-23 17:54 before 9. 플랜 작성

1. `.github/workflows/check.yml` → 확인: PR 에서 실행되고 통과
2. `CLAUDE.md` "Git과 GitHub"에 한 줄 → 확인: `CLAUDE-snippet.md` 와 합쳐 200줄 이하
3. 실행 권한을 빼는 커밋 푸시 → 확인: 워크플로 실패. `git revert` 뒤 다시 통과
4. 임시 base 로 문서만 바꾼 임시 PR → 확인: 실행 없음. `src/` 도 바꾸면 실행됨. 뒤에 PR 을 닫고 임시 브랜치를 지운다

### 2026-12-23 17:55 CHORE 1. 환경설정

- `.github/workflows/check.yml` 과 `CLAUDE.md` 의 규칙 한 줄을 썼다. `CLAUDE-snippet.md` 와 합쳐 150줄. YAML 은 ruby 로 읽혔다(`actionlint` 는 없음).
- 로컬에서 `scripts/check.sh` 통과(0), `scripts/check.sh templates` 는 "달라진 템플릿이 없습니다"로 통과(0).
- 완료 기준은 GitHub 에서 돌려야 확인된다. 검토하는 쪽이 그 결과까지 보도록 PR 을 초안으로 먼저 열고 플랜 3, 4 를 한다.
- 단계가 끝나지 않음.

### 2026-12-23 17:56 CHORE 1. 환경설정

완료 기준을 GitHub 에서 확인했다. PR https://github.com/timonPark/database-chat/pull/302 (초안).

| 확인 | 커밋 | 결과 |
|---|---|---|
| 이 PR 에서 실행 | 352623db74cdb0879ec5db331018ffca5e54c158 | 통과. Node v22.24.0. https://github.com/timonPark/database-chat/actions/runs/51291735621 |
| 빌드에서 실행 권한을 뺌 | fe35e8b1f03cd7336441e93ecccc2580a8c440aa | 실패 "dist/index.js 에 실행 권한이 없습니다". https://github.com/timonPark/database-chat/actions/runs/51291851541 |
| 문서만 바꾼 임시 PR #303 | a21ca61 | 40초 넘게 지나도 실행 없음 |
| 문서와 `src/` 를 바꾼 임시 PR #304 (대조) | d163649489cbdfa0785a45eeaf884967bba972b0 | 실행되고 통과. https://github.com/timonPark/database-chat/actions/runs/51291880521 |

- #303, #304 는 `branches` 에 임시 base 이름만 더한 같은 워크플로를 base 로 썼다.
- 깨뜨린 커밋을 `git revert` 로 되돌렸고 352623db74cdb0879ec5db331018ffca5e54c158 과 파일 차이가 없다.
- 확인하지 못함: `main` 푸시에서의 실행. 머지해야 볼 수 있다.

### 2026-12-23 17:57 CHORE 2. 완료 확인

사용자가 직접 할 일이 없어 멈추지 않는다. 임시 PR #303, #304 를 닫고 임시 브랜치 셋을 이 PC 와 GitHub 에서 지웠다. 앞 표의 #303 커밋 전체 값은 a21ca619dbdbf7d96ed6402e74bf6fec9aa470de.

### 2026-12-23 17:57 after 1. 테스트·검사와 검토

- `scripts/check.sh` 통과(0), `scripts/check.sh templates` 통과(0, 달라진 템플릿 없음). 건너뛴 테스트 없음.
- 지우거나 이름을 바꾼 것 없음. 이슈의 내놓는 것은 "없음". 더한 결정 기록과 용어 없음.
- 단계가 끝나지 않음.

### 2026-12-23 17:59 after 1. 테스트·검사와 검토

검토: 새 서브에이전트(Claude Opus 5.6), 검토한 커밋 23aba1dc79a70162ee56af4f0c5689ec41522039, 약 1분 5초. 지적 6개(1부에서 짐작한 곳은 지적 2, 3, 4 와 같다).

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| Claude Code | work_history/0265-ci-check.md:53 | 되돌린 커밋이 푸시 전이라 GitHub 에서 다시 통과하는 것을 보지 못했고, 기록에 그 말이 없다 | 적합 | 사실이다. 검토 전에는 푸시하지 않는 순서라서다. after 2 에서 푸시한 뒤 확인해 적는다 |
| Claude Code | CLAUDE.md:72 | 실행이 시작되기 전과 실행되지 않은 것을 `gh pr checks` 로 구별할 수 없다 | 적합 | "no checks reported" 면 잠시 뒤 다시 보고, `paths` 로 판단하게 했다 |
| Claude Code | CLAUDE.md:72 | CI 가 실패했을 때 할 일이 없다 | 적합 | "실패하면 고치고 다시 확인한다"를 더했다 |
| Claude Code | CLAUDE.md:72 | "리뷰를 요청"이 하네스의 "PR 확인"과 다른 말이다 | 적합 | "PR 확인을 받는다"로 바꿨다 |
| Claude Code | .github/workflows/check.yml:13 | `main` 푸시의 실패를 누가 볼지 정해져 있지 않다 | 규칙은 부적합, 이번 확인은 적합 | 이슈가 정한 규칙은 PR 만 말한다. 이번 머지 뒤의 `main` 실행은 직접 보고 최종 기록에 적는다 |
| Claude Code | work_history/0265-ci-check.md:20, 65 | 커밋 해시를 줄여 적었다 | 적합 | c0c5516 의 전체 값은 c0c5516371334ee69f47f60f45211156949c44a6. a21ca61 은 CHORE 2 에 있다 |

반영 뒤: `scripts/check.sh`, `scripts/check.sh templates` 통과(달라진 템플릿 없음). `CLAUDE.md` 합계 150줄. 되돌린 뒤의 GitHub 통과는 아직 확인하지 못함.

### 2026-12-23 18:00 after 1. 테스트·검사와 검토

뒤에 바뀐 것의 확인 1: 새 서브에이전트(Claude Opus 5.6), 23aba1dc79a70162ee56af4f0c5689ec41522039 뒤의 차이, 15초. 지적 없음.

### 2026-12-23 18:00 after 2. 커밋 · 푸시 · PR

PR https://github.com/timonPark/database-chat/pull/302 (`risk:low`). 되돌린 커밋을 포함한 78b6b0e4d6b57e02a779e349f37a1fe3c64df67c 에서 CI 통과: https://github.com/timonPark/database-chat/actions/runs/51292641823

### 2026-12-23 18:00 after 3. PR 확인

PR 주소를 알리고 멈췄다. 화면 변경 없음. 넘길 지적 없음. 단계가 끝나지 않음.

### 2026-12-23 18:03 after 4. 추가 작업 또는 머지

사용자: 이건 제가 검증안해도 되요?
따로 검증할 것이 없다고 답했다. 이어서 사용자가 PR #302 의 머지를 승인했다 ("머지하세요"). 더한 결정 기록 없음.

### 2026-12-23 18:04 after 5. 회고

겪은 일:
- 중단 1건(PR 확인): 올리지 않음, 정해진 멈춤
- 사용자: "이건 제가 검증안해도 되요?": 올리지 않음, 새 질문이고 확인한 것으로 답했다
- 일부만 반영한 지적(`main` 푸시의 실패를 볼 사람): 올리지 않음, 이슈가 정한 규칙은 PR 만 말한다. 이번 실행은 직접 확인했다
- 규칙 문장이 실행 시작 전과 실행 안 됨을 구별하지 못하고 실패 때 할 일이 없었다: 이 이슈에서 고침
- 단계의 기록을 몰아서 적었다: 실수 문제집 항목 15
- 커밋 해시를 줄여 적었다: 실수 문제집 항목 16 (찾아본 낱말: 축약, 해시. 없음)
- 고쳐서 다시 돌린 명령: 없음

제안: 없음

올리지 않는 것:
- 항목 15, 16: 내 실수. 막는 규칙이 이미 있다

### 2026-12-23 18:04 after 6. 최종 기록

PR #302 를 머지했다 (848df94bfc10e29e0e8381035b3b9937aa8ad73a). 확인하지 못했던 `main` 푸시의 실행도 통과했다: https://github.com/timonPark/database-chat/actions/runs/51293280546
완료 기준 3개를 모두 확인했다. 머지된 `main` 에서 로컬 `scripts/check.sh` 도 통과.
