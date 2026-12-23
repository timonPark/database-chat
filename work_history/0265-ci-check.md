# #265 [CI] GitHub Actions 추가 — PR마다 빌드와 실행 스모크 테스트

| 항목 | 값 |
|---|---|
| 이슈 | https://github.com/timonPark/database-chat/issues/265 |
| 브랜치 | issue/265-ci-check |
| 이슈 카테고리 | CHORE |
| 시작 시간 | 2026-12-23 17:54 |
| 완료 시간 | |
| PR | |

## 중단

| 중단 시간 | 중단 사유 | 재개 시간 |
|---|---|---|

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
