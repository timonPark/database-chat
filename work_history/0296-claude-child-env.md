# #296 Claude + MongoDB 의 인덱스 · ERD 생성에서 DB 접속 정보가 claude 에 상속되지 않게 하기

| 항목 | 값 |
|---|---|
| 이슈 | https://github.com/timonPark/database-chat/issues/296 |
| 브랜치 | issue/296-claude-child-env |
| 이슈 카테고리 | FIX |
| 시작 시간 | 2026-12-23 17:34 |
| 완료 시간 | 2026-12-23 17:52 |
| PR | https://github.com/timonPark/database-chat/pull/300 |

## 중단

| 중단 시간 | 중단 사유 | 재개 시간 |
|---|---|---|
| 2026-12-23 17:39 | PR 확인 대기 (#300) | 2026-12-23 17:51 |

## 이력

### 2026-12-23 17:34 before 1. 이슈 식별자 받기

#296. 사용자가 "지금 진행하세요"로 시작했다.

### 2026-12-23 17:34 before 2. 이슈 읽기

본문과 라벨(FIX, security)을 읽었다. 댓글 0개, 막는 이슈 없음, 마일스톤 없음. 에픽 #114. 먼저 한 작업은 없다.

### 2026-12-23 17:34 before 3. 브랜치 생성

origin/main 30ed94f 에서 `issue/296-claude-child-env` 를 worktree 에 만들었다.

### 2026-12-23 17:34 before 4. worktree 로 들어가기

준비 명령이 성공했고 `git status --short` 가 비어 있다.

### 2026-12-23 17:34 before 5. 이슈 기록 생성 · 진행 표시

기록을 만들었다. GitHub 프로젝트가 `없음` 이라 진행 표시는 건너뛴다.

### 2026-12-23 17:34 before 6. 브레인스토밍

- 만들 것: Claude + MongoDB 의 `generate-index.ts` · `generate-erd.ts` 네 개(Mac 용 `seeds/mongodb/`, Windows 용 `templates/windows/claude-mongodb/scripts/`)가 `claude` 에 `DB_*` 다섯 개를 뺀 환경변수를 넘긴다. 내놓는 것 없음
- 만들지 않을 것: Bash 도구 차단, `.env` 파일 직접 읽기 차단, #220, #221, Mac `generate-schema.sh` 의 앞 단계
- 방법: codex · gemini 의 같은 스크립트처럼 스크립트 안에서 지운다. 공용 모듈은 만들지 않는다. 스캐폴더가 파일을 하나씩 복사하므로 파일이 늘고, 기존 방식과 달라진다
- 완료 기준과 확인 수단: 환경변수를 적는 가짜 `claude` 로 네 스크립트를 돌리는 테스트(`.env` 와 export 둘 다). 실제 `claude` 와 이 이슈만 쓰는 임시 MongoDB 로 schema 와 erd. 실제 Windows 는 없어 "확인하지 못함"
- 사용자가 정한 것: Mac 과 Windows 를 이 이슈에서 함께 고친다
- 사용자: "이거를 왜 하는거에요?" 등록 때 이유보다 내용을 먼저 적었다. 이유를 답한 뒤 등록을 승인받았다
- 카테고리: FIX. 지켜야 할 규칙(자격증명을 LLM 에 넘기지 않음)이 깨진 버그다

### 2026-12-23 17:34 before 7. 이슈 카테고리 확정

FIX. 이슈에 붙은 것과 같다.

### 2026-12-23 17:34 before 8. 과거 기록 확인

겹치는 기록: 0291-sync-reference-docs.md (이 문제를 찾은 이슈). `DB_USER_PASSWORD` · `#114` 로 찾은 244-rollout-mac-14-templates.md 는 다른 일이다.

### 2026-12-23 17:34 before 9. 플랜 작성

1. 네 스크립트를 가짜 `claude` 로 돌리는 테스트를 쓴다 → 확인: 고치기 전에 네 개 모두 실패
2. 네 스크립트에서 `DB_*` 를 지운다 → 확인: 테스트 통과
3. 새 프로젝트를 만들어 실제 `claude` 로 `npm run schema`, `npm run erd` → 확인: 파일 세 개
4. `scripts/check.sh && scripts/check.sh templates`, 독립 검토

### 2026-12-23 17:34 FIX 1. 버그 재현

테스트로 재현하는 이슈라 멈추지 않았다. `scripts/tests/claude-child-env.test.sh` 를 고치기 전에 돌려 8개(스크립트 4개 × `.env` · export) 모두 실패했다. 모두 `DB_*` 다섯 개가 출력됐다. 예: `실패: seeds/mongodb/generate-erd.ts (env-file)` 다음 줄에 `DB_USER_PASSWORD=fake-password`.

### 2026-12-23 17:36 FIX 2. 코드 수정

- 원인: `dotenv/config` 로 `.env` 전체를 올린 뒤 `env` 를 지정하지 않고 `claude` 를 실행했다. codex · gemini 판에는 있는 처리가 빠져 있었다
- 네 스크립트에 `CLAUDE_CHILD_ENV` 를 더하고 `spawnSync` 에 넘겼다
- 놓친 테스트를 `scripts/tests/claude-child-env.test.sh` 로 더했다. 고친 뒤 8개 모두 통과

### 2026-12-23 17:36 FIX 3. 테스트·검사 통과

- `scripts/check.sh && scripts/check.sh templates` 통과. Windows claude-mongodb 타입 검사 포함
- 실제 확인(Mac): 이 브랜치의 CLI 로 만든 Claude + MongoDB 프로젝트와 임시 MongoDB(컬렉션 2개)에서 진짜 `claude`(claude-haiku-4-5-20251001)로 `npm run schema` 와 `npm run erd` 가 끝났고 `index.md`, `collection-mapping.md`, `erd.mmd` 가 만들어졌다. 첫 `npm run schema` 는 표준 입력을 닫아 모델 선택 질문에서 끝났고, 1번을 넣어 다시 돌렸다. 임시 DB 와 프로젝트는 지웠다
- 확인하지 못함: 실제 Windows. Windows 용 두 스크립트는 Mac 에서 가짜 `claude` 로만 돌렸고 `claude.exe` 를 찾는 부분은 확인하지 못했다

### 2026-12-23 17:36 after 1. 테스트·검사와 검토

위 검사가 통과했고 건너뛴 테스트는 없다. 지우거나 이름을 바꾼 것은 없다. 커밋하고 독립 검토를 받는다.

### 2026-12-23 17:38 after 1. 검토 결과 반영

독립 검토(Claude Opus 5.6, 새 서브에이전트, 91초): 높음 0, 중간 0, 낮음 2.

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| Claude Code | `scripts/tests/claude-child-env.test.sh` | 셸에 `CLAUDE_MODEL` 이나 다른 `DB_*` 가 있으면 코드가 맞아도 실패 | 적합, 고침 | `CLAUDE_MODEL=other DB_SERVICE_NAME=x` 로 돌려 8개 통과 |
| Claude Code | 같은 파일 | 함수 밖 코드가 20줄을 넘음 | 적합, 고침 | `report`, `run_all` 로 나눔 |

- 8개를 동시에 돌게 했다. 첫 시도는 `DB_*` 를 지우며 테스트의 `DB_SETTINGS` 까지 지워 실패했고 이름을 `FAKE_CONNECTION` 으로 바꿨다
- 다시 돌림: 테스트 8개 통과, `origin/main` 의 스크립트로는 8개 실패, `scripts/check.sh` 와 `scripts/check.sh templates` 통과

### 2026-12-23 17:39 after 1. 뒤에 바뀐 것의 확인

새 서브에이전트(Claude Opus 5.6, 39초): 지적 없음. 검토를 마쳤다.

### 2026-12-23 17:39 after 2. 커밋 · 푸시 · PR

PR: https://github.com/timonPark/database-chat/pull/300 (`risk:low`)

### 2026-12-23 17:51 after 3. PR 확인

사용자: "충돌나는 곳 없어요?" 확인해 없다고 답했다(`MERGEABLE`, main 에 새로 들어온 #298 과 겹치는 파일 없음).
사용자: "네 머지하세요". 머지를 승인했다.

### 2026-12-23 17:52 after 5. 회고

겪은 일:
- 중단: PR 확인 대기: 올리지 않음, 정해진 멈춤
- 사용자: "이거를 왜 하는거에요?": 실수 문제집 항목 14
- 사용자: "충돌나는 곳 없어요?": 올리지 않음, 새 질문이고 확인해 답했다
- 실제 확인의 첫 `npm run schema` 가 모델 선택 질문에서 끝나 다시 돌렸다: 올리지 않음, 내 실수이고 한 번뿐이다
- 임시 MongoDB 가 켜지기 전에 데이터를 넣어 다시 돌렸다: 올리지 않음, 내 실수이고 한 번뿐이다
- 테스트를 고치다 `DB_*` 와 함께 테스트의 변수까지 지웠다: 이 이슈에서 고침
- 단계의 기록을 몰아서 적었다: 실수 문제집 항목 13
- 반영하지 않은 검토 지적: 없음

제안: 없음

올리지 않는 것:
- 항목 13, 14: 내 실수. 막는 규칙이 이미 있다

### 2026-12-23 17:52 after 6. 최종 기록

PR #300 을 머지했다 (5c0e1ae98c39bc9a5cf318e0d4d3373137595379). 머지된 `main` 에서 `scripts/check.sh`, `scripts/check.sh templates` 와 `scripts/tests/claude-child-env.test.sh`(8개)가 통과했다.
Claude + MongoDB 의 인덱스 · ERD 생성에서 `claude` 가 DB 접속 정보를 받지 않는다. 실제 Windows 는 확인하지 못했다. 에픽 #114 에는 #220, #221 이 남아 있다.
