# #339 CLAUDE.md 에 시연은 직접 입력하고 PR 하나씩 한다는 기준 적기

| 항목 | 값 |
|---|---|
| 이슈 | https://github.com/timonPark/database-chat/issues/339 |
| 브랜치 | issue/339-demo-one-by-one |
| 이슈 카테고리 | DOCS |
| 시작 시간 | 2026-12-24 16:44 |
| 완료 시간 | |
| PR | https://github.com/timonPark/database-chat/pull/340 |

## 중단

| 중단 시간 | 중단 사유 | 재개 시간 |
|---|---|---|
| 2026-12-24 16:45 | PR 확인 대기 | |

## 이력

### 2026-12-24 16:44 before 1. 이슈 식별자 받기

339번. 사용자가 #307 의 회고 제안을 보고 "그럼 해당 내용부터 먼저 이슈 등록하고 처리하고 가시죠 나중에 하면 까먹어요"라고 했다. 회고 이슈다.

### 2026-12-24 16:44 before 2. 이슈 읽기

OPEN, 라벨 `DOCS`, 막는 이슈 없음, 댓글 없음. 부모는 에픽 #338.

### 2026-12-24 16:44 before 3. 브랜치 생성

`origin/main`(fa0fe82)에서 `issue/339-demo-one-by-one` 을 만들었다. 원래 폴더는 `/Users/2309-n0018/Project/database-chat`(main).

### 2026-12-24 16:44 before 4. worktree 로 들어가기

준비 명령이 성공했고 작업 폴더가 깨끗했다. macOS, Node v24.22.1.

### 2026-12-24 16:44 before 5. 이슈 기록 생성 · 진행 표시

이 파일을 만들었다. GitHub 프로젝트가 `없음` 이라 진행 표시는 건너뛴다.

### 2026-12-24 16:44 before 6. 브레인스토밍

이슈에서 이미 정해졌다. 제안 문구에 "사용자가 직접 해 보겠다고 할 때"와 "화면을 띄울 수 없을 때"를 더하고, "하나씩"을 "사용자가 답한 뒤에 다음 것을 준비한다"로 풀어 적는다. 사용자만 정할 것은 없었다.

### 2026-12-24 16:44 before 7. 이슈 카테고리 확정

`DOCS`.

### 2026-12-24 16:44 before 8. 과거 기록 확인

`work_history/0307-mongo-sensitive-fields.md` 의 after 5, 같은 절을 고친 `work_history/0335-demo-cleanup.md`, 실수 문제집 17, 33, 35번을 봤다.

### 2026-12-24 16:44 before 9. 플랜 작성

1. `CLAUDE.md` 의 "소통" 절에 한 줄을 더한다 2. 읽은 쪽이 여섯 상황에 답하는지 본다

### 2026-12-24 16:44 DOCS 1. 문서 작성

"소통" 절의 시연 설정 줄 다음에 한 줄을 더했다. `CLAUDE.md` 와 `CLAUDE-snippet.md` 를 합쳐 154줄이다.

### 2026-12-24 16:44 after 1. 테스트·검사와 검토

macOS, Node v24.22.1. `scripts/check.sh` 통과(CLI 빌드, 실행 권한, 시작 화면). `scripts/check.sh templates` 는 달라진 템플릿 없음.
- 단계가 끝나지 않음. 독립 검토가 남았다.

### 2026-12-24 16:45 after 1. 독립 검토

새 서브에이전트(claude-opus-5-6), 커밋 2e81721a1180c8ef55f390d2f6529c4286bd6929. 여섯 상황의 답이 모두 이슈의 답과 같았다. 지적 없음. 바뀐 것이 없어 뒤에 바뀐 것의 확인은 하지 않는다.

### 2026-12-24 16:45 after 2. 커밋 · 푸시 · PR

PR https://github.com/timonPark/database-chat/pull/340 (라벨 `DOCS`, `risk:low`).
