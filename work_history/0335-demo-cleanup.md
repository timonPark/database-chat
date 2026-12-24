# #335 CLAUDE.md 에 시연의 설정과 뒷정리를 직접 한다는 기준 적기

| 항목 | 값 |
|---|---|
| 이슈 | https://github.com/timonPark/database-chat/issues/335 |
| 브랜치 | issue/335-demo-cleanup |
| 이슈 카테고리 | DOCS |
| 시작 시간 | 2026-12-24 15:24 |
| 완료 시간 | |
| PR | https://github.com/timonPark/database-chat/pull/336 |

## 중단

| 중단 시간 | 중단 사유 | 재개 시간 |
|---|---|---|
| 2026-12-24 15:27 | PR 확인 대기 | |

## 이력

### 2026-12-24 15:24 before 1. 이슈 식별자 받기

335번. 사용자가 #331 의 회고 제안을 보고 "네 이슈로 등록하시고 작업해주세요"라고 했다.

### 2026-12-24 15:24 before 2. 이슈 읽기

OPEN, 라벨 `DOCS`, 막는 이슈 없음, 댓글 없음. 부모는 에픽 #334.

### 2026-12-24 15:24 before 3. 브랜치 생성

`origin/main` 에서 `issue/335-demo-cleanup` 를 만들었다. 원래 폴더는 `C:/Project/database-chat`(main).

### 2026-12-24 15:24 before 4. worktree 로 들어가기

준비 명령이 성공했고 `git status --short` 에 아무것도 나오지 않았다.

### 2026-12-24 15:24 before 5. 이슈 기록 생성 · 진행 표시

이 파일을 만들었다. GitHub 프로젝트가 `없음` 이라 진행 표시는 건너뛴다.

### 2026-12-24 15:24 before 6. 브레인스토밍

이슈에서 이미 정해졌다. 한 줄로는 길어 설정에 관한 줄과 닫기에 관한 줄로 나눈다. 용어집·결정 기록과 어긋나는 것은 찾지 못했다. 사용자만 정할 것은 없었다.

### 2026-12-24 15:24 before 7. 이슈 카테고리 확정

`DOCS`.

### 2026-12-24 15:24 before 8. 과거 기록 확인

`work_history/0331-install-bat.md` 의 after 5(제안 1)와 실수 문제집 17, 33번, 같은 방식으로 `CLAUDE.md` 를 고친 `work_history/0329-process-limit.md` 를 봤다.

### 2026-12-24 15:24 before 9. 플랜 작성

1. `CLAUDE.md` 의 "소통" 절에 두 줄을 더한다 2. 읽은 쪽이 네 상황에 답하는지 본다

### 2026-12-24 15:24 DOCS 1. 문서 작성

"소통" 절에 두 줄을 더했다. `CLAUDE.md` 와 `CLAUDE-snippet.md` 를 합쳐 153줄이다.

### 2026-12-24 15:24 after 1. 테스트·검사와 검토

`scripts/check.sh` 통과(Windows 라서 첫 질문과 실행 권한은 확인하지 못함), `scripts/check.sh templates` 는 달라진 템플릿 없음.
- 단계가 끝나지 않음. 독립 검토가 남았다.

### 2026-12-24 15:25 after 1. 테스트·검사와 검토

독립 검토: Claude Code 서브에이전트(claude-opus-5-6), 커밋 dc25c8824840c90747deed8d4617ddfbe0750300. 걸린 시간은 알림에 없어 적지 못함. 네 상황의 답이 모두 이슈의 답과 같았다. 다만 검토한 쪽이 사용자의 말을 배경으로 일부 알고 있었다고 했다. 지적 3건.

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| Claude Code | CLAUDE.md:82 | 진짜 DB 가 꼭 필요한 때가 없어 `FEAT` 의 실제 확인도 흉내 DB 로 끝내도 된다고 읽힐 수 있다 | 적합, 반영 | `categories.md` 의 FEAT 3 은 가짜로 대신할 수 없다고 한다. 예로 넣었다 |
| Claude Code | CLAUDE.md:83 | 시연을 이어 가는 말에도 닫게 읽힌다 | 적합, 반영 | "그 화면에 관한 말이면 둔다"를 더했다 |
| Claude Code | CLAUDE.md:82 | 저장소 폴더가 worktree 만인지 분명하지 않다 | 적합, 반영 | `.env` 는 git 이 무시해 worktree 에 없다. "worktree 면 원래 폴더도"를 더했다 |

반영 뒤: 합계 153줄, `scripts/check.sh` 통과(Windows 라서 첫 질문과 실행 권한은 확인하지 못함), `scripts/check.sh templates` 는 달라진 템플릿 없음.
- 단계가 끝나지 않음. 뒤에 바뀐 것의 확인이 남았다.

### 2026-12-24 15:26 after 1. 테스트·검사와 검토

뒤에 바뀐 것의 확인(`git diff dc25c88`): Claude Code 서브에이전트(claude-opus-5-6), 약 38초(37757ms). 네 상황의 답이 이슈와 같았다. 지적 1건과 참고 1건, 모두 적합해 반영했다.
- CLAUDE.md:83 "그 화면에 관한 말이면"이 넓어 "화면 잘 나오네요, 머지해주세요"에도 창을 두게 된다 → "그 화면에서 해 볼 것을 말하면"
- CLAUDE.md:82 원래 폴더의 `.env` 가 사용자의 DB 를 가리키면 `categories.md` 의 "사용자의 계정과 데이터를 쓰지 않는다"와 부딪친다 → "시험용 값만"
첫 검토의 시간은 약 57초(56653ms)다. 이 두 곳은 문서의 낱말뿐이라 검사를 다시 돌리지 않았다. 합계는 153줄 그대로다.

### 2026-12-24 15:27 after 2. 커밋 · 푸시 · PR

PR: https://github.com/timonPark/database-chat/pull/336 (라벨 `DOCS`, `risk:low`)
